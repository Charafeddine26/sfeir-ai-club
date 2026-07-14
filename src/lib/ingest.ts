import { db } from '@/db'
import { clubs, people, episodes, type DraftCredit } from '@/db/schema'
import { extractInvite, extractTranscript } from './extract'
import { parseIcs } from './ics'
import { bestPersonMatch, normalizeName } from './people'

export type IngestInput = { kind: 'invite' | 'transcript'; text: string; icsRaw?: string }

export async function ingest(input: IngestInput): Promise<string> {
  const roster = await db.select({ id: people.id, displayName: people.displayName }).from(people)
  const rosterNames = roster.map((p) => p.displayName)
  const allClubs = await db.select({ id: clubs.id, name: clubs.name }).from(clubs)

  const ics = input.icsRaw ? parseIcs(input.icsRaw) : null
  const prose = input.text.trim() || [ics?.summary, ics?.description].filter(Boolean).join('\n\n')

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
    const x = await extractInvite(prose, rosterNames)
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

  const x = await extractTranscript(prose, rosterNames)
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
