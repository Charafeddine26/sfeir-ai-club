import { db } from '@/db'
import { clubs, people, episodes, type DraftCredit } from '@/db/schema'
import { extractInvite, extractTranscript } from './extract'
import { parseIcs } from './ics'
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

/** Persist an already-computed extraction as a draft episode. No LLM call here. */
export async function persistDraft(
  input: IngestInput,
  extraction: InviteExtraction | TranscriptExtraction,
): Promise<string> {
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
