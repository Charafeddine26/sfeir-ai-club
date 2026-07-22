import Link from 'next/link'
import { notFound } from 'next/navigation'
import {
  CalendarBlank, MapPin, Monitor, PencilSimpleLine, ArrowRight,
  Presentation, GithubLogo, VideoCamera, LinkSimple, Microphone, Sparkle, ArrowLeft, ArrowUpRight
} from '@phosphor-icons/react/dist/ssr'
import { db } from '@/db'
import { episodes, clubs, credits, people, topics, episodeTopics, artifacts } from '@/db/schema'
import { eq } from 'drizzle-orm'
import { formatEpisodeDate, isUpcoming } from '@/lib/format'
import { Avatar, Badge, TopicChip } from '@/components/ui'
import { TranscriptPlayer } from '@/components/TranscriptPlayer'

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
    <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6 md:py-12 font-sans">
      {/* Top Back Navigation Breadcrumb */}
      <div className="mb-6 flex items-center justify-between font-mono text-xs">
        <Link
          href="/"
          className="group inline-flex items-center gap-1.5 font-bold text-muted transition-colors hover:text-accent"
        >
          <ArrowLeft weight="bold" className="size-4 transition-transform group-hover:-translate-x-1" />
          <span>RETOUR À L'INDEX</span>
        </Link>

        {club && (
          <Link
            href={`/clubs/${club.slug}`}
            className="inline-flex items-center gap-1 rounded border border-border-strong bg-surface-2 px-2.5 py-1 font-bold text-fg hover:border-accent hover:text-accent"
          >
            <span>{club.name}</span>
          </Link>
        )}
      </div>

      {/* Draft Review Warning Banner */}
      {ep.status === 'draft' && (
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border-2 border-accent bg-accent-soft p-4 font-mono">
          <p className="flex items-center gap-2 text-xs font-bold text-accent-text">
            <PencilSimpleLine weight="bold" className="size-4" />
            BROUILLON EN COURS — PAS ENCORE PUBLIÉ
          </p>
          <Link href={`/review/${ep.id}`} className="btn-accent h-8 px-3 text-xs font-bold uppercase">
            Réviser <ArrowRight weight="bold" className="size-3.5" />
          </Link>
        </div>
      )}

      {/* ------------------------------------------------------------------ */}
      {/* CASSETTE STUDIO REPLAY MASTHEAD                                    */}
      {/* ------------------------------------------------------------------ */}
      <div className="relative overflow-hidden rounded-2xl border-2 border-border-strong bg-surface p-6 shadow-[5px_5px_0px_0px_var(--color-border-strong)] md:p-8">
        {/* Background Dot Matrix Pattern & Ambient Radial Glow */}
        <div className="pointer-events-none absolute -right-24 -top-24 size-96 rounded-full bg-accent/10 blur-3xl" />
        <div className="pointer-events-none absolute inset-0 bg-dot-matrix opacity-30" />

        {/* Blueprint Corner Ticks */}
        <span className="absolute top-2 left-3 select-none font-mono text-xs font-black text-border-strong">+</span>
        <span className="absolute top-2 right-3 select-none font-mono text-xs font-black text-border-strong">+</span>
        <span className="absolute bottom-2 left-3 select-none font-mono text-xs font-black text-border-strong">+</span>
        <span className="absolute bottom-2 right-3 select-none font-mono text-xs font-black text-border-strong">+</span>

        <div className="relative z-10">
          {/* Header Metadata Stamps */}
          <div className="flex flex-wrap items-center justify-between gap-3 font-mono text-xs">
            <div className="flex flex-wrap items-center gap-2">
              {club && (
                <span className="rounded border-2 border-fg bg-fg px-2 py-0.5 font-bold uppercase text-bg text-[11px]">
                  {club.name}
                </span>
              )}
              {ep.episodeNumber != null && (
                <span className="rounded border-2 border-accent bg-accent px-2 py-0.5 font-bold uppercase text-accent-fg text-[11px]">
                  ÉPISODE {ep.episodeNumber}
                </span>
              )}
            </div>
            <Badge tone={upcoming ? 'accent' : 'neutral'}>
              {upcoming ? 'À VENIR' : 'SESSION ENREGISTRÉE'}
            </Badge>
          </div>

          {/* Episode Title */}
          <h1 className="mt-4 font-display text-3xl font-black leading-tight tracking-tight text-fg sm:text-4xl md:text-5xl">
            {ep.title}
          </h1>

          {/* Date, Location & Format Metadata Ribbon */}
          <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-2 font-mono text-xs text-muted border-t-2 border-border-strong/60 pt-4">
            <span className="inline-flex items-center gap-1.5 font-bold text-fg">
              <CalendarBlank weight="bold" className="size-4 text-accent" />
              {formatEpisodeDate(ep.date)}
            </span>
            {ep.format && (
              <span className="inline-flex items-center gap-1.5">
                <span className="rounded border border-border-strong bg-surface-2 px-2 py-0.5 font-bold uppercase text-fg">
                  {ep.format}
                </span>
              </span>
            )}
            {ep.locationOnsite && (
              <span className="inline-flex items-center gap-1.5">
                <MapPin weight="bold" className="size-4 text-accent" />
                <span>{ep.locationOnsite}</span>
              </span>
            )}
            {ep.locationRemote && (
              <span className="inline-flex items-center gap-1.5">
                <Monitor weight="bold" className="size-4 text-accent" />
                <span>{ep.locationRemote}</span>
              </span>
            )}
          </div>
        </div>
      </div>

      {/* ------------------------------------------------------------------ */}
      {/* SECTION: SPEAKER CREDIT BADGE GRID (CAST)                         */}
      {/* ------------------------------------------------------------------ */}
      {(presenters.length > 0 || organizers.length > 0) && (
        <section className="mt-10">
          <div className="mb-4 flex items-center gap-2 font-mono text-xs font-bold text-fg">
            <span className="rounded bg-accent px-2 py-0.5 text-accent-fg">CAST //</span>
            <span className="uppercase">INTERVENANTS & ORGANISATEURS</span>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-3">
            {presenters.map((p) => (
              <Link
                key={p.id}
                href={`/people/${p.id}`}
                className="group flex items-center justify-between rounded-xl border-2 border-border-strong bg-surface p-3.5 shadow-[2px_2px_0px_0px_var(--color-border-strong)] transition-all hover:-translate-y-0.5 hover:border-accent hover:shadow-[3px_3px_0px_0px_var(--color-accent)]"
              >
                <div className="flex items-center gap-3">
                  <Avatar name={p.name} accent />
                  <div>
                    <span className="block font-display text-sm font-bold text-fg group-hover:text-accent">
                      {p.name}
                    </span>
                    <span className="font-mono text-[10px] font-bold uppercase text-muted">
                      PRÉSENTATEUR
                    </span>
                  </div>
                </div>
                <ArrowUpRight className="h-4 w-4 text-faint transition-transform group-hover:text-accent group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </Link>
            ))}

            {organizers.map((p) => (
              <Link
                key={p.id}
                href={`/people/${p.id}`}
                className="group flex items-center justify-between rounded-xl border-2 border-border-strong bg-surface-2 p-3.5 shadow-[2px_2px_0px_0px_var(--color-border-strong)] transition-all hover:-translate-y-0.5 hover:border-accent hover:shadow-[3px_3px_0px_0px_var(--color-accent)]"
              >
                <div className="flex items-center gap-3">
                  <Avatar name={p.name} />
                  <div>
                    <span className="block font-display text-sm font-bold text-fg group-hover:text-accent">
                      {p.name}
                    </span>
                    <span className="font-mono text-[10px] font-bold uppercase text-muted">
                      ORGANISATEUR
                    </span>
                  </div>
                </div>
                <ArrowUpRight className="h-4 w-4 text-faint transition-transform group-hover:text-accent group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* ------------------------------------------------------------------ */}
      {/* SECTION: SYNOPSIS                                                  */}
      {/* ------------------------------------------------------------------ */}
      {ep.synopsisFr && (
        <section className="mt-10 rounded-xl border-2 border-border-strong bg-surface p-6 shadow-[3px_3px_0px_0px_var(--color-border-strong)]">
          <div className="mb-3 flex items-center gap-2 font-mono text-xs font-bold text-fg">
            <span className="rounded bg-accent px-2 py-0.5 text-accent-fg">01 //</span>
            <span>SYNOPSIS DE LA SESSION</span>
          </div>
          <p className="font-sans text-base leading-relaxed text-fg/90">
            {ep.synopsisFr}
          </p>

          {ep.synopsisEn && (
            <div className="mt-5 border-t-2 border-border-strong/60 pt-4 font-sans text-sm text-muted">
              <span className="mb-1 block font-mono text-[10px] font-bold uppercase text-accent">
                IN ENGLISH //
              </span>
              <p className="leading-relaxed">{ep.synopsisEn}</p>
            </div>
          )}
        </section>
      )}

      {/* ------------------------------------------------------------------ */}
      {/* SECTION: AI STAMPED KEY TAKEAWAYS (POINTS CLÉS)                   */}
      {/* ------------------------------------------------------------------ */}
      {ep.keyTakeaways.length > 0 && (
        <section className="mt-10">
          <div className="mb-4 flex items-center gap-2 font-mono text-xs font-bold text-fg">
            <span className="rounded bg-accent px-2 py-0.5 text-accent-fg">02 //</span>
            <span>POINTS CLÉS & ENSEIGNEMENTS</span>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            {ep.keyTakeaways.map((takeaway, i) => (
              <div
                key={i}
                className="relative rounded-xl border-2 border-border-strong bg-surface p-4 shadow-[3px_3px_0px_0px_var(--color-border-strong)] transition-all hover:border-accent"
              >
                <div className="flex items-center gap-2 font-mono text-[10px] font-bold text-accent">
                  <Sparkle weight="bold" className="h-3.5 w-3.5" />
                  <span>POINT CLÉ #{String(i + 1).padStart(2, "0")}</span>
                </div>
                <p className="mt-2 font-sans text-xs leading-relaxed text-fg font-medium">
                  {takeaway}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* ------------------------------------------------------------------ */}
      {/* SECTION: INTERACTIVE TRANSCRIPT TIMELINE PLAYER                    */}
      {/* ------------------------------------------------------------------ */}
      <section className="mt-10">
        <div className="mb-4 flex items-center gap-2 font-mono text-xs font-bold text-fg">
          <span className="rounded bg-accent px-2 py-0.5 text-accent-fg">03 //</span>
          <span>TRANSCRIPTION INDEXÉE & NAVIGATION</span>
        </div>

        <TranscriptPlayer rawTranscript={ep.rawTranscript} />
      </section>

      {/* ------------------------------------------------------------------ */}
      {/* SECTION: TOPICS & ARCHIVAL RESOURCES                               */}
      {/* ------------------------------------------------------------------ */}
      <div className="mt-10 grid gap-6 md:grid-cols-2">
        {/* Topics Matrix */}
        {topicRows.length > 0 && (
          <section className="rounded-xl border-2 border-border-strong bg-surface p-5 shadow-[3px_3px_0px_0px_var(--color-border-strong)]">
            <div className="mb-3 font-mono text-xs font-bold text-fg">
              SUJETS ASSOCIÉS //
            </div>
            <div className="flex flex-wrap gap-2">
              {topicRows.map((t) => (
                <TopicChip key={t.slug} name={t.name} slug={t.slug} />
              ))}
            </div>
          </section>
        )}

        {/* Resources & Artifacts */}
        {artifactRows.length > 0 && (
          <section className="rounded-xl border-2 border-border-strong bg-surface p-5 shadow-[3px_3px_0px_0px_var(--color-border-strong)]">
            <div className="mb-3 font-mono text-xs font-bold text-fg">
              RESSOURCES & LIENS //
            </div>
            <div className="flex flex-wrap gap-2.5 font-mono text-xs">
              {artifactRows.map((a) => {
                const Icon = ARTIFACT_ICON[a.kind]
                return (
                  <a
                    key={a.id}
                    href={a.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-1.5 rounded border-2 border-border-strong bg-surface-2 px-3 py-1.5 font-bold text-fg shadow-[2px_2px_0px_0px_var(--color-border-strong)] transition-all hover:border-accent hover:bg-accent hover:text-accent-fg"
                  >
                    <Icon weight="bold" className="size-4" />
                    <span>{a.label ?? a.url}</span>
                    <ArrowUpRight className="size-3" />
                  </a>
                )
              })}
            </div>
          </section>
        )}
      </div>
    </main>
  )
}
