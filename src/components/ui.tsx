import Link from 'next/link'
import { formatDateShort, initials } from '@/lib/format'

export function Avatar({ name, size = 'md', accent = false }: { name: string; size?: 'sm' | 'md' | 'lg'; accent?: boolean }) {
  const dim = size === 'lg' ? 'size-12 text-base' : size === 'sm' ? 'size-7 text-[11px]' : 'size-9 text-xs'
  return (
    <span
      aria-hidden="true"
      className={`grid ${dim} shrink-0 select-none place-items-center rounded-full font-semibold tracking-tight
        ${accent ? 'bg-accent-soft text-accent-text ring-1 ring-accent-soft-border' : 'bg-surface-2 text-muted ring-1 ring-border'}`}
    >
      {initials(name)}
    </span>
  )
}

export function TopicChip({ name, slug }: { name: string; slug: string }) {
  return (
    <Link href={`/topics/${slug}`} className="chip transition-colors hover:bg-accent-soft-border/60">
      {name}
    </Link>
  )
}

export function Badge({ children, tone = 'neutral' }: { children: React.ReactNode; tone?: 'neutral' | 'accent' | 'ok' }) {
  const cls =
    tone === 'accent'
      ? 'border-accent-soft-border bg-accent-soft text-accent-text font-semibold'
      : tone === 'ok'
      ? 'border-transparent bg-ok-soft text-ok font-medium'
      : 'border-border bg-surface-2 text-muted font-medium'
  return (
    <span className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs ${cls}`}>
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
      className="group surface-card flex flex-col justify-between p-5 transition-all hover:-translate-y-1 hover:border-border-strong hover:shadow-md active:scale-[0.99]"
    >
      <div>
        <div className="flex items-center justify-between gap-2 text-xs text-faint">
          <span className="font-mono text-xs font-semibold text-accent-text truncate">{ep.clubName ?? 'Club SFEIR'}</span>
          <div className="flex items-center gap-1.5 shrink-0">
            {ep.episodeNumber != null && (
              <span className="font-mono text-[11px] bg-surface-2 px-2 py-0.5 rounded border border-border/70 text-muted font-medium">
                Ép. {ep.episodeNumber}
              </span>
            )}
            {ep.upcoming && <Badge tone="accent">À venir</Badge>}
          </div>
        </div>
        <h3 className="mt-3 font-display text-lg font-bold leading-snug tracking-tight text-fg group-hover:text-accent-text transition-colors">
          {ep.title}
        </h3>
        <p className="mt-1.5 text-xs text-muted font-mono">{formatDateShort(ep.date)}</p>
      </div>

      <div>
        {ep.presenters.length > 0 && (
          <div className="mt-4 flex items-center gap-2 border-t border-border/60 pt-3">
            <div className="flex -space-x-1.5">
              {ep.presenters.slice(0, 3).map((p) => (
                <Avatar key={p} name={p} size="sm" accent />
              ))}
            </div>
            <span className="truncate text-xs font-medium text-muted">{ep.presenters.join(', ')}</span>
          </div>
        )}
        {ep.topics.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {ep.topics.slice(0, 4).map((t) => (
              <span key={t} className="rounded-md border border-border/60 bg-surface-2 px-2 py-0.5 text-[11px] font-medium text-muted group-hover:border-accent-soft-border transition-colors">
                {t}
              </span>
            ))}
          </div>
        )}
      </div>
    </Link>
  )
}

