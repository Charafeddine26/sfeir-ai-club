import { NextResponse } from 'next/server'
import { getCalendarData } from '@/lib/queries'
import { generateICSFeed } from '@/lib/ics-export'

export const dynamic = 'force-dynamic'

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const clubSlug = searchParams.get('club') || undefined
  const data = await getCalendarData(clubSlug)

  const events = data.allEpisodes.map((ep) => ({
    id: ep.id,
    title: ep.title,
    date: ep.date,
    clubName: ep.clubName,
    synopsis: ep.synopsis,
    location: ep.location,
    presenters: ep.presenters,
  }))

  const baseUrl = process.env.APP_BASE_URL || 'http://localhost:3000'
  const icsText = generateICSFeed(events, baseUrl)

  return new NextResponse(icsText, {
    status: 200,
    headers: {
      'Content-Type': 'text/calendar; charset=utf-8',
      'Content-Disposition': 'attachment; filename="sfeir-clubs.ics"',
      'Cache-Control': 'no-cache, no-store, must-revalidate',
    },
  })
}
