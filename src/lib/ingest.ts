import { eq } from 'drizzle-orm'
import { db } from '@/db'
import { clubs, people, episodes, credits, topics, episodeTopics, type DraftCredit } from '@/db/schema'
import { extractInvite, extractTranscript } from './extract'
import { parseIcs } from './ics'
import { unionCredits, unionTopics } from './merge'
import { bestPersonMatch, normalizeName } from './people'
import type { InviteExtraction, TranscriptExtraction } from './schemas'

export type IngestInput = { kind: 'invite' | 'transcript'; text: string; icsRaw?: string }

/** Prose actually fed to the LLM: pasted text, else .ics summary/description. */
export function deriveProse(input: IngestInput): string {
  const ics = input.icsRaw ? parseIcs(input.icsRaw) : null
  return input.text.trim() || [ics?.summary, ics?.description].filter(Boolean).join('\n\n')
}

export async function rosterNames(): Promise<string[]> {
  const roster = await db.select({ displayName: people.displayName }).from(people)
  return roster.map((p) => p.displayName)
}

async function extractForInput(input: IngestInput): Promise<InviteExtraction | TranscriptExtraction> {
  const prose = deriveProse(input)
  const names = await rosterNames()
  return input.kind === 'invite' ? extractInvite(prose, names) : extractTranscript(prose, names)
}

/** Merge a transcript extraction into an existing episode (spec 2026-07-15 Part 1).
 *  Facts (date/club/number/format/locations/audience) are never touched; prose is
 *  overwritten — "what was covered" beats "what will be covered"; people/topics union. */
async function mergeTranscriptIntoEpisode(
  targetEpisodeId: string,
  input: IngestInput,
  x: TranscriptExtraction,
): Promise<string> {
  const [target] = await db.select().from(episodes).where(eq(episodes.id, targetEpisodeId))
  if (!target) throw new Error('Épisode cible introuvable')

  const roster = await db.select({ id: people.id, displayName: people.displayName }).from(people)
  // A published target keeps its people/topics in relation tables, not draft fields —
  // fold them back into draft state so re-review doesn't lose them.
  const creditRows: DraftCredit[] = await db
    .select({ name: people.displayName, role: credits.role, suggestedPersonId: credits.personId })
    .from(credits)
    .innerJoin(people, eq(people.id, credits.personId))
    .where(eq(credits.episodeId, targetEpisodeId))
  const topicRows = await db
    .select({ name: topics.name })
    .from(episodeTopics)
    .innerJoin(topics, eq(topics.id, episodeTopics.topicId))
    .where(eq(episodeTopics.episodeId, targetEpisodeId))

  const mergedCredits = unionCredits(
    unionCredits(creditRows, target.draftCredits, roster),
    x.credits,
    roster,
  )
  const mergedTopics = unionTopics(
    unionTopics(topicRows.map((t) => t.name), target.draftTopics),
    x.topics,
  )

  await db.update(episodes).set({
    title: target.title.trim() ? target.title : x.title,
    synopsisFr: x.synopsisFr.trim() ? x.synopsisFr : target.synopsisFr,
    synopsisEn: x.synopsisEn.trim() ? x.synopsisEn : target.synopsisEn,
    keyTakeaways: x.keyTakeaways.length ? x.keyTakeaways : target.keyTakeaways,
    draftCredits: mergedCredits,
    draftTopics: mergedTopics,
    rawTranscript: input.text,
    status: 'draft',
    updatedAt: new Date(),
  }).where(eq(episodes.id, targetEpisodeId))

  return targetEpisodeId
}

/** Persist an already-computed extraction as a draft episode. No LLM call here. */
export async function persistDraft(
  input: IngestInput,
  extraction: InviteExtraction | TranscriptExtraction,
  targetEpisodeId?: string,
): Promise<string> {
  if (targetEpisodeId) {
    if (input.kind !== 'transcript') {
      throw new Error('Seule une transcription peut être rattachée à un épisode existant')
    }
    return mergeTranscriptIntoEpisode(targetEpisodeId, input, extraction as TranscriptExtraction)
  }

  const roster = await db.select({ id: people.id, displayName: people.displayName }).from(people)
  const allClubs = await db.select({ id: clubs.id, name: clubs.name }).from(clubs)
  const ics = input.icsRaw ? parseIcs(input.icsRaw) : null

  const toDraftCredits = (credits: { name: string; role: DraftCredit['role'] }[]): DraftCredit[] =>
    credits.map((c) => ({ ...c, suggestedPersonId: bestPersonMatch(roster, c.name)?.id ?? null }))

  const matchClub = (name: string | null) => {
    if (!name) return null
    const target = normalizeName(name)
    return allClubs.find((c) => {
      const cn = normalizeName(c.name)
      return cn === target || cn.includes(target) || target.includes(cn)
    })?.id ?? null
  }

  const base = {
    status: 'draft' as const,
    sourceKind: input.kind,
    rawSource: input.text || input.icsRaw || '',
    date: ics?.start ?? null,
    locationOnsite: ics?.location ?? null,
  }

  if (input.kind === 'invite') {
    const x = extraction as InviteExtraction
    const [row] = await db.insert(episodes).values({
      ...base,
      clubId: matchClub(x.club),
      episodeNumber: x.episodeNumber,
      title: x.title,
      format: x.format,
      synopsisFr: x.synopsisFr,
      synopsisEn: x.synopsisEn,
      audienceLists: x.audienceLists,
      draftCredits: toDraftCredits(x.credits),
      draftTopics: x.topics,
    }).returning({ id: episodes.id })
    return row.id
  }

  const x = extraction as TranscriptExtraction
  const [row] = await db.insert(episodes).values({
    ...base,
    clubId: null,
    title: x.title,
    synopsisFr: x.synopsisFr,
    synopsisEn: x.synopsisEn,
    keyTakeaways: x.keyTakeaways,
    draftCredits: toDraftCredits(x.credits),
    draftTopics: x.topics,
  }).returning({ id: episodes.id })
  return row.id
}

export async function ingest(input: IngestInput): Promise<string> {
  const extraction = await extractForInput(input)
  return persistDraft(input, extraction)
}
