import Link from 'next/link'
import { MagnifyingGlass, Sparkle } from '@phosphor-icons/react/dist/ssr'
import { searchEpisodes } from '@/lib/search'
import { semanticSearch } from '@/lib/embeddings'
import { formatDateShort } from '@/lib/format'

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>
}) {
  const { q = '' } = await searchParams
  const query = q.trim()
  const results = query ? await searchEpisodes(query) : []
  // semantic results (stretch): empty unless an embedding provider is active
  const keywordIds = new Set(results.map((r) => r.id))
  const semantic = query
    ? (await semanticSearch(query)).filter((s) => !keywordIds.has(s.id))
    : []

  return (
    <main className="mx-auto max-w-3xl px-5 py-12">
      <p className="eyebrow">Recherche</p>
      <h1 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-fg">
        Qu’est-ce qu’on a couvert sur… ?
      </h1>

      <form method="get" className="mt-6">
        <div className="flex items-center gap-2 rounded-xl border border-border-strong bg-surface px-3 shadow-sm focus-within:border-accent focus-within:ring-2 focus-within:ring-accent/25">
          <MagnifyingGlass weight="bold" className="size-5 shrink-0 text-faint" />
          <input
            type="search"
            name="q"
            defaultValue={query}
            autoFocus
            placeholder="Un sujet, un titre, un prénom…"
            className="h-12 w-full bg-transparent text-fg outline-none placeholder:text-faint"
          />
          <button type="submit" className="btn-accent h-9 px-4 text-sm">Chercher</button>
        </div>
      </form>

      <section className="mt-8">
        {!query ? (
          <p className="text-muted">Tapez un mot-clé pour explorer l’archive.</p>
        ) : results.length === 0 ? (
          <p className="text-muted">
            Aucun épisode trouvé pour «&nbsp;{query}&nbsp;». Essayez un sujet ou un prénom.
          </p>
        ) : (
          <>
            <p className="mb-4 text-sm text-faint">
              {results.length} résultat{results.length > 1 ? 's' : ''}
            </p>
            <ul className="divide-y divide-border">
              {results.map((r) => (
                <li key={r.id}>
                  <Link href={`/episodes/${r.id}`} className="group block py-4">
                    <div className="flex items-baseline justify-between gap-4">
                      <h2 className="font-display text-lg font-semibold tracking-tight text-fg group-hover:text-accent-text">
                        {r.title}
                      </h2>
                      <span className="shrink-0 text-sm text-faint">{formatDateShort(r.date)}</span>
                    </div>
                    {r.clubName && <p className="mt-0.5 text-sm text-accent-text">{r.clubName}</p>}
                    {r.synopsisFr && (
                      <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-muted">{r.synopsisFr}</p>
                    )}
                  </Link>
                </li>
              ))}
            </ul>
          </>
        )}
      </section>

      {semantic.length > 0 && (
        <section className="mt-10 border-t border-border pt-8">
          <p className="mb-4 inline-flex items-center gap-1.5 eyebrow">
            <Sparkle weight="fill" className="size-3.5 text-accent" />
            Proche du sens
          </p>
          <ul className="divide-y divide-border">
            {semantic.map((r) => (
              <li key={r.id}>
                <Link href={`/episodes/${r.id}`} className="group flex items-baseline justify-between gap-4 py-3">
                  <span className="font-display font-semibold tracking-tight text-fg group-hover:text-accent-text">
                    {r.title}
                  </span>
                  <span className="shrink-0 font-mono text-xs text-faint">
                    {(1 - r.distance).toFixed(2)}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </main>
  )
}
