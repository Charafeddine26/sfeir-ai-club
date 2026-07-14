import 'dotenv/config'
import { existsSync, readFileSync } from 'node:fs'
import { db } from '../src/db'
import { clubs, people, episodes, credits, topics, episodeTopics, artifacts, episodeEmbeddings } from '../src/db/schema'
import { normalizeName } from '../src/lib/people'
import { slugify } from '../src/lib/format'
import { embedEpisode } from '../src/lib/embeddings'

type SeedFile = {
  club: { slug: string; name: string; tagline?: string; description?: string; scheduleNote?: string; isFictional: boolean }
  episodes: {
    episodeNumber: number | null; title: string; dateIso: string | null; format?: string | null
    locationOnsite?: string | null; locationRemote?: string | null
    synopsisFr?: string | null; synopsisEn?: string | null
    keyTakeaways?: string[]; audienceLists?: string[]
    credits: { name: string; role: 'presenter' | 'co_presenter' | 'organizer' }[]
    topics: string[]
    artifacts?: { kind: 'slides' | 'repo' | 'recording' | 'other'; url: string; label?: string | null }[]
    transcript?: string | null   // fictional club only — becomes rawSource, sourceKind 'transcript'
    status: 'draft' | 'published'
  }[]
}

async function upsertPerson(name: string): Promise<string> {
  const normalized = normalizeName(name)
  const existing = await db.query.people.findFirst({ where: (p, { eq }) => eq(p.normalizedName, normalized) })
  if (existing) return existing.id
  const [row] = await db.insert(people).values({ displayName: name, normalizedName: normalized }).returning({ id: people.id })
  return row.id
}

async function loadFile(path: string) {
  const data = JSON.parse(readFileSync(path, 'utf8')) as SeedFile
  const [club] = await db.insert(clubs).values(data.club).returning({ id: clubs.id })
  for (const e of data.episodes) {
    const [ep] = await db.insert(episodes).values({
      clubId: club.id, episodeNumber: e.episodeNumber, title: e.title,
      date: e.dateIso ? new Date(e.dateIso) : null,
      format: e.format ?? null, locationOnsite: e.locationOnsite ?? null, locationRemote: e.locationRemote ?? null,
      synopsisFr: e.synopsisFr ?? null, synopsisEn: e.synopsisEn ?? null,
      keyTakeaways: e.keyTakeaways ?? [], audienceLists: e.audienceLists ?? [],
      status: e.status, sourceKind: e.transcript ? 'transcript' : 'manual',
      rawSource: e.transcript ?? null,
    }).returning({ id: episodes.id })
    for (const c of e.credits) {
      await db.insert(credits).values({ episodeId: ep.id, personId: await upsertPerson(c.name), role: c.role })
    }
    for (const t of e.topics) {
      const slug = slugify(t)
      const existing = await db.query.topics.findFirst({ where: (tt, { eq }) => eq(tt.slug, slug) })
      const topicId = existing?.id ?? (await db.insert(topics).values({ name: t, slug }).returning({ id: topics.id }))[0].id
      await db.insert(episodeTopics).values({ episodeId: ep.id, topicId })
    }
    for (const a of e.artifacts ?? []) {
      await db.insert(artifacts).values({ episodeId: ep.id, kind: a.kind, url: a.url, label: a.label ?? null })
    }
    // semantic index (stretch): gate silently skips real-club rows on fallback providers
    try { await embedEpisode(ep.id) } catch (err) { console.error(`[embed] ${e.title}:`, err) }
  }
  console.log(`seeded ${data.club.name} (${data.episodes.length} episodes)`)
}

async function main() {
  await db.delete(episodeEmbeddings); await db.delete(artifacts); await db.delete(episodeTopics)
  await db.delete(topics); await db.delete(credits); await db.delete(episodes)
  await db.delete(people); await db.delete(clubs)
  await loadFile('seed/fictional/club.json')
  if (existsSync('seed/real-ai-club.json')) await loadFile('seed/real-ai-club.json')
  else console.log('seed/real-ai-club.json absent — skipped (user-supplied, see seed/real-ai-club.example.json)')
  process.exit(0)
}
main()
