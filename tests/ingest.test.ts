import { describe, it, expect, beforeAll } from 'vitest'
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import path from 'node:path'
import { db } from '@/db'
import { clubs, people, episodes } from '@/db/schema'
import { ingest } from '@/lib/ingest'
import { inputHash } from '@/lib/llm'
import { eq } from 'drizzle-orm'

describe('ingest (invite, replay-backed)', () => {
  let clubId = ''
  let personId = ''

  beforeAll(async () => {
    await db.delete(episodes)
    await db.delete(people)
    await db.delete(clubs)
    ;[{ id: clubId }] = await db.insert(clubs).values({ slug: 'sfeir-lux-ai-club', name: 'SFEIR LUX AI Club', isFictional: false }).returning({ id: clubs.id })
    ;[{ id: personId }] = await db.insert(people).values({ displayName: 'Maxime Delcourt', normalizedName: 'maxime delcourt' }).returning({ id: people.id })
    const input = readFileSync('fixtures/invite-golden.txt', 'utf8')
    const expected = JSON.parse(readFileSync('fixtures/invite-golden.expected.json', 'utf8'))
    expected.synopsisFr = 'Un synopsis de test en français, assez long pour être réaliste et vérifiable.'
    expected.synopsisEn = 'A test synopsis in English, long enough to be realistic and verifiable.'
    mkdirSync('fixtures/replay', { recursive: true })
    writeFileSync(path.join('fixtures/replay', `${inputHash(input)}.json`), JSON.stringify(expected))
  })

  it('creates a draft with club match, suggested person, draft credits/topics', async () => {
    const text = readFileSync('fixtures/invite-golden.txt', 'utf8')
    const id = await ingest({ kind: 'invite', text })
    const [ep] = await db.select().from(episodes).where(eq(episodes.id, id))
    expect(ep.status).toBe('draft')
    expect(ep.sourceKind).toBe('invite')
    expect(ep.clubId).toBe(clubId)              // matched by name, not created
    expect(ep.episodeNumber).toBe(5)
    expect(ep.date).toBeNull()                   // pasted prose: no LLM dates, human enters
    expect(ep.rawSource).toBe(text)
    expect(ep.draftCredits.find((c) => c.name === 'Maxime Delcourt')?.suggestedPersonId).toBe(personId)
    expect(ep.draftCredits.find((c) => c.name === 'Sacha Lemoine')?.suggestedPersonId).toBeNull()
    expect(ep.draftTopics.length).toBeGreaterThan(0)
    const allPeople = await db.select().from(people)
    expect(allPeople.length).toBe(1)             // ingest never mints Person rows
  })

  it('fills date/location from .ics when provided', async () => {
    const text = readFileSync('fixtures/invite-golden.txt', 'utf8')
    const icsRaw = readFileSync('tests/fixtures/invite.ics', 'utf8')
    const id = await ingest({ kind: 'invite', text, icsRaw })
    const [ep] = await db.select().from(episodes).where(eq(episodes.id, id))
    expect(ep.date?.toISOString()).toBe('2026-07-23T10:00:00.000Z')
    expect(ep.locationOnsite).toContain('Salle Test')
  })
})
