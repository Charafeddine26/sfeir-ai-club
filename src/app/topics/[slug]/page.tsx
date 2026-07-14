import { notFound } from 'next/navigation'
import { getTopicBySlug } from '@/lib/queries'
import { EpisodeCard } from '@/components/ui'

export default async function TopicPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const data = await getTopicBySlug(slug)
  if (!data) notFound()
  const { topic, episodes } = data

  return (
    <main className="mx-auto max-w-6xl px-5 py-12">
      <header>
        <p className="eyebrow">Sujet</p>
        <h1 className="mt-2 font-display text-4xl font-extrabold tracking-tight text-fg">{topic.name}</h1>
        <p className="mt-2 text-muted">
          {episodes.length} épisode{episodes.length > 1 ? 's' : ''} sur ce sujet
        </p>
      </header>

      <section className="mt-10">
        {episodes.length === 0 ? (
          <p className="text-muted">Aucun épisode publié sur ce sujet.</p>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {episodes.map((ep) => <EpisodeCard key={ep.id} ep={ep} />)}
          </div>
        )}
      </section>
    </main>
  )
}
