/**
 * Generates RFC 5545 iCalendar (.ics) content for SFEIR Club Archive episodes.
 */

export type CalendarEventItem = {
  id: string
  title: string
  date: Date | null
  clubName: string | null
  synopsis: string | null
  location: string | null
  presenters: string[]
}

function formatDateToICS(d: Date): string {
  return d.toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z'
}

function escapeICS(str: string): string {
  return str
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\n/g, '\\n')
}

export function generateICSFeed(events: CalendarEventItem[], baseUrl: string): string {
  const lines: string[] = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//SfeirClubArchive//Calendar Feed//FR',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'X-WR-CALNAME:Clubs SFEIR - Épisodes & Sessions',
    'X-WR-TIMEZONE:Europe/Paris',
  ]

  for (const item of events) {
    if (!item.date) continue

    const startDate = new Date(item.date)
    // Default session length: 1 hour if not specified
    const endDate = new Date(startDate.getTime() + 60 * 60 * 1000)
    const episodeUrl = `${baseUrl}/episodes/${item.id}`

    const summary = item.clubName ? `[${item.clubName}] ${item.title}` : item.title
    const descriptionParts: string[] = []

    if (item.synopsis) {
      descriptionParts.push(item.synopsis)
    }
    if (item.presenters.length > 0) {
      descriptionParts.push(`Intervenants: ${item.presenters.join(', ')}`)
    }
    descriptionParts.push(`Plus d'informations: ${episodeUrl}`)

    const description = descriptionParts.join('\n\n')

    lines.push(
      'BEGIN:VEVENT',
      `UID:ep-${item.id}@sfeir.com`,
      `DTSTAMP:${formatDateToICS(new Date())}`,
      `DTSTART:${formatDateToICS(startDate)}`,
      `DTEND:${formatDateToICS(endDate)}`,
      `SUMMARY:${escapeICS(summary)}`,
      `DESCRIPTION:${escapeICS(description)}`,
      `URL:${escapeICS(episodeUrl)}`
    )

    if (item.location) {
      lines.push(`LOCATION:${escapeICS(item.location)}`)
    }

    lines.push('END:VEVENT')
  }

  lines.push('END:VCALENDAR')
  return lines.join('\r\n')
}
