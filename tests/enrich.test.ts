import { describe, it, expect, beforeAll } from 'vitest'
import { eq } from 'drizzle-orm'
import { db } from '@/db'
import { clubs, people, episodes, credits, topics, episodeTopics, artifacts } from '@/db/schema'
import { persistDraft } from '@/lib/ingest'
import { applyApprove } from '@/app/actions'
import type { TranscriptExtraction, InviteExtraction } from '@/lib/schemas'

const transcriptX: TranscriptExtraction = {
  title: 'Titre deviné par le LLM',
  synopsisFr: 'Ce qui a vraiment été couvert pendant la session.',
  synopsisEn: 'What was actually covered during the session.',
  keyTakeaways: ['Premier point clé', 'Deuxième point clé'],
  credits: [
    { name: 'Sofia Marchetti', role: 'presenter' },
    { name: 'Farid Benali', role: 'co_presenter' },
  ],
  topics: ['structured outputs', 'Fiabilité LLM'],
}

const inviteX: InviteExtraction = {
  club: 'Club Cloud & Craft', episodeNumber: 8, title: 'Peu importe',
  synopsisFr: 'x', synopsisEn: 'x', credits: [], topics: [], format: null, audienceLists: [],
}

describe('persistDraft with targetEpisodeId (enrich)', () => {
  let clubId = ''
  let sofiaId = ''
  let episodeId = ''

  beforeAll(async () => {
    await db.delete(episodes)
    await db.delete(people)
    await db.delete(clubs)
    await db.delete(topics)
    ;[{ id: clubId }] = await db.insert(clubs)
      .values({ slug: 'cloud-craft', name: 'Club Cloud & Craft', isFictional: true })
      .returning({ id: clubs.id })
    ;[{ id: sofiaId }] = await db.insert(people)
      .values({ displayName: 'Sofia Marchetti', normalizedName: 'sofia marchetti' })
      .returning({ id: people.id })
    // a published, announced episode — the shape of seeded #7 on demo day
    ;[{ id: episodeId }] = await db.insert(episodes).values({
      clubId, episodeNumber: 7, title: 'Titre annoncé',
      date: new Date('2026-07-23T16:30:00Z'),
      synopsisFr: 'Ce qui était annoncé.', synopsisEn: 'What was announced.',
      status: 'published', sourceKind: 'manual', rawSource: 'email d’annonce',
    }).returning({ id: episodes.id })
    await db.insert(credits).values({ episodeId, personId: sofiaId, role: 'presenter' })
    const [{ id: topicId }] = await db.insert(topics)
      .values({ slug: 'structured-outputs', name: 'Structured Outputs' })
      .returning({ id: topics.id })
    await db.insert(episodeTopics).values({ episodeId, topicId })
    // the shape of seeded #7 on demo day also carries an artifact (slides) — must
    // survive the enrich → review → publish round-trip
    await db.insert(artifacts).values({
      episodeId, kind: 'slides', url: 'https://slides.example.com/deck-42', label: 'Deck de la session',
    })
  })

  it('merges into the target row — no new episode, facts untouched, prose overwritten', async () => {
    const id = await persistDraft({ kind: 'transcript', text: 'transcription brute' }, transcriptX, episodeId)
    expect(id).toBe(episodeId)
    const all = await db.select().from(episodes)
    expect(all).toHaveLength(1)

    const [ep] = all
    // facts: never touched
    expect(ep.clubId).toBe(clubId)
    expect(ep.episodeNumber).toBe(7)
    expect(ep.date?.toISOString()).toBe('2026-07-23T16:30:00.000Z')
    // announced title is canonical; prose fields overwritten
    expect(ep.title).toBe('Titre annoncé')
    expect(ep.synopsisFr).toBe(transcriptX.synopsisFr)
    expect(ep.synopsisEn).toBe(transcriptX.synopsisEn)
    expect(ep.keyTakeaways).toEqual(transcriptX.keyTakeaways)
    // provenance: birth untouched, transcript recorded
    expect(ep.rawSource).toBe('email d’annonce')
    expect(ep.rawTranscript).toBe('transcription brute')
    expect(ep.sourceKind).toBe('manual')
    // back through the human gate
    expect(ep.status).toBe('draft')
    // published credits folded back into draft state + new name appended
    expect(ep.draftCredits.find((c) => c.name === 'Sofia Marchetti')?.suggestedPersonId).toBe(sofiaId)
    expect(ep.draftCredits.find((c) => c.name === 'Farid Benali')?.suggestedPersonId).toBeNull()
    // topics: union, deduped by slug, existing label kept
    expect(ep.draftTopics).toEqual(['Structured Outputs', 'Fiabilité LLM'])
  })

  it('throws on unknown target and writes nothing', async () => {
    await expect(
      persistDraft({ kind: 'transcript', text: 'x' }, transcriptX, '00000000-0000-0000-0000-000000000000'),
    ).rejects.toThrow('introuvable')
    expect(await db.select().from(episodes)).toHaveLength(1)
  })

  it('rejects attaching an invite to an existing episode', async () => {
    await expect(
      persistDraft({ kind: 'invite', text: 'x' }, inviteX, episodeId),
    ).rejects.toThrow()
  })

  it('publish-after-enrich resolves the union credits, republishes, and keeps the existing artifact (demo path)', async () => {
    const [ep] = await db.select().from(episodes).where(eq(episodes.id, episodeId))
    // the fixed review form seeds `artifacts` from the episode's existing rows —
    // mirror that here instead of passing an empty array (which used to delete them)
    const existingArtifacts = await db.select().from(artifacts).where(eq(artifacts.episodeId, episodeId))
    await applyApprove({
      episodeId, clubId, title: ep.title, episodeNumber: ep.episodeNumber,
      dateIso: ep.date!.toISOString(), format: null, locationOnsite: null, locationRemote: null,
      synopsisFr: ep.synopsisFr, synopsisEn: ep.synopsisEn,
      keyTakeaways: ep.keyTakeaways, audienceLists: [],
      credits: ep.draftCredits.map((c) =>
        c.suggestedPersonId
          ? { personId: c.suggestedPersonId, role: c.role }
          : { newName: c.name, role: c.role }),
      topics: ep.draftTopics,
      artifacts: existingArtifacts.map((a) => ({ kind: a.kind, url: a.url, label: a.label })),
    })
    const [after] = await db.select().from(episodes).where(eq(episodes.id, episodeId))
    expect(after.status).toBe('published')
    const credRows = await db.select().from(credits).where(eq(credits.episodeId, episodeId))
    expect(credRows).toHaveLength(2)
    // the artifact seeded on the target episode must survive the round-trip
    const artifactRows = await db.select().from(artifacts).where(eq(artifacts.episodeId, episodeId))
    expect(artifactRows).toHaveLength(1)
    expect(artifactRows[0].url).toBe('https://slides.example.com/deck-42')
  })

  it('still inserts a new row when no target is given (regression)', async () => {
    const id = await persistDraft({ kind: 'transcript', text: 'autre transcription' }, transcriptX)
    expect(id).not.toBe(episodeId)
    expect(await db.select().from(episodes)).toHaveLength(2)
  })

  it('fills the title when the target has none', async () => {
    const [{ id: bareId }] = await db.insert(episodes)
      .values({ clubId, status: 'draft', sourceKind: 'manual' }) // title defaults to ''
      .returning({ id: episodes.id })
    await persistDraft({ kind: 'transcript', text: 't' }, transcriptX, bareId)
    const [bare] = await db.select().from(episodes).where(eq(episodes.id, bareId))
    expect(bare.title).toBe(transcriptX.title)
  })
})
