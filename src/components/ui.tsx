import Link from 'next/link'
import { formatDateShort, initials } from '@/lib/format'
import { ArrowUpRight } from '@phosphor-icons/react/dist/ssr'

export function Avatar({ name, size = 'md', accent = false }: { name: string; size?: 'sm' | 'md' | 'lg'; accent?: boolean }) {
  const dim = size === 'lg' ? 'size-12 text-base' : size === 'sm' ? 'size-7 text-[10px]' : 'size-9 text-xs'
  return (
    <span
      aria-hidden="true"
      className={`grid ${dim} shrink-0 select-none place-items-center rounded border-2 font-mono font-bold tracking-tight
        ${accent ? 'border-accent bg-accent text-accent-fg' : 'border-border-strong bg-surface-2 text-fg'}`}
    >
      {initials(name)}
    </span>
  )
}

export function TopicChip({ name, slug }: { name: string; slug: string }) {
  return (
    <Link
      href={`/topics/${slug}`}
      className="inline-flex items-center gap-1 rounded border-2 border-border-strong bg-surface px-2.5 py-1 font-mono text-[11px] font-bold text-fg shadow-[2px_2px_0px_0px_var(--color-border-strong)] transition-all hover:-rotate-1 hover:border-accent hover:bg-accent-soft hover:text-accent-text hover:shadow-[3px_3px_0px_0px_var(--color-accent)]"
    >
      <span>#</span>
      <span>{name}</span>
    </Link>
  )
}

export function Badge({ children, tone = 'neutral' }: { children: React.ReactNode; tone?: 'neutral' | 'accent' | 'ok' }) {
  const cls =
    tone === 'accent'
      ? 'border-accent bg-accent text-accent-fg font-mono font-bold'
      : tone === 'ok'
      ? 'border-ok bg-ok-soft text-ok font-mono font-bold'
      : 'border-border-strong bg-surface-2 text-muted font-mono font-medium'
  return (
    <span className={`inline-flex items-center gap-1 rounded border px-2 py-0.5 text-[10px] uppercase ${cls}`}>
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
      className="group relative flex flex-col justify-between rounded-xl border-2 border-border-strong bg-surface p-5 shadow-[3px_3px_0px_0px_var(--color-border-strong)] transition-all hover:-translate-y-1 hover:-rotate-1 hover:border-accent hover:shadow-[4px_4px_0px_0px_var(--color-accent)] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
    >
      <div>
        {/* Header Metadata Ribbon */}
        <div className="flex items-center justify-between gap-2 font-mono text-xs">
          <span className="truncate text-[11px] font-extrabold uppercase text-accent">
            {ep.clubName ?? 'CLUB SFEIR'}
          </span>
          <div className="flex items-center gap-1.5 shrink-0">
            {ep.episodeNumber != null && (
              <span className="rounded border border-border-strong bg-surface-2 px-1.5 py-0.2 text-[10px] font-extrabold uppercase text-fg">
                ÉP. {ep.episodeNumber}
              </span>
            )}
            {ep.upcoming && <Badge tone="accent">À VENIR</Badge>}
          </div>
        </div>

        {/* Title */}
        <h3 className="mt-3 font-display text-lg font-bold leading-snug tracking-tight text-fg transition-colors group-hover:text-accent">
          {ep.title}
        </h3>
        
        {/* Date */}
        <p className="mt-2 font-mono text-[11px] text-faint">
          DATE // {formatDateShort(ep.date)}
        </p>
      </div>

      <div>
        {/* Presenters */}
        {ep.presenters.length > 0 && (
          <div className="mt-4 flex items-center gap-2 border-t border-border-strong/60 pt-3">
            <div className="flex -space-x-1.5">
              {ep.presenters.slice(0, 3).map((p) => (
                <Avatar key={p} name={p} size="sm" accent />
              ))}
            </div>
            <span className="truncate font-mono text-xs font-semibold text-muted">
              {ep.presenters.join(', ')}
            </span>
          </div>
        )}

        {/* Topics & Arrow Action */}
        <div className="mt-4 flex items-center justify-between border-t border-border-strong/60 pt-3">
          <div className="flex flex-wrap gap-1">
            {ep.topics.slice(0, 3).map((t) => (
              <span
                key={t}
                className="rounded border border-border-strong bg-surface-2 px-1.5 py-0.5 font-mono text-[10px] font-bold text-muted"
              >
                #{t}
              </span>
            ))}
          </div>

          <div className="flex items-center justify-center rounded border-2 border-border-strong bg-surface-2 p-1 text-fg transition-all group-hover:border-accent group-hover:bg-accent group-hover:text-accent-fg group-hover:shadow-[2px_2px_0px_0px_var(--color-accent)]">
            <ArrowUpRight className="h-3.5 w-3.5" />
          </div>
        </div>
      </div>
    </Link>
  )
}
