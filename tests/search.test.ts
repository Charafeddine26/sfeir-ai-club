import { describe, it, expect, beforeAll } from 'vitest'
import { db } from '@/db'
import { clubs, episodes } from '@/db/schema'
import { searchEpisodes } from '@/lib/search'

describe('searchEpisodes', () => {
  beforeAll(async () => {
    await db.delete(episodes); await db.delete(clubs)
    const [club] = await db.insert(clubs).values({ slug: 's', name: 'Club S', isFictional: true }).returning({ id: clubs.id })
    await db.insert(episodes).values([
      { clubId: club.id, title: 'Observabilité en pratique', synopsisFr: 'Traces et métriques.', status: 'published' },
      { clubId: club.id, title: 'Kubernetes du quotidien', synopsisEn: 'Everyday cluster operations.', status: 'published' },
      { clubId: club.id, title: 'Épisode secret', synopsisFr: 'Observabilité cachée.', status: 'draft' },
    ])
  })

  it('matches French title', async () => {
    const r = await searchEpisodes('observabilité')
    expect(r.map((e) => e.title)).toContain('Observabilité en pratique')
  })
  it('matches English synopsis', async () => {
    const r = await searchEpisodes('cluster')
    expect(r.map((e) => e.title)).toContain('Kubernetes du quotidien')
  })
  it('never returns drafts', async () => {
    const r = await searchEpisodes('observabilité')
    expect(r.map((e) => e.title)).not.toContain('Épisode secret')
  })
})
