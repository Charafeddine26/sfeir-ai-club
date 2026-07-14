import { describe, it, expect, beforeAll } from 'vitest'
import { db } from '@/db'
import { clubs, people, episodes, credits, topics, episodeTopics } from '@/db/schema'
import { applyApprove } from '@/app/actions'
import { eq } from 'drizzle-orm'

describe('applyApprove', () => {
  let clubId = ''
  let existingPersonId = ''
  let draftId = ''

  beforeAll(async () => {
    await db.delete(episodes); await db.delete(people); await db.delete(topics); await db.delete(clubs)
    ;[{ id: clubId }] = await db.insert(clubs).values({ slug: 'c', name: 'Club Test', isFictional: true }).returning({ id: clubs.id })
    ;[{ id: existingPersonId }] = await db.insert(people).values({ displayName: 'Maxime Delcourt', normalizedName: 'maxime delcourt' }).returning({ id: people.id })
    ;[{ id: draftId }] = await db.insert(episodes).values({ title: 'Brouillon', status: 'draft', sourceKind: 'invite' }).returning({ id: episodes.id })
  })

  it('publishes, resolves credits (existing + new person), creates topics', async () => {
    await applyApprove({
      episodeId: draftId, clubId, title: 'Épisode publié', episodeNumber: 7,
      dateIso: '2026-07-23T10:00:00.000Z', format: 'midi',
      locationOnsite: 'Salle Test', locationRemote: null,
      synopsisFr: 'Résumé.', synopsisEn: 'Summary.', keyTakeaways: ['a'], audienceLists: [],
      credits: [
        { personId: existingPersonId, role: 'presenter' },
        { newName: 'Sacha Lemoine', role: 'organizer' },
      ],
      topics: ['Standards Web', 'JavaScript'],
      artifacts: [{ kind: 'repo', url: 'https://example.com/repo', label: null }],
    })
    const [ep] = await db.select().from(episodes).where(eq(episodes.id, draftId))
    expect(ep.status).toBe('published')
    expect(ep.clubId).toBe(clubId)
    expect(ep.draftCredits).toEqual([])
    const creditRows = await db.select().from(credits).where(eq(credits.episodeId, draftId))
    expect(creditRows.length).toBe(2)
    const allPeople = await db.select().from(people)
    expect(allPeople.length).toBe(2) // Sacha created exactly once
    const topicRows = await db.select().from(topics)
    expect(topicRows.map((t) => t.slug).sort()).toEqual(['javascript', 'standards-web'])
    const links = await db.select().from(episodeTopics).where(eq(episodeTopics.episodeId, draftId))
    expect(links.length).toBe(2)
  })
})
