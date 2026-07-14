import { notFound } from 'next/navigation'
import { getClubBySlug } from '@/lib/queries'
import { EpisodeCard } from '@/components/ui'

export default async function ClubPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const data = await getClubBySlug(slug)
  if (!data) notFound()
  const { club, upcoming, past } = data

  return (
    <main className="mx-auto max-w-6xl px-5 py-12">
      <header className="max-w-2xl">
        <p className="eyebrow">Club</p>
        <h1 className="mt-2 font-display text-4xl font-extrabold tracking-tight text-fg">{club.name}</h1>
        {club.tagline && <p className="mt-2 text-lg text-accent-text">{club.tagline}</p>}
        {club.description && <p className="mt-4 leading-relaxed text-muted">{club.description}</p>}
        {club.scheduleNote && <p className="mt-4 text-sm text-faint">{club.scheduleNote}</p>}
      </header>

      {upcoming.length > 0 && (
        <section className="mt-12">
          <h2 className="mb-4 font-display text-xl font-bold tracking-tight text-fg">À venir</h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {upcoming.map((ep) => <EpisodeCard key={ep.id} ep={ep} />)}
          </div>
        </section>
      )}

      <section className="mt-12">
        <h2 className="mb-4 font-display text-xl font-bold tracking-tight text-fg">
          {upcoming.length > 0 ? 'Épisodes passés' : 'Tous les épisodes'}
        </h2>
        {past.length === 0 ? (
          <p className="text-muted">Aucun épisode publié pour l’instant.</p>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {past.map((ep) => <EpisodeCard key={ep.id} ep={ep} />)}
          </div>
        )}
      </section>
    </main>
  )
}
