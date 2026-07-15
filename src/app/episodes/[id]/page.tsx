import Link from 'next/link'
import { notFound } from 'next/navigation'
import {
  CalendarBlank, MapPin, Monitor, PencilSimpleLine, ArrowRight,
  Presentation, GithubLogo, VideoCamera, LinkSimple, Microphone,
} from '@phosphor-icons/react/dist/ssr'
import { db } from '@/db'
import { episodes, clubs, credits, people, topics, episodeTopics, artifacts } from '@/db/schema'
import { eq } from 'drizzle-orm'
import { formatEpisodeDate, isUpcoming } from '@/lib/format'
import { Avatar, Badge, TopicChip } from '@/components/ui'

const ARTIFACT_ICON = { slides: Presentation, repo: GithubLogo, recording: VideoCamera, other: LinkSimple }

export default async function EpisodePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const [ep] = await db.select().from(episodes).where(eq(episodes.id, id))
  if (!ep) notFound()

  const [club] = ep.clubId ? await db.select().from(clubs).where(eq(clubs.id, ep.clubId)) : [null]
  const creditRows = await db
    .select({ id: people.id, name: people.displayName, role: credits.role })
    .from(credits)
    .innerJoin(people, eq(people.id, credits.personId))
    .where(eq(credits.episodeId, id))
  const topicRows = await db
    .select({ name: topics.name, slug: topics.slug })
    .from(episodeTopics)
    .innerJoin(topics, eq(topics.id, episodeTopics.topicId))
    .where(eq(episodeTopics.episodeId, id))
  const artifactRows = await db.select().from(artifacts).where(eq(artifacts.episodeId, id))

  const presenters = creditRows.filter((c) => c.role !== 'organizer')
  const organizers = creditRows.filter((c) => c.role === 'organizer')
  const upcoming = isUpcoming(ep.date)

  return (
    <main className="mx-auto max-w-3xl px-5 py-10">
      {ep.status === 'draft' && (
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-accent-soft-border bg-accent-soft p-4">
          <p className="flex items-center gap-2 text-sm font-medium text-accent-text">
            <PencilSimpleLine weight="bold" className="size-4" />
            Brouillon — pas encore publié.
          </p>
          <Link href={`/review/${ep.id}`} className="btn-accent h-9 px-3.5 text-sm">
            Réviser <ArrowRight weight="bold" className="size-4" />
          </Link>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-wrap items-center gap-2 text-sm">
        {club && (
          <Link href={`/clubs/${club.slug}`} className="font-medium text-accent-text hover:underline">
            {club.name}
          </Link>
        )}
        {ep.episodeNumber != null && (
          <span className="font-mono text-faint">· Épisode {ep.episodeNumber}</span>
        )}
        <Badge tone={upcoming ? 'accent' : 'neutral'}>{upcoming ? 'À venir' : 'Passé'}</Badge>
      </div>

      <h1 className="mt-3 font-display text-4xl font-extrabold leading-[1.08] tracking-tight text-fg">
        {ep.title}
      </h1>

      <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-sm text-muted">
        <span className="inline-flex items-center gap-1.5">
          <CalendarBlank weight="bold" className="size-4 text-faint" />
          {formatEpisodeDate(ep.date)}
        </span>
        {ep.format && (
          <span className="inline-flex items-center gap-1.5">
            <span className="rounded bg-surface-2 px-1.5 py-0.5 font-mono text-xs">{ep.format}</span>
          </span>
        )}
        {ep.locationOnsite && (
          <span className="inline-flex items-center gap-1.5">
            <MapPin weight="bold" className="size-4 text-faint" />
            {ep.locationOnsite}
          </span>
        )}
        {ep.locationRemote && (
          <span className="inline-flex items-center gap-1.5">
            <Monitor weight="bold" className="size-4 text-faint" />
            {ep.locationRemote}
          </span>
        )}
      </div>

      {(ep.status === 'draft' || upcoming) && (
        <div className="mt-5">
          <Link href={`/ingest?episode=${ep.id}`} className="btn-ghost h-10 px-3.5 text-sm">
            <Microphone weight="bold" className="size-4 text-muted" />
            Ajouter la transcription
          </Link>
        </div>
      )}

      {/* Cast */}
      {(presenters.length > 0 || organizers.length > 0) && (
        <div className="mt-7 flex flex-wrap gap-x-10 gap-y-5 border-t border-border pt-6">
          {presenters.length > 0 && (
            <div>
              <p className="eyebrow mb-2.5">Présenté par</p>
              <ul className="space-y-2">
                {presenters.map((p) => (
                  <li key={p.id}>
                    <Link href={`/people/${p.id}`} className="group flex items-center gap-2.5">
                      <Avatar name={p.name} accent />
                      <span className="font-medium text-fg group-hover:text-accent-text">{p.name}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {organizers.length > 0 && (
            <div>
              <p className="eyebrow mb-2.5">Organisé par</p>
              <ul className="space-y-2">
                {organizers.map((p) => (
                  <li key={p.id}>
                    <Link href={`/people/${p.id}`} className="group flex items-center gap-2.5">
                      <Avatar name={p.name} />
                      <span className="font-medium text-fg group-hover:text-accent-text">{p.name}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      {/* Synopsis */}
      {ep.synopsisFr && (
        <section className="mt-8">
          <p className="eyebrow">Synopsis</p>
          <p className="mt-2 text-lg leading-relaxed text-fg/90">{ep.synopsisFr}</p>
        </section>
      )}
      {ep.synopsisEn && (
        <section className="mt-5 border-l-2 border-border pl-4">
          <p className="eyebrow">In English</p>
          <p className="mt-2 leading-relaxed text-muted">{ep.synopsisEn}</p>
        </section>
      )}

      {/* Takeaways */}
      {ep.keyTakeaways.length > 0 && (
        <section className="mt-8">
          <p className="eyebrow">Points clés</p>
          <ul className="mt-3 space-y-2.5">
            {ep.keyTakeaways.map((t, i) => (
              <li key={i} className="flex gap-3 text-fg/90">
                <span className="mt-2.5 size-1.5 shrink-0 rounded-full bg-accent" />
                <span className="leading-relaxed">{t}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Topics */}
      {topicRows.length > 0 && (
        <section className="mt-8">
          <p className="eyebrow mb-2.5">Sujets</p>
          <div className="flex flex-wrap gap-2">
            {topicRows.map((t) => (
              <TopicChip key={t.slug} name={t.name} slug={t.slug} />
            ))}
          </div>
        </section>
      )}

      {/* Artifacts */}
      {artifactRows.length > 0 && (
        <section className="mt-8">
          <p className="eyebrow mb-2.5">Ressources</p>
          <div className="flex flex-wrap gap-2.5">
            {artifactRows.map((a) => {
              const Icon = ARTIFACT_ICON[a.kind]
              return (
                <a
                  key={a.id}
                  href={a.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-ghost h-10 px-3.5 text-sm"
                >
                  <Icon weight="bold" className="size-4 text-muted" />
                  {a.label ?? a.url}
                </a>
              )
            })}
          </div>
        </section>
      )}

      {/* Audience */}
      {ep.audienceLists.length > 0 && (
        <p className="mt-8 text-xs text-faint">
          Annoncé à {ep.audienceLists.map((a) => <span key={a} className="font-mono">{a} </span>)}
        </p>
      )}
    </main>
  )
}
