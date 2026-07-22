import Link from 'next/link'
import { ArrowRight, FilmSlate, CalendarDot, MagnifyingGlass, Sparkle, Plus, Radio, Compass } from '@phosphor-icons/react/dist/ssr'
import { getHomeData } from '@/lib/queries'
import { EpisodeCard, Avatar } from '@/components/ui'
import { formatDateShort } from '@/lib/format'

// always fresh (DB-backed, no params) — do not prerender at build time
export const dynamic = 'force-dynamic'

// Graphic Monograms for club visual identity
const CLUB_MONOGRAMS: Record<string, string> = {
  frontend: 'FE',
  ai: 'AI',
  cloud: 'CL',
  architecture: 'AR',
  mobile: 'MB',
  devops: 'DO',
}

export default async function Home() {
  const { clubs, upcoming, latest } = await getHomeData()
  const totalEpisodes = clubs.reduce((n, c) => n + c.episodeCount, 0)
  const nextUpcoming = upcoming[0]

  return (
    <main className="mx-auto max-w-6xl px-5 py-8 md:py-12">
      {/* ------------------------------------------------------------------ */}
      {/* HERO SECTION: Archival Cover Story & Spotlight Card                 */}
      {/* ------------------------------------------------------------------ */}
      <section className="relative overflow-hidden rounded-2xl border border-border/80 bg-surface p-6 md:p-10 shadow-sm">
        {/* Ambient radial glow & background pattern */}
        <div className="pointer-events-none absolute -right-20 -top-20 size-96 rounded-full bg-accent/10 blur-3xl" />
        <div className="pointer-events-none absolute inset-0 bg-dot-matrix opacity-40" />

        <div className="relative z-10 grid grid-cols-1 items-start gap-8 lg:grid-cols-12 lg:gap-10">
          {/* Left Column (7 cols): Hero Pitch & Primary Actions */}
          <div className="flex flex-col justify-between lg:col-span-7">
            <div>
              {/* Archival Monospace Metadata Stamp */}
              <div className="inline-flex items-center gap-2 rounded-full border border-border/80 bg-surface-2 px-3 py-1 text-[11px] font-mono font-medium text-muted">
                <span className="inline-block size-2 rounded-full bg-accent animate-pulse" />
                <span>EST. 2026 // SFEIR KNOWLEDGE INDEX</span>
              </div>

              <h1 className="mt-4 font-display text-4xl font-extrabold leading-[1.06] tracking-tight text-fg sm:text-5xl md:text-[3.25rem]">
                La <span className="italic font-serif font-normal text-accent">mémoire vivante</span> de nos clubs techniques.
              </h1>
              <p className="mt-4 text-base leading-relaxed text-muted md:text-lg max-w-[54ch]">
                Ce qui se dit en session ne s’évapore plus : chaque épisode devient une page, chaque intervenant est crédité, chaque sujet se retrouve.
              </p>

              {/* Action Buttons */}
              <div className="mt-7 flex flex-wrap items-center gap-3">
                <Link href="/search" className="btn-accent h-11 px-5 text-sm font-semibold shadow-md shadow-accent/15">
                  <MagnifyingGlass weight="bold" className="size-4" />
                  Rechercher un sujet
                </Link>
                <Link href="/ingest" className="btn-ghost h-11 px-5 text-sm font-medium">
                  <Plus weight="bold" className="size-4 text-muted" />
                  Ajouter un épisode
                </Link>
              </div>
            </div>

            {/* Archival Status Ticker */}
            <div className="mt-10 flex flex-wrap items-center gap-6 border-t border-border/70 pt-5 text-xs text-muted">
              <div className="flex items-center gap-2 font-mono">
                <span className="size-2 rounded-full bg-ok" />
                <span className="font-semibold text-fg">{totalEpisodes}</span> épisodes archivés
              </div>
              <span className="h-3 w-px bg-border" />
              <div className="flex items-center gap-2 font-mono">
                <span className="font-semibold text-fg">{clubs.length}</span> clubs actifs
              </div>
              <span className="h-3 w-px bg-border hidden sm:block" />
              <div className="hidden sm:flex items-center gap-1.5 font-mono text-[11px] text-faint">
                <span>SYS // READY</span>
              </div>
            </div>
          </div>

          {/* Right Column (5 cols): High-Impact Spotlight Card */}
          <div className="lg:col-span-5">
            {nextUpcoming ? (
              <div className="spotlight-card relative overflow-hidden rounded-xl p-6 text-stone-100 ring-1 ring-accent/30 shadow-xl shadow-stone-950/20">
                {/* Subtle illuminated accent bar on card top */}
                <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-accent via-accent-hover to-transparent" />

                <div className="flex items-center justify-between gap-2 border-b border-stone-800/80 pb-3">
                  <div className="flex items-center gap-2">
                    {/* Audio Equalizer Graphic */}
                    <div className="flex items-end gap-0.5 h-4 px-1" title="Live audio stream index">
                      <span className="w-0.5 bg-accent rounded-full eq-bar-1" />
                      <span className="w-0.5 bg-accent rounded-full eq-bar-2" />
                      <span className="w-0.5 bg-accent rounded-full eq-bar-3" />
                      <span className="w-0.5 bg-accent rounded-full eq-bar-4" />
                      <span className="w-0.5 bg-accent rounded-full eq-bar-5" />
                    </div>
                    <span className="font-mono text-[11px] uppercase tracking-wider text-accent-text font-bold">
                      Prochaine session
                    </span>
                  </div>
                  <span className="font-mono text-xs text-stone-400">
                    {formatDateShort(nextUpcoming.date)}
                  </span>
                </div>

                <div className="mt-4">
                  {nextUpcoming.clubName && (
                    <span className="inline-block rounded bg-stone-800/90 px-2 py-0.5 text-[11px] font-mono text-stone-300">
                      {nextUpcoming.clubName}
                    </span>
                  )}
                  <h3 className="mt-2 font-display text-xl font-bold leading-snug tracking-tight text-stone-100">
                    {nextUpcoming.title}
                  </h3>
                </div>

                {nextUpcoming.presenters.length > 0 && (
                  <div className="mt-5 flex items-center gap-3 border-t border-stone-800/80 pt-3">
                    <div className="flex -space-x-2">
                      {nextUpcoming.presenters.slice(0, 3).map((p) => (
                        <div key={p} className="ring-2 ring-stone-900 rounded-full">
                          <Avatar name={p} size="sm" accent />
                        </div>
                      ))}
                    </div>
                    <span className="truncate text-xs font-medium text-stone-300">
                      {nextUpcoming.presenters.join(', ')}
                    </span>
                  </div>
                )}

                <Link
                  href={`/episodes/${nextUpcoming.id}`}
                  className="group mt-6 flex items-center justify-between rounded-lg bg-stone-800/90 px-4 py-2.5 text-xs font-semibold text-stone-100 transition-all hover:bg-accent hover:text-white"
                >
                  <span>Consulter la session</span>
                  <ArrowRight weight="bold" className="size-4 text-stone-400 transition-transform group-hover:translate-x-1 group-hover:text-white" />
                </Link>
              </div>
            ) : (
              <div className="surface-card flex flex-col items-center justify-center p-8 text-center border-dashed border-2">
                <div className="grid size-12 place-items-center rounded-full bg-surface-2 text-faint">
                  <Radio weight="duotone" className="size-6 text-accent" />
                </div>
                <h3 className="mt-3 font-display text-base font-semibold text-fg">
                  Aucune session programmée
                </h3>
                <p className="mt-1 text-xs text-muted max-w-xs">
                  Un nouvel épisode a eu lieu ? Déposez les notes ou l’enregistrement audio.
                </p>
                <Link href="/ingest" className="btn-accent mt-4 h-9 px-4 text-xs font-semibold">
                  Indexer un épisode
                </Link>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* ------------------------------------------------------------------ */}
      {/* SECTION 01: LES CLUBS (BENTO GRID)                                 */}
      {/* ------------------------------------------------------------------ */}
      <section className="mt-16">
        <div className="mb-6 flex items-center justify-between border-b border-border/80 pb-3">
          <div className="flex items-center gap-3">
            <span className="font-mono text-xs font-bold uppercase tracking-widest text-accent">01 //</span>
            <h2 className="font-display text-2xl font-bold tracking-tight text-fg">Les clubs</h2>
          </div>
          <span className="font-mono text-xs text-muted">{clubs.length} départements</span>
        </div>

        {/* Asymmetric Bento Layout (Adapts to 2, 3, or more clubs) */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-12">
          {clubs.map((c, index) => {
            const monogram = CLUB_MONOGRAMS[c.slug] || c.slug.slice(0, 2).toUpperCase()
            
            // Dynamic grid span based on total club count
            let colSpan = 'lg:col-span-6'
            if (clubs.length === 3) {
              colSpan = 'lg:col-span-4'
            } else if (clubs.length > 3) {
              if (index === 0) colSpan = 'lg:col-span-7'
              else if (index === 1) colSpan = 'lg:col-span-5'
              else colSpan = 'lg:col-span-4'
            }

            return (
              <Link
                key={c.id}
                href={`/clubs/${c.slug}`}
                className={`group surface-card relative flex flex-col justify-between p-6 transition-all hover:-translate-y-1 hover:border-border-strong hover:shadow-lg active:scale-[0.99] ${colSpan}`}
              >
                <div>
                  <div className="flex items-center justify-between gap-3">
                    <span className="grid size-9 place-items-center rounded-lg bg-surface-2 font-mono text-xs font-bold text-fg group-hover:bg-accent group-hover:text-accent-fg transition-colors">
                      {monogram}
                    </span>
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-surface-2 px-2.5 py-1 font-mono text-[11px] font-medium text-muted">
                      <CalendarDot weight="bold" className="size-3 text-accent" />
                      {c.episodeCount} ép.
                    </span>
                  </div>

                  <h3 className="mt-4 font-display text-xl font-bold tracking-tight text-fg group-hover:text-accent-text transition-colors">
                    {c.name}
                  </h3>
                  {c.tagline && (
                    <p className="mt-1.5 text-sm leading-relaxed text-muted line-clamp-2">
                      {c.tagline}
                    </p>
                  )}
                </div>

                <div className="mt-6 flex items-center justify-between border-t border-border/60 pt-3 text-xs font-semibold text-muted group-hover:text-fg">
                  <span>Explorer les archives</span>
                  <ArrowRight weight="bold" className="size-4 text-faint transition-transform group-hover:translate-x-1 group-hover:text-accent" />
                </div>
              </Link>
            )
          })}
        </div>
      </section>

      {/* ------------------------------------------------------------------ */}
      {/* SECTION 02: AUTRES SESSIONS À VENIR (if any)                        */}
      {/* ------------------------------------------------------------------ */}
      {upcoming.length > 1 && (
        <section className="mt-16">
          <div className="mb-6 flex items-center justify-between border-b border-border/80 pb-3">
            <div className="flex items-center gap-3">
              <span className="font-mono text-xs font-bold uppercase tracking-widest text-accent">02 //</span>
              <h2 className="font-display text-2xl font-bold tracking-tight text-fg">Autres sessions à venir</h2>
            </div>
            <span className="font-mono text-xs text-muted">{upcoming.length - 1} programmées</span>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {upcoming.slice(1).map((ep) => (
              <EpisodeCard key={ep.id} ep={ep} />
            ))}
          </div>
        </section>
      )}

      {/* ------------------------------------------------------------------ */}
      {/* SECTION 03: DERNIERS ÉPISODES                                      */}
      {/* ------------------------------------------------------------------ */}
      <section className="mt-16">
        <div className="mb-6 flex items-center justify-between border-b border-border/80 pb-3">
          <div className="flex items-center gap-3">
            <span className="font-mono text-xs font-bold uppercase tracking-widest text-accent">
              {upcoming.length > 1 ? '03 //' : '02 //'}
            </span>
            <h2 className="font-display text-2xl font-bold tracking-tight text-fg">Derniers épisodes</h2>
          </div>
          <Link href="/search" className="group inline-flex items-center gap-1.5 text-xs font-semibold text-accent hover:underline">
            <span>Tout voir</span>
            <Compass weight="bold" className="size-3.5 transition-transform group-hover:rotate-45" />
          </Link>
        </div>

        {latest.length === 0 ? (
          <div className="surface-card flex flex-col items-center gap-3 p-12 text-center border-dashed">
            <FilmSlate weight="duotone" className="size-10 text-faint" />
            <p className="text-muted">Aucun épisode publié pour l’instant.</p>
            <Link href="/ingest" className="btn-accent h-10 px-4 text-sm font-semibold">
              Ajouter le premier <ArrowRight weight="bold" className="size-4" />
            </Link>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {latest.map((ep) => (
              <EpisodeCard key={ep.id} ep={ep} />
            ))}
          </div>
        )}
      </section>
    </main>
  )
}


