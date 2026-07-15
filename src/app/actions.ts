'use server'

import { redirect } from 'next/navigation'
import { eq, sql } from 'drizzle-orm'
import { ingest, persistDraft } from '@/lib/ingest'
import { db } from '@/db'
import { episodes, people, credits, topics, episodeTopics, artifacts } from '@/db/schema'
import { normalizeName } from '@/lib/people'
import { slugify } from '@/lib/format'
import { notifyEpisodePublished } from '@/lib/notifier'
import { embedEpisode } from '@/lib/embeddings'
import { inviteExtraction, transcriptExtraction } from '@/lib/schemas'

export async function ingestAction(formData: FormData): Promise<void> {
  const kind = formData.get('kind') === 'transcript' ? 'transcript' as const : 'invite' as const
  const text = String(formData.get('text') ?? '')
  const file = formData.get('file') as File | null

  let icsRaw: string | undefined
  let bodyText = text
  if (file && file.size > 0) {
    const content = await file.text() // .txt or .ics only — text, never binary (spec §4)
    if (file.name.toLowerCase().endsWith('.ics')) icsRaw = content
    else bodyText = bodyText ? `${bodyText}\n\n${content}` : content
  }
  if (!bodyText.trim() && !icsRaw) throw new Error('Aucun contenu fourni')

  const id = await ingest({ kind, text: bodyText, icsRaw })
  redirect(`/review/${id}`)
}

/** Persist a client-streamed extraction as a draft (Task 14 streaming path).
 *  With targetEpisodeId: merge into that episode instead (spec 2026-07-15 Part 1). */
export async function persistDraftAction(
  kind: 'invite' | 'transcript',
  text: string,
  icsRaw: string | undefined,
  extractionJson: string,
  targetEpisodeId?: string,
): Promise<void> {
  const schema = kind === 'invite' ? inviteExtraction : transcriptExtraction
  const extraction = schema.parse(JSON.parse(extractionJson))
  const id = await persistDraft({ kind, text, icsRaw }, extraction, targetEpisodeId)
  redirect(`/review/${id}`)
}

export type ApprovePayload = {
  episodeId: string
  clubId: string                  // required at approve time (spec: club resolved by human)
  title: string
  episodeNumber: number | null
  dateIso: string | null          // human-entered; null allowed for drafts kept as draft
  format: string | null
  locationOnsite: string | null
  locationRemote: string | null
  synopsisFr: string | null
  synopsisEn: string | null
  keyTakeaways: string[]
  audienceLists: string[]
  credits: { personId?: string; newName?: string; role: 'presenter' | 'co_presenter' | 'organizer' }[]
  topics: string[]
  artifacts: { kind: 'slides' | 'repo' | 'recording' | 'other'; url: string; label: string | null }[]
}

export async function applyApprove(p: ApprovePayload): Promise<void> {
  // resolve credit people: existing id, or upsert-by-normalizedName for new names
  const resolved: { personId: string; role: ApprovePayload['credits'][number]['role'] }[] = []
  for (const c of p.credits) {
    if (c.personId) { resolved.push({ personId: c.personId, role: c.role }); continue }
    const name = c.newName?.trim()
    if (!name) continue
    const [person] = await db.insert(people)
      .values({ displayName: name, normalizedName: normalizeName(name) })
      .onConflictDoUpdate({ target: people.normalizedName, set: { displayName: sql`${people.displayName}` } })
      .returning({ id: people.id })
    resolved.push({ personId: person.id, role: c.role })
  }

  const topicIds: string[] = []
  for (const t of p.topics.map((s) => s.trim()).filter(Boolean)) {
    const [topic] = await db.insert(topics)
      .values({ name: t, slug: slugify(t) })
      .onConflictDoUpdate({ target: topics.slug, set: { name: sql`${topics.name}` } })
      .returning({ id: topics.id })
    topicIds.push(topic.id)
  }

  await db.update(episodes).set({
    clubId: p.clubId, title: p.title, episodeNumber: p.episodeNumber,
    date: p.dateIso ? new Date(p.dateIso) : null,
    format: p.format, locationOnsite: p.locationOnsite, locationRemote: p.locationRemote,
    synopsisFr: p.synopsisFr, synopsisEn: p.synopsisEn,
    keyTakeaways: p.keyTakeaways, audienceLists: p.audienceLists,
    status: 'published', draftCredits: [], draftTopics: [], updatedAt: new Date(),
  }).where(eq(episodes.id, p.episodeId))

  await db.delete(credits).where(eq(credits.episodeId, p.episodeId))
  if (resolved.length) await db.insert(credits).values(resolved.map((r) => ({ ...r, episodeId: p.episodeId })))
  await db.delete(episodeTopics).where(eq(episodeTopics.episodeId, p.episodeId))
  if (topicIds.length) await db.insert(episodeTopics).values(topicIds.map((topicId) => ({ topicId, episodeId: p.episodeId })))
  await db.delete(artifacts).where(eq(artifacts.episodeId, p.episodeId))
  if (p.artifacts.length) await db.insert(artifacts).values(p.artifacts.map((a) => ({ ...a, episodeId: p.episodeId })))

  await notifyEpisodePublished(p.episodeId)
  // semantic index (stretch): privacy-gated, best-effort — never block publishing
  try { await embedEpisode(p.episodeId) } catch (e) { console.error('[embed] failed (publish ok):', e) }
}

export async function approveAction(payloadJson: string): Promise<void> {
  const p = JSON.parse(payloadJson) as ApprovePayload
  if (!p.clubId) throw new Error('Choisissez un club avant de publier')
  await applyApprove(p)
  redirect(`/episodes/${p.episodeId}`)
}

export async function attachAction(draftId: string, targetId: string): Promise<void> {
  const [draft] = await db.select().from(episodes).where(eq(episodes.id, draftId))
  const [target] = await db.select().from(episodes).where(eq(episodes.id, targetId))
  if (!draft || !target) throw new Error('Épisode introuvable')
  // fill-empty-only (spec §5.2): draft values land only where target has nothing
  await db.update(episodes).set({
    synopsisFr: target.synopsisFr ?? draft.synopsisFr,
    synopsisEn: target.synopsisEn ?? draft.synopsisEn,
    keyTakeaways: target.keyTakeaways.length ? target.keyTakeaways : draft.keyTakeaways,
    rawSource: target.rawSource ?? draft.rawSource,
    draftCredits: target.draftCredits.length ? target.draftCredits : draft.draftCredits,
    draftTopics: target.draftTopics.length ? target.draftTopics : draft.draftTopics,
    updatedAt: new Date(),
  }).where(eq(episodes.id, targetId))
  await db.delete(episodes).where(eq(episodes.id, draftId))
  redirect(`/review/${targetId}`)
}
