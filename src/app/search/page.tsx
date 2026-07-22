import Link from 'next/link'
import { Sparkle, ArrowUpRight, FilmSlate } from '@phosphor-icons/react/dist/ssr'
import { searchEpisodes } from '@/lib/search'
import { semanticSearch } from '@/lib/embeddings'
import { formatDateShort } from '@/lib/format'
import { SearchConsole } from '@/components/SearchConsole'
import { Badge } from '@/components/ui'

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>
}) {
  const { q = '' } = await searchParams
  const query = q.trim()
  const results = query ? await searchEpisodes(query) : []
  const keywordIds = new Set(results.map((r) => r.id))
  const semantic = query
    ? (await semanticSearch(query)).filter((s) => !keywordIds.has(s.id))
    : []

  return (
    <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6 md:py-12 font-sans">
      {/* Search Header Masthead */}
      <div className="relative overflow-hidden rounded-2xl border-2 border-border-strong bg-surface p-6 shadow-[5px_5px_0px_0px_var(--color-border-strong)] md:p-8">
        <div className="pointer-events-none absolute -right-24 -top-24 size-96 rounded-full bg-accent/10 blur-3xl" />
        <div className="pointer-events-none absolute inset-0 bg-dot-matrix opacity-30" />

        <div className="relative z-10">
          <div className="inline-flex items-center gap-2 rounded border border-border-strong bg-surface-2 px-3 py-1 font-mono text-[11px] font-bold text-fg shadow-xs">
            <span className="inline-block size-2 rounded-full bg-accent animate-pulse" />
            <span>COMMAND SEARCH // SFEIR ARCHIVE INDEX</span>
          </div>

          <h1 className="mt-4 font-display text-3xl font-black leading-tight tracking-tight text-fg sm:text-4xl">
            Qu'est-ce qu'on a couvert sur... ?
          </h1>
          <p className="mt-2 font-sans text-sm text-muted">
            Recherche en temps réel à travers tous les épisodes, présentateurs, transcriptions et sujets.
          </p>

          <SearchConsole initialQuery={query} />
        </div>
      </div>

      {/* Results Section */}
      <section className="mt-10">
        {!query ? (
          <div className="rounded-xl border-2 border-dashed border-border-strong bg-surface-2 p-10 text-center font-mono">
            <FilmSlate className="mx-auto h-10 w-10 text-faint" />
            <p className="mt-3 text-xs font-bold uppercase text-fg">Tapez un mot-clé ou utilisez ⌘K</p>
            <p className="mt-1 text-[11px] text-muted max-w-sm mx-auto">
              Saisissez un sujet (ex: React, MCP, Cloud), un nom d'intervenant ou un titre pour explorer l'archive.
            </p>
          </div>
        ) : results.length === 0 ? (
          <div className="rounded-xl border-2 border-dashed border-border-strong bg-surface-2 p-10 text-center font-mono">
            <p className="text-xs font-bold uppercase text-accent">Aucun épisode trouvé</p>
            <p className="mt-1 text-[11px] text-muted">
              Aucun résultat pour « {query} ». Essayez d'autres mots-clés ou consultez la matrice des sujets.
            </p>
          </div>
        ) : (
          <div>
            <div className="mb-4 flex items-center justify-between font-mono text-xs font-bold text-fg">
              <span className="rounded bg-accent px-2 py-0.5 text-accent-fg">
                RÉSULTATS DE RECHERCHE ({results.length})
              </span>
              <span className="text-muted uppercase">SFEIR ARCHIVE INDEX</span>
            </div>

            <div className="space-y-4">
              {results.map((r) => (
                <Link
                  key={r.id}
                  href={`/episodes/${r.id}`}
                  className="group relative flex flex-col justify-between rounded-xl border-2 border-border-strong bg-surface p-5 shadow-[3px_3px_0px_0px_var(--color-border-strong)] transition-all hover:-translate-y-0.5 hover:border-accent hover:shadow-[4px_4px_0px_0px_var(--color-accent)] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-xs">
                    {r.clubName && (
                      <span className="font-extrabold uppercase text-accent">
                        {r.clubName}
                      </span>
                    )}
                    <span className="text-faint">{formatDateShort(r.date)}</span>
                  </div>

                  <h2 className="mt-2 font-display text-xl font-bold tracking-tight text-fg transition-colors group-hover:text-accent">
                    {r.title}
                  </h2>

                  {r.synopsisFr && (
                    <p className="mt-2 line-clamp-2 font-sans text-xs leading-relaxed text-muted">
                      {r.synopsisFr}
                    </p>
                  )}

                  <div className="mt-4 flex items-center justify-between border-t border-border-strong/60 pt-3 font-mono text-xs">
                    <span className="font-bold text-fg">CONSULTER LA FICHE</span>
                    <div className="flex items-center justify-center rounded border-2 border-border-strong bg-surface-2 p-1 text-fg transition-all group-hover:border-accent group-hover:bg-accent group-hover:text-accent-fg group-hover:shadow-[2px_2px_0px_0px_var(--color-accent)]">
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* Semantic Results Section (Stretch) */}
      {semantic.length > 0 && (
        <section className="mt-12 border-t-2 border-border-strong pt-8">
          <div className="mb-4 flex items-center gap-2 font-mono text-xs font-bold text-fg">
            <Sparkle weight="fill" className="size-4 text-accent animate-pulse" />
            <span className="rounded bg-accent px-2 py-0.5 text-accent-fg">PROCHE DU SENS //</span>
            <span>RÉSULTATS SEMANTIQUES</span>
          </div>

          <div className="space-y-3">
            {semantic.map((r) => (
              <Link
                key={r.id}
                href={`/episodes/${r.id}`}
                className="group flex items-center justify-between rounded-xl border-2 border-border-strong bg-surface-2 p-4 shadow-[2px_2px_0px_0px_var(--color-border-strong)] transition-all hover:border-accent hover:shadow-[3px_3px_0px_0px_var(--color-accent)]"
              >
                <div>
                  <h3 className="font-display text-base font-bold text-fg group-hover:text-accent">
                    {r.title}
                  </h3>
                  <span className="font-mono text-[10px] text-faint">
                    PERTINENCE SÉMANTIQUE : {((1 - r.distance) * 100).toFixed(0)}%
                  </span>
                </div>
                <ArrowUpRight className="h-4 w-4 text-faint transition-transform group-hover:text-accent group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </Link>
            ))}
          </div>
        </section>
      )}
    </main>
  )
}
