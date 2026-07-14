import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { parseIcs } from '@/lib/ics'

const ics = readFileSync('tests/fixtures/invite.ics', 'utf8')

describe('parseIcs', () => {
  it('extracts start/end as correct UTC instants (Europe/Paris, UTC+2 in July)', () => {
    const f = parseIcs(ics)
    expect(f.start?.toISOString()).toBe('2026-07-23T10:00:00.000Z')
    expect(f.end?.toISOString()).toBe('2026-07-23T11:00:00.000Z')
  })
  it('extracts location, organizer email, summary, description', () => {
    const f = parseIcs(ics)
    expect(f.location).toContain('Salle Test')
    expect(f.organizerEmail).toBe('lemoine.s@example.com')
    expect(f.summary).toContain('Épisode 7')
    expect(f.description).toContain('Maxime Delcourt')
  })
  it('returns nulls for non-event input', () => {
    const f = parseIcs('BEGIN:VCALENDAR\nVERSION:2.0\nEND:VCALENDAR')
    expect(f.start).toBeNull()
    expect(f.location).toBeNull()
  })
})
