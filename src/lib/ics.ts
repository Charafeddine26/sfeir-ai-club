import ical from 'node-ical'

export type IcsFields = {
  start: Date | null
  end: Date | null
  location: string | null
  organizerEmail: string | null
  summary: string | null
  description: string | null
}

const EMPTY: IcsFields = { start: null, end: null, location: null, organizerEmail: null, summary: null, description: null }

export function parseIcs(icsText: string): IcsFields {
  let parsed: ical.CalendarResponse
  try {
    parsed = ical.sync.parseICS(icsText)
  } catch {
    return EMPTY
  }
  const event = Object.values(parsed).find((c): c is ical.VEvent => (c as ical.VEvent).type === 'VEVENT')
  if (!event) return EMPTY

  const organizerRaw = typeof event.organizer === 'string' ? event.organizer : (event.organizer as { val?: string } | undefined)?.val
  const organizerEmail = organizerRaw?.replace(/^mailto:/i, '').trim() || null

  return {
    start: event.start ? new Date(event.start) : null,
    end: event.end ? new Date(event.end) : null,
    location: event.location?.toString().trim() || null,
    organizerEmail,
    summary: event.summary?.toString().trim() || null,
    description: event.description?.toString().trim() || null,
  }
}
