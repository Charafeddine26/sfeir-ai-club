import { notFound } from 'next/navigation'
import { getPersonById } from '@/lib/queries'
import { Avatar, EpisodeCard } from '@/components/ui'

const ROLE_GROUP: Record<string, string> = {
  presenter: 'Présentations',
  co_presenter: 'Co-présentations',
  organizer: 'Organisation',
}

export default async function PersonPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const data = await getPersonById(id)
  if (!data) notFound()
  const { person, credits } = data

  const groups = (['presenter', 'co_presenter', 'organizer'] as const)
    .map((role) => ({ role, items: credits.filter((c) => c.role === role) }))
    .filter((g) => g.items.length > 0)

  return (
    <main className="mx-auto max-w-6xl px-5 py-12">
      <header className="flex items-center gap-4">
        <Avatar name={person.displayName} size="lg" accent />
        <div>
          <p className="eyebrow">Intervenant·e</p>
          <h1 className="mt-1 font-display text-3xl font-extrabold tracking-tight text-fg">
            {person.displayName}
          </h1>
        </div>
      </header>

      {groups.length === 0 ? (
        <p className="mt-10 text-muted">Aucun épisode publié pour cette personne.</p>
      ) : (
        groups.map((g) => (
          <section key={g.role} className="mt-10">
            <h2 className="mb-4 font-display text-lg font-bold tracking-tight text-fg">
              {ROLE_GROUP[g.role]}
              <span className="ml-2 text-sm font-normal text-faint">{g.items.length}</span>
            </h2>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {g.items.map((ep) => <EpisodeCard key={ep.id} ep={ep} />)}
            </div>
          </section>
        ))
      )}
    </main>
  )
}
