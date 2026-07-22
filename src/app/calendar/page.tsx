import type { Metadata } from 'next'
import { CalendarBlank, Sparkle, DownloadSimple } from '@phosphor-icons/react/dist/ssr'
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
    <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 md:py-12 font-sans">
      {/* Page Title & Swiss Architectural Masthead */}
      <section className="relative overflow-hidden rounded-2xl border-2 border-border-strong bg-surface p-6 shadow-[5px_5px_0px_0px_var(--color-border-strong)] md:p-8 mb-8">
        <div className="pointer-events-none absolute -right-24 -top-24 size-96 rounded-full bg-accent/10 blur-3xl" />
        <div className="pointer-events-none absolute inset-0 bg-dot-matrix opacity-30" />

        {/* Blueprint Corner Ticks */}
        <span className="absolute top-2 left-3 select-none font-mono text-xs font-black text-border-strong">+</span>
        <span className="absolute top-2 right-3 select-none font-mono text-xs font-black text-border-strong">+</span>
        <span className="absolute bottom-2 left-3 select-none font-mono text-xs font-black text-border-strong">+</span>
        <span className="absolute bottom-2 right-3 select-none font-mono text-xs font-black text-border-strong">+</span>

        <div className="relative z-10 flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div>
            <div className="inline-flex items-center gap-2 rounded border border-border-strong bg-surface-2 px-3 py-1 font-mono text-[11px] font-bold text-fg shadow-xs">
              <span className="inline-block size-2 rounded-full bg-accent animate-pulse" />
              <span>AGENDA SFEIR // 2026 CALENDAR INDEX</span>
            </div>

            <h1 className="mt-4 font-display text-4xl font-black leading-tight tracking-tight text-fg sm:text-5xl">
              Calendrier des clubs.
            </h1>
            <p className="mt-2 font-sans text-sm text-muted max-w-2xl">
              Explorez les rendez-vous à venir et parcourez l'historique complet des épisodes animés au sein de nos clubs.
            </p>

            <div className="mt-5 flex flex-wrap items-center gap-6 border-t-2 border-border-strong/60 pt-4 font-mono text-xs text-muted">
              <span className="font-extrabold text-fg">
                {data.upcoming.length} SESSIONS À VENIR
              </span>
              <span className="h-3 w-px bg-border-strong/60" />
              <span className="font-extrabold text-fg">
                {data.past.length} ÉPISODES ARCHIVÉS
              </span>
              <span className="h-3 w-px bg-border-strong/60 hidden sm:block" />
              <span className="hidden sm:inline font-bold text-accent">
                {data.clubs.length} CLUBS
              </span>
            </div>
          </div>

          {/* Direct iCal / .ics Subscription Stamp */}
          <div className="shrink-0">
            <a
              href="/api/calendar/ics"
              download="sfeir-clubs.ics"
              className="group flex items-center gap-2 rounded-xl border-2 border-accent bg-accent px-4 py-2.5 font-mono text-xs font-bold uppercase text-accent-fg shadow-[3px_3px_0px_0px_var(--color-border-strong)] transition-all hover:bg-accent-hover hover:shadow-[3px_3px_0px_0px_var(--color-accent)] active:scale-98"
            >
              <DownloadSimple weight="bold" className="size-4" />
              <span>S'ABONNER FLUX (.ICS)</span>
            </a>
          </div>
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
