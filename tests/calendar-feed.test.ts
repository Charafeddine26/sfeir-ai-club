import { describe, it, expect } from 'vitest'
import { generateICSFeed } from '@/lib/ics-export'

describe('generateICSFeed', () => {
  it('generates a valid iCalendar VCALENDAR string with VEVENT entries', () => {
    const events = [
      {
        id: 'ep-123',
        title: 'Session React 19 & Next.js 16',
        date: new Date('2026-08-15T14:00:00.000Z'),
        clubName: 'Club Web',
        synopsis: 'Présentation des nouveautés et retours d\'expérience.',
        location: 'SFEIR Paris / Google Meet',
        presenters: ['Alexandre Dupont', 'Sarah Bernard'],
      },
    ]

    const icsText = generateICSFeed(events, 'http://localhost:3000')

    expect(icsText).toContain('BEGIN:VCALENDAR')
    expect(icsText).toContain('PRODID:-//SfeirClubArchive//Calendar Feed//FR')
    expect(icsText).toContain('BEGIN:VEVENT')
    expect(icsText).toContain('SUMMARY:[Club Web] Session React 19 & Next.js 16')
    expect(icsText).toContain('LOCATION:SFEIR Paris / Google Meet')
    expect(icsText).toContain('URL:http://localhost:3000/episodes/ep-123')
    expect(icsText).toContain('END:VEVENT')
    expect(icsText).toContain('END:VCALENDAR')
  })
})
