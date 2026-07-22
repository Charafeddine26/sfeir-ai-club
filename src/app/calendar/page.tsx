import type { Metadata } from 'next'
import { CalendarBlank, Sparkle } from '@phosphor-icons/react/dist/ssr'
import { getCalendarData } from '@/lib/queries'
import { CalendarView } from '@/components/calendar/CalendarView'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Calendrier des clubs · SFEIR Club Archive',
  description:
    'Retrouvez le calendrier de toutes les sessions passées et à venir des clubs techniques SFEIR.',
}

export default async function CalendarPage() {
  const data = await getCalendarData()

  return (
    <main className="mx-auto max-w-6xl px-5 py-10 md:py-14">
      {/* Page Title & Hero Header */}
      <section className="mb-10">
        <div className="flex items-center gap-2">
          <span className="eyebrow">Agenda SFEIR</span>
          <span className="inline-flex items-center gap-1 rounded-full border border-accent-soft-border bg-accent-soft px-2.5 py-0.5 text-xs font-semibold text-accent-text">
            <Sparkle weight="fill" className="size-3 text-accent animate-pulse" />
            Vivant
          </span>
        </div>

        <h1 className="mt-3 font-display text-4xl font-extrabold tracking-tight text-fg sm:text-5xl">
          Calendrier des clubs.
        </h1>
        <p className="mt-3 max-w-2xl text-base text-muted md:text-lg">
          Explorez les rendez-vous à venir et parcourez l'historique complet des épisodes animés au sein de nos clubs.
        </p>

        <div className="mt-6 flex flex-wrap items-center gap-6 border-t border-border/70 pt-5 text-xs text-muted">
          <span className="font-semibold text-fg">
            {data.upcoming.length} session{data.upcoming.length > 1 ? 's' : ''} à venir
          </span>
          <span className="h-3 w-px bg-border" />
          <span className="font-semibold text-fg">
            {data.past.length} épisode{data.past.length > 1 ? 's' : ''} archivé{data.past.length > 1 ? 's' : ''}
          </span>
          <span className="h-3 w-px bg-border" />
          <span>{data.clubs.length} clubs</span>
        </div>
      </section>

      {/* Main Interactive Calendar View */}
      <CalendarView
        clubs={data.clubs}
        upcoming={data.upcoming}
        past={data.past}
        allEpisodes={data.allEpisodes}
      />
    </main>
  )
}
