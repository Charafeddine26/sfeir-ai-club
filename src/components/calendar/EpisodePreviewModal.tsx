'use client'

import Link from 'next/link'
import {
  X,
  Calendar,
  MapPin,
  FileText,
  Sparkle,
  ArrowRight,
  User,
  Tag,
} from '@phosphor-icons/react'
import { formatDateShort } from '@/lib/format'
import { Badge, Avatar } from '@/components/ui'
import type { CalendarItemData } from '@/lib/queries'

export function EpisodePreviewModal({
  ep,
  onClose,
}: {
  ep: CalendarItemData | null
  onClose: () => void
}) {
  if (!ep) return null

  const isUpcoming = ep.upcoming

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        className="surface-card relative w-full max-w-lg overflow-hidden p-6 shadow-2xl ring-1 ring-border-strong sm:p-7"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute right-4 top-4 rounded-full p-1.5 text-muted transition-colors hover:bg-surface-2 hover:text-fg"
          aria-label="Fermer"
        >
          <X weight="bold" className="size-5" />
        </button>

        {/* Top Badges */}
        <div className="flex flex-wrap items-center gap-2 pr-8 text-xs">
          <span className="font-semibold text-muted">{ep.clubName ?? 'Club SFEIR'}</span>
          {ep.episodeNumber != null && (
            <span className="font-mono text-[11px] bg-surface-2 px-2 py-0.5 rounded border border-border/70 text-muted">
              Épisode #{ep.episodeNumber}
            </span>
          )}
          {isUpcoming ? (
            <Badge tone="accent">
              <Sparkle weight="fill" className="size-3 text-accent" />
              Session à venir
            </Badge>
          ) : (
            <Badge tone="neutral">Épisode archivé</Badge>
          )}
        </div>

        {/* Title */}
        <h3 className="mt-3 font-display text-xl font-bold leading-snug tracking-tight text-fg">
          {ep.title}
        </h3>

        {/* Date & Location Info */}
        <div className="mt-4 flex flex-wrap gap-4 border-y border-border/60 py-3 text-xs text-muted font-mono">
          <div className="flex items-center gap-1.5">
            <Calendar weight="bold" className="size-4 text-accent" />
            <span>{formatDateShort(ep.date)}</span>
          </div>
          {ep.location && (
            <div className="flex items-center gap-1.5">
              <MapPin weight="bold" className="size-4 text-accent" />
              <span>{ep.location}</span>
            </div>
          )}
        </div>

        {/* Synopsis / Summary */}
        {ep.synopsis && (
          <div className="mt-4">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-faint">Aperçu</h4>
            <p className="mt-1 text-xs text-muted leading-relaxed">{ep.synopsis}</p>
          </div>
        )}

        {/* Presenters */}
        {ep.presenters.length > 0 && (
          <div className="mt-4">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-faint">
              Intervenant{ep.presenters.length > 1 ? 's' : ''}
            </h4>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              {ep.presenters.map((p) => (
                <div
                  key={p}
                  className="flex items-center gap-2 rounded-full border border-border bg-surface-2 px-3 py-1 text-xs font-medium text-fg"
                >
                  <Avatar name={p} size="sm" accent={isUpcoming} />
                  <span>{p}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Topics */}
        {ep.topics.length > 0 && (
          <div className="mt-4">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-faint">Sujets</h4>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {ep.topics.map((t) => (
                <span
                  key={t}
                  className="inline-flex items-center gap-1 rounded-full border border-border/70 bg-surface-2 px-2.5 py-0.5 text-[11px] font-medium text-muted"
                >
                  <Tag weight="bold" className="size-3 text-faint" />
                  {t}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Actions Footer */}
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-border/70 pt-4">
          <Link
            href={`/episodes/${ep.id}`}
            onClick={onClose}
            className="btn-accent h-9 px-4 text-xs flex items-center gap-1.5"
          >
            <span>Voir la fiche complète</span>
            <ArrowRight weight="bold" className="size-3.5" />
          </Link>

          {!ep.rawTranscript && (
            <Link
              href={`/ingest?episode=${ep.id}&kind=transcript`}
              onClick={onClose}
              className="btn-ghost h-9 px-3 text-xs flex items-center gap-1.5 text-accent"
            >
              <FileText weight="bold" className="size-4" />
              <span>Ajouter la transcription</span>
            </Link>
          )}
        </div>
      </div>
    </div>
  )
}
