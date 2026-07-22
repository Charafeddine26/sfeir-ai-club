import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ArrowLeft, User, Microphone } from '@phosphor-icons/react/dist/ssr'
import { getPersonById } from '@/lib/queries'
import { Avatar, EpisodeCard } from '@/components/ui'

const ROLE_GROUP: Record<string, string> = {
  presenter: 'Présentations & Conférences',
  co_presenter: 'Co-présentations',
  organizer: 'Organisation de sessions',
}

export default async function PersonPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const data = await getPersonById(id)
  if (!data) notFound()
  const { person, credits } = data

  const groups = (['presenter', 'co_presenter', 'organizer'] as const)
    .map((role) => ({ role, items: credits.filter((c) => c.role === role) }))
    .filter((g) => g.items.length > 0)

  const totalContributions = credits.length

  return (
    <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 md:py-12 font-sans">
      {/* Back Navigation Breadcrumb */}
      <div className="mb-6 flex items-center justify-between font-mono text-xs">
        <Link
          href="/"
          className="group inline-flex items-center gap-1.5 font-bold text-muted transition-colors hover:text-accent"
        >
          <ArrowLeft weight="bold" className="size-4 transition-transform group-hover:-translate-x-1" />
          <span>RETOUR À L'INDEX</span>
        </Link>

        <span className="rounded border border-border-strong bg-surface-2 px-2.5 py-1 font-bold text-fg">
          PROFIL INTERVENANT // SFEIR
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
          <div className="flex items-center gap-4">
            <Avatar name={person.displayName} size="lg" accent />
            <div>
              <div className="inline-flex items-center gap-2 rounded border border-border-strong bg-surface-2 px-2.5 py-0.5 font-mono text-[10px] font-bold text-fg">
                <User weight="bold" className="size-3 text-accent" />
                <span>INTERVENANT SFEIR</span>
              </div>
              <h1 className="mt-2 font-display text-3xl font-black tracking-tight text-fg sm:text-4xl">
                {person.displayName}
              </h1>
            </div>
          </div>

          <div className="shrink-0 font-mono text-xs">
            <div className="flex items-center gap-2.5 rounded-xl border-2 border-border-strong bg-surface-2 px-4 py-3 shadow-[3px_3px_0px_0px_var(--color-border-strong)]">
              <Microphone weight="bold" className="size-4 text-accent" />
              <div>
                <span className="block font-black text-fg text-sm">{totalContributions} SESSIONS</span>
                <span className="text-[10px] text-muted">CONTRIBUTIONS ARCHIVÉES</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Role-Grouped Episode Grids */}
      {groups.length === 0 ? (
        <div className="rounded-xl border-2 border-dashed border-border-strong bg-surface-2 p-8 text-center font-mono text-xs text-muted">
          Aucun épisode publié pour cette personne pour l'instant.
        </div>
      ) : (
        groups.map((g, idx) => (
          <section key={g.role} className="mb-12">
            <div className="mb-6 flex items-center justify-between border-b-2 border-border-strong pb-3 font-mono">
              <div className="flex items-center gap-2">
                <span className="rounded bg-accent px-2 py-0.5 text-xs font-bold text-accent-fg">
                  {String(idx + 1).padStart(2, "0")} //
                </span>
                <h2 className="font-display text-2xl font-black tracking-tight text-fg uppercase">
                  {ROLE_GROUP[g.role]}
                </h2>
              </div>
              <span className="text-xs font-bold text-muted">{g.items.length} SESSIONS</span>
            </div>

            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {g.items.map((ep) => <EpisodeCard key={ep.id} ep={ep} />)}
            </div>
          </section>
        ))
      )}
    </main>
  )
}
