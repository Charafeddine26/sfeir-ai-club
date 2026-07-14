import { embed } from 'ai'
import { createOpenAI } from '@ai-sdk/openai'
import { createOpenAICompatible } from '@ai-sdk/openai-compatible'
import { db } from '@/db'
import { episodes, clubs, episodeEmbeddings, topics, episodeTopics } from '@/db/schema'
import { eq, cosineDistance, sql } from 'drizzle-orm'

const DIM = 768

/** Privacy gate (spec §6): real-club text must never transit a personal-key embedding API. */
export function mayEmbed(provider: string, clubIsFictional: boolean): boolean {
  if (provider === 'raise') return true
  if (provider === 'openai' || provider === 'anthropic') return clubIsFictional
  return false
}

function embeddingModel() {
  const provider = process.env.LLM_PROVIDER ?? 'replay'
  if (provider === 'raise' && process.env.RAISE_EMBEDDING_MODEL) {
    return createOpenAICompatible({
      name: 'raise',
      baseURL: process.env.RAISE_BASE_URL!,
      apiKey: process.env.RAISE_API_KEY!,
    }).textEmbeddingModel(process.env.RAISE_EMBEDDING_MODEL)
  }
  if (provider === 'openai') {
    return createOpenAI({ apiKey: process.env.OPENAI_API_KEY! })
      .textEmbeddingModel(process.env.OPENAI_EMBEDDING_MODEL ?? 'text-embedding-3-small')
  }
  return null // replay, or anthropic (no embedding API)
}

async function embedText(text: string): Promise<number[] | null> {
  const model = embeddingModel()
  if (!model) return null
  const { embedding } = await embed({
    model,
    value: text,
    providerOptions: { openai: { dimensions: DIM } }, // 768; RAISE model configured to emit 768
  })
  return embedding
}

/** Compute + upsert one embedding for an episode. No-op unless the privacy gate passes. */
export async function embedEpisode(episodeId: string): Promise<void> {
  const [ep] = await db.select().from(episodes).where(eq(episodes.id, episodeId))
  if (!ep) return
  const [club] = ep.clubId ? await db.select().from(clubs).where(eq(clubs.id, ep.clubId)) : [null]
  if (!mayEmbed(process.env.LLM_PROVIDER ?? 'replay', club?.isFictional ?? false)) return

  const topicNames = (
    await db
      .select({ n: topics.name })
      .from(episodeTopics)
      .innerJoin(topics, eq(topics.id, episodeTopics.topicId))
      .where(eq(episodeTopics.episodeId, episodeId))
  ).map((r) => r.n)

  const text = [ep.title, ep.synopsisFr, ep.synopsisEn, ep.keyTakeaways.join(' '), topicNames.join(' ')]
    .filter(Boolean)
    .join('\n')

  const embedding = await embedText(text)
  if (!embedding) return
  await db
    .insert(episodeEmbeddings)
    .values({ episodeId, embedding })
    .onConflictDoUpdate({ target: episodeEmbeddings.episodeId, set: { embedding } })
}

export async function semanticSearch(q: string): Promise<{ id: string; title: string; distance: number }[]> {
  if (!q.trim()) return []
  const queryEmbedding = await embedText(q.trim()) // null on replay/anthropic → no semantic results
  if (!queryEmbedding) return []
  const distance = cosineDistance(episodeEmbeddings.embedding, queryEmbedding)
  return db
    .select({ id: episodes.id, title: episodes.title, distance: sql<number>`${distance}` })
    .from(episodeEmbeddings)
    .innerJoin(episodes, eq(episodes.id, episodeEmbeddings.episodeId))
    .where(eq(episodes.status, 'published'))
    .orderBy(distance)
    .limit(5)
}
