import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ArrowLeft, CalendarDot, BookmarkSimple } from '@phosphor-icons/react/dist/ssr'
import { getClubBySlug } from '@/lib/queries'
import { EpisodeCard } from '@/components/ui'

const CLUB_MONOGRAMS: Record<string, string> = {
  frontend: 'FE',
  ai: 'AI',
  cloud: 'CL',
  architecture: 'AR',
  mobile: 'MB',
  devops: 'DO',
}

export default async function ClubPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const data = await getClubBySlug(slug)
  if (!data) notFound()
  const { club, upcoming, past } = data
  const monogram = CLUB_MONOGRAMS[club.slug] || club.slug.slice(0, 2).toUpperCase()

  return (
    <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 md:py-12 font-sans">
      {/* Back Navigation Breadcrumb */}
      <div className="mb-6 flex items-center justify-between font-mono text-xs">
        <Link
          href="/"
          className="group inline-flex items-center gap-1.5 font-bold text-muted transition-colors hover:text-accent"
        >
          <ArrowLeft weight="bold" className="size-4 transition-transform group-hover:-translate-x-1" />
          <span>RETOUR À L'INDEX DES CLUBS</span>
        </Link>

        <span className="rounded border border-border-strong bg-surface-2 px-2.5 py-1 font-bold text-fg">
          DÉPARTEMENT // {club.slug.toUpperCase()}
        </span>
      </div>

      {/* Swiss Architectural Hero Masthead */}
      <section className="relative overflow-hidden rounded-2xl border-2 border-border-strong bg-surface p-6 shadow-[5px_5px_0px_0px_var(--color-border-strong)] md:p-8 mb-10">
        <div className="pointer-events-none absolute -right-24 -top-24 size-96 rounded-full bg-accent/10 blur-3xl" />
        <div className="pointer-events-none absolute inset-0 bg-dot-matrix opacity-30" />

        {/* Blueprint Corner Ticks */}
        <span className="absolute top-2 left-3 select-none font-mono text-xs font-black text-border-strong">+</span>
        <span className="absolute top-2 right-3 select-none font-mono text-xs font-black text-border-strong">+</span>
        <span className="absolute bottom-2 left-3 select-none font-mono text-xs font-black text-border-strong">+</span>
        <span className="absolute bottom-2 right-3 select-none font-mono text-xs font-black text-border-strong">+</span>

        <div className="relative z-10 flex flex-col justify-between gap-6 md:flex-row md:items-start">
          <div className="flex-1">
            <div className="flex flex-wrap items-center gap-3">
              <span className="grid size-10 place-items-center rounded border-2 border-border-strong bg-fg font-mono text-xs font-black uppercase text-bg">
                {monogram}
              </span>
              <div className="inline-flex items-center gap-2 rounded border border-border-strong bg-surface-2 px-3 py-1 font-mono text-[11px] font-bold text-fg shadow-xs">
                <BookmarkSimple weight="bold" className="size-3.5 text-accent" />
                <span>CLUB TECHNIQUE SFEIR</span>
              </div>
            </div>

            <h1 className="mt-4 font-display text-4xl font-black leading-tight tracking-tight text-fg sm:text-5xl">
              {club.name}
            </h1>
            {club.tagline && (
              <p className="mt-2 font-mono text-sm font-bold text-accent">
                {club.tagline}
              </p>
            )}
            {club.description && (
              <p className="mt-3 font-sans text-sm leading-relaxed text-muted max-w-3xl">
                {club.description}
              </p>
            )}
            {club.scheduleNote && (
              <p className="mt-3 font-mono text-xs text-faint">
                RYTHME // {club.scheduleNote}
              </p>
            )}
          </div>

          {/* Telemetry Badge Counter */}
          <div className="shrink-0 font-mono text-xs">
            <div className="flex items-center gap-2 rounded-xl border-2 border-border-strong bg-surface-2 px-4 py-3 shadow-[3px_3px_0px_0px_var(--color-border-strong)]">
              <CalendarDot weight="bold" className="size-4 text-accent" />
              <div>
                <span className="block font-black text-fg text-sm">{upcoming.length + past.length} ÉPISODES</span>
                <span className="text-[10px] text-muted">INDEXÉS DANS CE CLUB</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Upcoming Episodes */}
      {upcoming.length > 0 && (
        <section className="mb-12">
          <div className="mb-6 flex items-center gap-2 font-mono">
            <span className="rounded bg-accent px-2 py-0.5 text-xs font-bold text-accent-fg">01 //</span>
            <h2 className="font-display text-2xl font-black tracking-tight text-fg">SESSIONS À VENIR</h2>
          </div>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {upcoming.map((ep) => <EpisodeCard key={ep.id} ep={ep} />)}
          </div>
        </section>
      )}

      {/* Past Episodes */}
      <section>
        <div className="mb-6 flex items-center justify-between border-b-2 border-border-strong pb-3 font-mono">
          <div className="flex items-center gap-2">
            <span className="rounded bg-accent px-2 py-0.5 text-xs font-bold text-accent-fg">
              {upcoming.length > 0 ? '02 //' : '01 //'}
            </span>
            <h2 className="font-display text-2xl font-black tracking-tight text-fg">
              {upcoming.length > 0 ? 'SESSIONS ARCHIVÉES' : 'TOUS LES ÉPISODES'}
            </h2>
          </div>
          <span className="text-xs font-bold text-muted">{past.length} ÉPISODES</span>
        </div>

        {past.length === 0 ? (
          <div className="rounded-xl border-2 border-dashed border-border-strong bg-surface-2 p-8 text-center font-mono text-xs text-muted">
            Aucun épisode archivé pour l'instant dans ce club.
          </div>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {past.map((ep) => <EpisodeCard key={ep.id} ep={ep} />)}
          </div>
        )}
      </section>
    </main>
  )
}
