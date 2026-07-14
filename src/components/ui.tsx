import Link from 'next/link'
import { formatDateShort, initials } from '@/lib/format'

export function Avatar({ name, size = 'md', accent = false }: { name: string; size?: 'sm' | 'md' | 'lg'; accent?: boolean }) {
  const dim = size === 'lg' ? 'size-12 text-base' : size === 'sm' ? 'size-7 text-[11px]' : 'size-9 text-xs'
  return (
    <span
      aria-hidden
      className={`grid ${dim} shrink-0 place-items-center rounded-full font-medium tracking-tight
        ${accent ? 'bg-accent-soft text-accent-text ring-1 ring-accent-soft-border' : 'bg-surface-2 text-muted ring-1 ring-border'}`}
    >
      {initials(name)}
    </span>
  )
}

export function TopicChip({ name, slug }: { name: string; slug: string }) {
  return (
    <Link href={`/topics/${slug}`} className="chip transition-colors hover:bg-accent-soft-border/50">
      {name}
    </Link>
  )
}

export function Badge({ children, tone = 'neutral' }: { children: React.ReactNode; tone?: 'neutral' | 'accent' | 'ok' }) {
  const cls =
    tone === 'accent'
      ? 'border-accent-soft-border bg-accent-soft text-accent-text'
      : tone === 'ok'
      ? 'border-transparent bg-ok-soft text-ok'
      : 'border-border bg-surface-2 text-muted'
  return (
    <span className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium ${cls}`}>
      {children}
    </span>
  )
}

export type EpisodeCardData = {
  id: string
  episodeNumber: number | null
  title: string
  date: Date | null
  clubName: string | null
  presenters: string[]
  topics: string[]
  upcoming?: boolean
}

export function EpisodeCard({ ep }: { ep: EpisodeCardData }) {
  return (
    <Link
      href={`/episodes/${ep.id}`}
      className="group surface-card block p-5 transition-all hover:-translate-y-0.5 hover:border-border-strong hover:shadow-md"
    >
      <div className="flex items-center gap-2 text-xs text-faint">
        {ep.clubName && <span className="truncate">{ep.clubName}</span>}
        {ep.episodeNumber != null && (
          <>
            <span aria-hidden>·</span>
            <span className="shrink-0 font-mono">Ép. {ep.episodeNumber}</span>
          </>
        )}
        {ep.upcoming && <Badge tone="accent">À venir</Badge>}
      </div>
      <h3 className="mt-2 font-display text-lg font-semibold leading-snug tracking-tight text-fg group-hover:text-accent-text">
        {ep.title}
      </h3>
      <p className="mt-1 text-sm text-muted">{formatDateShort(ep.date)}</p>
      {ep.presenters.length > 0 && (
        <div className="mt-3 flex items-center gap-2">
          <div className="flex -space-x-1.5">
            {ep.presenters.slice(0, 3).map((p) => (
              <Avatar key={p} name={p} size="sm" accent />
            ))}
          </div>
          <span className="truncate text-sm text-muted">{ep.presenters.join(', ')}</span>
        </div>
      )}
      {ep.topics.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {ep.topics.slice(0, 4).map((t) => (
            <span key={t} className="rounded-full bg-surface-2 px-2 py-0.5 text-xs text-muted">
              {t}
            </span>
          ))}
        </div>
      )}
    </Link>
  )
}
