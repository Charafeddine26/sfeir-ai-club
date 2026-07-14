import Link from 'next/link'
import { ArrowRight, FilmSlate, CalendarDot } from '@phosphor-icons/react/dist/ssr'
import { getHomeData } from '@/lib/queries'
import { EpisodeCard } from '@/components/ui'

// always fresh (DB-backed, no params) — do not prerender at build time
export const dynamic = 'force-dynamic'

export default async function Home() {
  const { clubs, upcoming, latest } = await getHomeData()
  const totalEpisodes = clubs.reduce((n, c) => n + c.episodeCount, 0)

  return (
    <main className="mx-auto max-w-6xl px-5 py-12">
      {/* Intro */}
      <section className="max-w-2xl">
        <p className="eyebrow">Archive des clubs SFEIR</p>
        <h1 className="mt-3 font-display text-4xl font-extrabold leading-[1.05] tracking-tight text-fg sm:text-5xl">
          La mémoire vivante de nos clubs techniques.
        </h1>
        <p className="mt-4 text-lg text-muted">
          Ce qui se dit en session ne s’évapore plus : chaque épisode devient une
          page, chaque intervenant est crédité, chaque sujet se retrouve.
        </p>
      </section>

      {/* Clubs */}
      <section className="mt-12">
        <div className="mb-4 flex items-baseline justify-between">
          <h2 className="font-display text-xl font-bold tracking-tight text-fg">Les clubs</h2>
          <span className="text-sm text-faint">{totalEpisodes} épisodes archivés</span>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          {clubs.map((c) => (
            <Link
              key={c.id}
              href={`/clubs/${c.slug}`}
              className="group surface-card flex items-center justify-between gap-4 p-5 transition-all hover:-translate-y-0.5 hover:border-border-strong hover:shadow-md"
            >
              <div className="min-w-0">
                <h3 className="font-display text-lg font-semibold tracking-tight text-fg group-hover:text-accent-text">
                  {c.name}
                </h3>
                {c.tagline && <p className="mt-0.5 truncate text-sm text-muted">{c.tagline}</p>}
                <p className="mt-2 inline-flex items-center gap-1.5 text-xs text-faint">
                  <CalendarDot weight="bold" className="size-3.5" />
                  {c.episodeCount} épisode{c.episodeCount > 1 ? 's' : ''}
                </p>
              </div>
              <ArrowRight weight="bold" className="size-5 shrink-0 text-faint transition-colors group-hover:text-accent" />
            </Link>
          ))}
        </div>
      </section>

      {/* Upcoming — only when there is something to show */}
      {upcoming.length > 0 && (
        <section className="mt-12">
          <h2 className="mb-4 font-display text-xl font-bold tracking-tight text-fg">À venir</h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {upcoming.map((ep) => <EpisodeCard key={ep.id} ep={ep} />)}
          </div>
        </section>
      )}

      {/* Latest */}
      <section className="mt-12">
        <h2 className="mb-4 font-display text-xl font-bold tracking-tight text-fg">Derniers épisodes</h2>
        {latest.length === 0 ? (
          <div className="surface-card flex flex-col items-center gap-3 p-10 text-center">
            <FilmSlate weight="duotone" className="size-8 text-faint" />
            <p className="text-muted">Aucun épisode publié pour l’instant.</p>
            <Link href="/ingest" className="btn-accent h-10 px-4 text-sm">
              Ajouter le premier <ArrowRight weight="bold" className="size-4" />
            </Link>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {latest.map((ep) => <EpisodeCard key={ep.id} ep={ep} />)}
          </div>
        )}
      </section>
    </main>
  )
}
