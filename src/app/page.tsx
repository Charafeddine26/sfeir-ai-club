import Link from 'next/link'
import { ArrowRight, FilmSlate, CalendarDot, MagnifyingGlass, Plus, Radio, Compass, ArrowUpRight } from '@phosphor-icons/react/dist/ssr'
import { getHomeData } from '@/lib/queries'
import { EpisodeCard, Avatar, TopicChip } from '@/components/ui'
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
    <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 md:py-12">
      {/* ------------------------------------------------------------------ */}
      {/* HERO SECTION: Swiss Architectural Masthead & Studio Spotlight      */}
      {/* ------------------------------------------------------------------ */}
      <section className="relative overflow-hidden rounded-2xl border-2 border-border-strong bg-surface p-6 shadow-[5px_5px_0px_0px_var(--color-border-strong)] md:p-10">
        {/* Background Dot Matrix Pattern & Ambient Radial Glow */}
        <div className="pointer-events-none absolute -right-24 -top-24 size-96 rounded-full bg-accent/10 blur-3xl" />
        <div className="pointer-events-none absolute inset-0 bg-dot-matrix opacity-30" />

        {/* Decorative Blueprint Corner Crosshairs */}
        <span className="absolute top-2 left-3 select-none font-mono text-xs font-black text-border-strong">+</span>
        <span className="absolute top-2 right-3 select-none font-mono text-xs font-black text-border-strong">+</span>
        <span className="absolute bottom-2 left-3 select-none font-mono text-xs font-black text-border-strong">+</span>
        <span className="absolute bottom-2 right-3 select-none font-mono text-xs font-black text-border-strong">+</span>

        <div className="relative z-10 grid grid-cols-1 items-start gap-8 lg:grid-cols-12 lg:gap-10">
          {/* Left Column (7 cols): Editorial Pitch & Actions */}
          <div className="flex flex-col justify-between lg:col-span-7">
            <div>
              {/* Archival Monospace Metadata Stamp */}
              <div className="inline-flex items-center gap-2 rounded border-2 border-border-strong bg-surface-2 px-3 py-1 font-mono text-[11px] font-bold text-fg shadow-[2px_2px_0px_0px_var(--color-border-strong)]">
                <span className="inline-block size-2 rounded-full bg-accent animate-pulse" />
                <span>EST. 2026 // SFEIR KNOWLEDGE INDEX</span>
              </div>

              <h1 className="mt-4 font-display text-4xl font-black leading-[1.05] tracking-tight text-fg sm:text-5xl md:text-[3.25rem]">
                La <span className="rounded bg-accent px-2 py-0.5 text-accent-fg -rotate-1 inline-block shadow-xs">mémoire vivante</span> de nos clubs techniques.
              </h1>
              
              <p className="mt-4 font-sans text-base leading-relaxed text-muted md:text-lg max-w-[54ch]">
                Ce qui se dit en session ne s'évapore plus : chaque épisode devient une page indexée, chaque intervenant est crédité, chaque sujet se retrouve.
              </p>

              {/* Primary Action CTAs */}
              <div className="mt-7 flex flex-wrap items-center gap-3">
                <Link
                  href="/search"
                  className="btn-accent h-11 px-5 font-mono text-xs font-bold uppercase shadow-[3px_3px_0px_0px_var(--color-border-strong)] transition-all hover:-translate-y-0.5 hover:bg-accent-hover hover:shadow-[4px_4px_0px_0px_var(--color-accent)] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
                >
                  <MagnifyingGlass weight="bold" className="size-4" />
                  <span>Rechercher un sujet</span>
                </Link>
                <Link
                  href="/ingest"
                  className="btn-ghost h-11 px-5 font-mono text-xs font-bold uppercase border-2 border-border-strong shadow-[3px_3px_0px_0px_var(--color-border-strong)] transition-all hover:-translate-y-0.5 hover:border-accent hover:text-accent hover:shadow-[4px_4px_0px_0px_var(--color-accent)] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
                >
                  <Plus weight="bold" className="size-4 text-accent" />
                  <span>Indexer un épisode</span>
                </Link>
              </div>
            </div>

            {/* Archival Live Status Telemetry Bar */}
            <div className="mt-10 flex flex-wrap items-center gap-6 border-t-2 border-border-strong pt-5 font-mono text-xs text-muted">
              <div className="flex items-center gap-2">
                <span className="size-2 rounded-full bg-ok" />
                <span className="font-extrabold text-fg">{totalEpisodes}</span> ÉPISODES INDEXÉS
              </div>
              <span className="h-3 w-px bg-border-strong" />
              <div className="flex items-center gap-2">
                <span className="font-extrabold text-fg">{clubs.length}</span> CLUBS ACTIFS
              </div>
              <span className="h-3 w-px bg-border-strong hidden sm:block" />
              <div className="hidden sm:flex items-center gap-1.5 text-[11px] text-faint">
                <span>REPLAY: 100% DISPONIBLE</span>
              </div>
            </div>
          </div>

          {/* Right Column (5 cols): Studio Spotlight Card */}
          <div className="lg:col-span-5">
            {nextUpcoming ? (
              <div className="spotlight-card relative overflow-hidden rounded-xl border-2 border-border-strong p-6 text-stone-100 shadow-[4px_4px_0px_0px_var(--color-border-strong)]">
                {/* Illuminated Accent Header */}
                <div className="absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r from-accent via-accent-hover to-accent" />

                <div className="flex items-center justify-between gap-2 border-b border-stone-800/90 pb-3">
                  <div className="flex items-center gap-2">
                    {/* Equalizer Soundwave Bar */}
                    <div className="flex items-end gap-0.5 h-4 px-1" title="Live audio stream index">
                      <span className="w-0.5 bg-accent rounded-full eq-bar-1" />
                      <span className="w-0.5 bg-accent rounded-full eq-bar-2" />
                      <span className="w-0.5 bg-accent rounded-full eq-bar-3" />
                      <span className="w-0.5 bg-accent rounded-full eq-bar-4" />
                      <span className="w-0.5 bg-accent rounded-full eq-bar-5" />
                    </div>
                    <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-accent">
                      PROCHAINE SESSION
                    </span>
                  </div>
                  <span className="font-mono text-xs text-stone-400 font-bold">
                    {formatDateShort(nextUpcoming.date)}
                  </span>
                </div>

                <div className="mt-4">
                  {nextUpcoming.clubName && (
                    <span className="inline-block rounded border border-stone-700 bg-stone-900 px-2 py-0.5 font-mono text-[10px] font-bold uppercase text-accent-text">
                      {nextUpcoming.clubName}
                    </span>
                  )}
                  <h3 className="mt-2 font-display text-xl font-bold leading-snug tracking-tight text-stone-100">
                    {nextUpcoming.title}
                  </h3>
                </div>

                {nextUpcoming.presenters.length > 0 && (
                  <div className="mt-5 flex items-center gap-3 border-t border-stone-800/90 pt-3">
                    <div className="flex -space-x-2">
                      {nextUpcoming.presenters.slice(0, 3).map((p) => (
                        <div key={p} className="ring-2 ring-stone-900 rounded">
                          <Avatar name={p} size="sm" accent />
                        </div>
                      ))}
                    </div>
                    <span className="truncate font-mono text-xs font-semibold text-stone-300">
                      {nextUpcoming.presenters.join(', ')}
                    </span>
                  </div>
                )}

                <Link
                  href={`/episodes/${nextUpcoming.id}`}
                  className="group mt-6 flex items-center justify-between rounded border-2 border-accent bg-accent px-4 py-2.5 font-mono text-xs font-bold uppercase text-accent-fg shadow-[3px_3px_0px_0px_var(--color-border-strong)] transition-all hover:bg-accent-hover hover:shadow-[3px_3px_0px_0px_var(--color-accent)] active:scale-98"
                >
                  <span>CONSULTER LA SESSION</span>
                  <ArrowUpRight weight="bold" className="size-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </Link>
              </div>
            ) : (
              <div className="surface-card flex flex-col items-center justify-center p-8 text-center border-2 border-dashed border-border-strong">
                <div className="grid size-12 place-items-center rounded-lg bg-surface-2 text-faint border border-border-strong">
                  <Radio weight="duotone" className="size-6 text-accent" />
                </div>
                <h3 className="mt-3 font-display text-base font-bold text-fg">
                  Aucune session programmée
                </h3>
                <p className="mt-1 font-sans text-xs text-muted max-w-xs">
                  Un nouvel épisode a eu lieu ? Déposez les notes ou l'enregistrement audio.
                </p>
                <Link href="/ingest" className="btn-accent mt-4 h-9 px-4 font-mono text-xs font-bold uppercase">
                  Indexer un épisode
                </Link>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* ------------------------------------------------------------------ */}
      {/* SECTION 01: LES CLUBS (SWISS BENTO GRID)                           */}
      {/* ------------------------------------------------------------------ */}
      <section className="mt-16">
        <div className="mb-6 flex items-center justify-between border-b-2 border-border-strong pb-3 font-mono">
          <div className="flex items-center gap-3">
            <span className="rounded bg-accent px-2 py-0.5 text-xs font-bold text-accent-fg">01 //</span>
            <h2 className="font-display text-2xl font-black tracking-tight text-fg">LES CLUBS</h2>
          </div>
          <span className="text-xs font-bold text-muted">{clubs.length} DÉPARTEMENTS</span>
        </div>

        {/* Asymmetric Bento Layout */}
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-12">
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
                className={`group relative flex flex-col justify-between rounded-xl border-2 border-border-strong bg-surface p-6 shadow-[3px_3px_0px_0px_var(--color-border-strong)] transition-all hover:-translate-y-1 hover:-rotate-1 hover:border-accent hover:shadow-[4px_4px_0px_0px_var(--color-accent)] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none ${colSpan}`}
              >
                <div>
                  <div className="flex items-center justify-between gap-3 font-mono">
                    <span className="grid size-10 place-items-center rounded border-2 border-border-strong bg-surface-2 font-mono text-xs font-black uppercase text-fg transition-colors group-hover:bg-accent group-hover:border-accent group-hover:text-accent-fg">
                      {monogram}
                    </span>
                    <span className="inline-flex items-center gap-1.5 rounded border border-border-strong bg-surface-2 px-2.5 py-1 text-[11px] font-bold text-muted">
                      <CalendarDot weight="bold" className="size-3 text-accent" />
                      {c.episodeCount} ÉP.
                    </span>
                  </div>

                  <h3 className="mt-4 font-display text-xl font-bold tracking-tight text-fg transition-colors group-hover:text-accent">
                    {c.name}
                  </h3>
                  {c.tagline && (
                    <p className="mt-2 font-sans text-xs leading-relaxed text-muted line-clamp-2">
                      {c.tagline}
                    </p>
                  )}
                </div>

                <div className="mt-6 flex items-center justify-between border-t border-border-strong/60 pt-3 font-mono text-xs font-bold text-muted group-hover:text-fg">
                  <span>EXPLORER LES ARCHIVES</span>
                  <ArrowRight weight="bold" className="size-4 text-faint transition-transform group-hover:translate-x-1 group-hover:text-accent" />
                </div>
              </Link>
            )
          })}
        </div>
      </section>

      {/* ------------------------------------------------------------------ */}
      {/* SECTION 02: DERNIERS ÉPISODES                                      */}
      {/* ------------------------------------------------------------------ */}
      <section className="mt-16">
        <div className="mb-6 flex items-center justify-between border-b-2 border-border-strong pb-3 font-mono">
          <div className="flex items-center gap-3">
            <span className="rounded bg-accent px-2 py-0.5 text-xs font-bold text-accent-fg">02 //</span>
            <h2 className="font-display text-2xl font-black tracking-tight text-fg">DERNIERS ÉPISODES</h2>
          </div>
          <Link href="/search" className="group inline-flex items-center gap-1.5 text-xs font-bold text-accent hover:underline">
            <span>TOUT VOIR</span>
            <Compass weight="bold" className="size-3.5 transition-transform group-hover:rotate-45" />
          </Link>
        </div>

        {latest.length === 0 ? (
          <div className="flex flex-col items-center gap-3 rounded-xl border-2 border-dashed border-border-strong p-12 text-center">
            <FilmSlate weight="duotone" className="size-10 text-faint" />
            <p className="font-mono text-xs text-muted">Aucun épisode publié pour l'instant.</p>
            <Link href="/ingest" className="btn-accent h-10 px-4 font-mono text-xs font-bold uppercase">
              Indexer un épisode <ArrowRight weight="bold" className="size-4" />
            </Link>
          </div>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {latest.map((ep) => (
              <EpisodeCard key={ep.id} ep={ep} />
            ))}
          </div>
        )}
      </section>

      {/* ------------------------------------------------------------------ */}
      {/* SECTION 03: TOPIC INDEX MATRIX                                    */}
      {/* ------------------------------------------------------------------ */}
      <section className="mt-16">
        <div className="mb-6 flex items-center justify-between border-b-2 border-border-strong pb-3 font-mono">
          <div className="flex items-center gap-3">
            <span className="rounded bg-accent px-2 py-0.5 text-xs font-bold text-accent-fg">03 //</span>
            <h2 className="font-display text-2xl font-black tracking-tight text-fg">MATRICE DES SUJETS</h2>
          </div>
          <span className="text-xs font-bold text-muted">RAPID INDEX</span>
        </div>

        <div className="flex flex-wrap gap-2 rounded-xl border-2 border-border-strong bg-surface-2 p-5 shadow-[3px_3px_0px_0px_var(--color-border-strong)]">
          <TopicChip name="Frontend & UI" slug="frontend" />
          <TopicChip name="AI & LLMs" slug="ai" />
          <TopicChip name="Cloud Native" slug="cloud" />
          <TopicChip name="System Architecture" slug="architecture" />
          <TopicChip name="DevOps & CI/CD" slug="devops" />
          <TopicChip name="Mobile & Cross-Platform" slug="mobile" />
          <TopicChip name="Security & Auth" slug="security" />
          <TopicChip name="Performance & CWV" slug="performance" />
        </div>
      </section>
    </main>
  )
}
