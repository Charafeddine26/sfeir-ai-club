import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ArrowLeft, Hash } from '@phosphor-icons/react/dist/ssr'
import { getTopicBySlug } from '@/lib/queries'
import { EpisodeCard } from '@/components/ui'

export default async function TopicPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const data = await getTopicBySlug(slug)
  if (!data) notFound()
  const { topic, episodes } = data

  return (
    <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 md:py-12 font-sans">
      {/* Back Navigation Breadcrumb */}
      <div className="mb-6 flex items-center justify-between font-mono text-xs">
        <Link
          href="/"
          className="group inline-flex items-center gap-1.5 font-bold text-muted transition-colors hover:text-accent"
        >
          <ArrowLeft weight="bold" className="size-4 transition-transform group-hover:-translate-x-1" />
          <span>RETOUR À L'INDEX DES SUJETS</span>
        </Link>

        <span className="rounded border border-border-strong bg-surface-2 px-2.5 py-1 font-bold text-fg">
          INDEX SUJET // #{topic.slug.toUpperCase()}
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

        <div className="relative z-10 flex flex-col justify-between gap-6 md:flex-row md:items-center">
          <div>
            <div className="inline-flex items-center gap-2 rounded border border-border-strong bg-surface-2 px-3 py-1 font-mono text-[11px] font-bold text-fg shadow-xs">
              <Hash weight="bold" className="size-3.5 text-accent" />
              <span>MATRICE TECHNIQUE</span>
            </div>

            <h1 className="mt-4 font-display text-4xl font-black tracking-tight text-fg sm:text-5xl">
              #{topic.name}
            </h1>
            <p className="mt-2 font-mono text-xs text-muted">
              TOUS LES ÉPISODES INDEXÉS SUR CE THÈME TECHNIQUE.
            </p>
          </div>

          <div className="shrink-0 font-mono text-xs">
            <div className="flex items-center gap-2.5 rounded-xl border-2 border-border-strong bg-surface-2 px-4 py-3 shadow-[3px_3px_0px_0px_var(--color-border-strong)]">
              <div>
                <span className="block font-black text-fg text-sm">{episodes.length} ÉPISODES</span>
                <span className="text-[10px] text-muted">TRAITENT DE CE SUJET</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Episode Grid */}
      <section>
        <div className="mb-6 flex items-center justify-between border-b-2 border-border-strong pb-3 font-mono">
          <div className="flex items-center gap-2">
            <span className="rounded bg-accent px-2 py-0.5 text-xs font-bold text-accent-fg">01 //</span>
            <h2 className="font-display text-2xl font-black tracking-tight text-fg uppercase">
              ÉPISODES INDEXÉS ({episodes.length})
            </h2>
          </div>
        </div>

        {episodes.length === 0 ? (
          <div className="rounded-xl border-2 border-dashed border-border-strong bg-surface-2 p-8 text-center font-mono text-xs text-muted">
            Aucun épisode publié sur ce sujet pour l'instant.
          </div>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {episodes.map((ep) => <EpisodeCard key={ep.id} ep={ep} />)}
          </div>
        )}
      </section>
    </main>
  )
}
