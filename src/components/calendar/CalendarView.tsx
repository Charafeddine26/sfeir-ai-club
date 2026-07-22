'use client'

import { useState } from 'react'
import Link from 'next/link'
import {
  CalendarBlank,
  CalendarCheck,
  ListBullets,
  Sparkle,
  DownloadSimple,
  ArrowRight,
  Plus,
  FileText,
  MapPin,
  MagnifyingGlass,
  ArrowUpRight,
} from '@phosphor-icons/react'
import { formatDateShort } from '@/lib/format'
import { Badge, Avatar } from '@/components/ui'
import { MonthGrid } from './MonthGrid'
import { WeekGrid } from './WeekGrid'
import { EpisodePreviewModal } from './EpisodePreviewModal'
import type { CalendarItemData } from '@/lib/queries'

type ClubOption = {
  id: string
  name: string
  slug: string
}

export function CalendarView({
  clubs,
  upcoming,
  past,
  allEpisodes,
}: {
  clubs: ClubOption[]
  upcoming: CalendarItemData[]
  past: CalendarItemData[]
  allEpisodes: CalendarItemData[]
}) {
  const [activeClubSlug, setActiveClubSlug] = useState<string | null>(null)
  const [viewMode, setViewMode] = useState<'grid' | 'week' | 'list'>('grid')
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedEpisode, setSelectedEpisode] = useState<CalendarItemData | null>(null)

  const filterEpisodes = (list: CalendarItemData[]) => {
    let result = list
    if (activeClubSlug) {
      result = result.filter((ep) => ep.clubSlug === activeClubSlug)
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim()
      result = result.filter(
        (ep) =>
          ep.title.toLowerCase().includes(q) ||
          (ep.clubName && ep.clubName.toLowerCase().includes(q)) ||
          ep.presenters.some((p) => p.toLowerCase().includes(q)) ||
          ep.topics.some((t) => t.toLowerCase().includes(q))
      )
    }
    return result
  }

  const filteredUpcoming = filterEpisodes(upcoming)
  const filteredPast = filterEpisodes(past)
  const filteredAll = filterEpisodes(allEpisodes)

  const icsExportUrl = `/api/calendar/ics${activeClubSlug ? `?club=${activeClubSlug}` : ''}`

  return (
    <div className="space-y-8 font-sans">
      {/* Search & Telemetry Filter Bar */}
      <div className="rounded-xl border-2 border-border-strong bg-surface p-4 shadow-[3px_3px_0px_0px_var(--color-border-strong)] flex flex-wrap items-center justify-between gap-4 sm:p-5 font-mono">
        <div className="relative flex-1 min-w-[240px]">
          <MagnifyingGlass weight="bold" className="absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-faint" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Rechercher une session, un intervenant, un sujet..."
            className="w-full rounded-lg border-2 border-border-strong bg-surface-2 py-2 pl-10 pr-4 text-xs font-sans text-fg placeholder:text-muted focus:border-accent focus:outline-none"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-bold text-muted hover:text-accent"
            >
              Effacer
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs text-muted font-bold">
          <span className="inline-flex items-center gap-1.5">
            <span className="size-2 rounded-full bg-accent animate-pulse" />
            <strong className="text-fg">{filteredUpcoming.length}</strong> À VENIR
          </span>
          <span className="h-3 w-px bg-border-strong" />
          <span className="inline-flex items-center gap-1.5">
            <span className="size-2 rounded-full bg-muted" />
            <strong className="text-fg">{filteredPast.length}</strong> ARCHIVÉS
          </span>
        </div>
      </div>

      {/* Controls Bar: Club Filters + View Mode Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b-2 border-border-strong pb-5 font-mono">
        {/* Club Filter Tabs */}
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            onClick={() => setActiveClubSlug(null)}
            className={`rounded-md border-2 px-3 py-1 text-xs font-bold transition-all ${
              activeClubSlug === null
                ? 'border-accent bg-accent text-accent-fg shadow-[2px_2px_0px_0px_var(--color-border-strong)]'
                : 'border-border-strong bg-surface-2 text-muted hover:border-accent hover:text-fg'
            }`}
          >
            TOUS LES CLUBS
          </button>
          {clubs.map((c) => (
            <button
              key={c.id}
              onClick={() => setActiveClubSlug(c.slug)}
              className={`rounded-md border-2 px-3 py-1 text-xs font-bold transition-all ${
                activeClubSlug === c.slug
                  ? 'border-accent bg-accent text-accent-fg shadow-[2px_2px_0px_0px_var(--color-border-strong)]'
                  : 'border-border-strong bg-surface-2 text-muted hover:border-accent hover:text-fg'
              }`}
            >
              {c.name}
            </button>
          ))}
        </div>

        {/* View Switcher (Mois / Semaine / Liste) */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center rounded-lg border-2 border-border-strong bg-surface-2 p-0.5">
            <button
              onClick={() => setViewMode('grid')}
              className={`flex items-center gap-1.5 rounded px-2.5 py-1 text-xs font-bold transition-colors ${
                viewMode === 'grid'
                  ? 'bg-accent text-accent-fg'
                  : 'text-muted hover:text-fg'
              }`}
            >
              <CalendarBlank weight="bold" className="size-4" />
              <span>MOIS</span>
            </button>

            <button
              onClick={() => setViewMode('week')}
              className={`flex items-center gap-1.5 rounded px-2.5 py-1 text-xs font-bold transition-colors ${
                viewMode === 'week'
                  ? 'bg-accent text-accent-fg'
                  : 'text-muted hover:text-fg'
              }`}
            >
              <CalendarCheck weight="bold" className="size-4" />
              <span>SEMAINE</span>
            </button>

            <button
              onClick={() => setViewMode('list')}
              className={`flex items-center gap-1.5 rounded px-2.5 py-1 text-xs font-bold transition-colors ${
                viewMode === 'list'
                  ? 'bg-accent text-accent-fg'
                  : 'text-muted hover:text-fg'
              }`}
            >
              <ListBullets weight="bold" className="size-4" />
              <span>LISTE</span>
            </button>
          </div>
        </div>
      </div>

      {/* Main Active View */}
      {viewMode === 'grid' ? (
        <MonthGrid episodes={filteredAll} onSelectEpisode={(ep) => setSelectedEpisode(ep)} />
      ) : viewMode === 'week' ? (
        <WeekGrid episodes={filteredAll} onSelectEpisode={(ep) => setSelectedEpisode(ep)} />
      ) : (
        <div className="space-y-10">
          {/* Upcoming Sessions Section */}
          <section>
            <div className="mb-4 flex items-center justify-between font-mono">
              <div className="flex items-center gap-2">
                <span className="rounded bg-accent px-2 py-0.5 text-xs font-bold text-accent-fg">
                  01 //
                </span>
                <h2 className="font-display text-xl font-bold tracking-tight text-fg uppercase">
                  Prochaines sessions ({filteredUpcoming.length})
                </h2>
              </div>
            </div>

            {filteredUpcoming.length === 0 ? (
              <div className="rounded-xl border-2 border-dashed border-border-strong bg-surface-2 p-8 text-center font-mono">
                <Sparkle weight="duotone" className="size-10 text-faint mx-auto" />
                <h3 className="mt-3 font-display text-base font-bold text-fg">
                  Aucune session programmée
                </h3>
                <p className="mt-1 text-xs text-muted max-w-sm mx-auto">
                  Proposez ou annoncez une nouvelle session pour alimenter le calendrier des clubs.
                </p>
                <Link href="/ingest" className="btn-accent mt-4 h-9 px-4 text-xs font-bold uppercase">
                  <Plus weight="bold" className="size-4" />
                  Indexer un épisode
                </Link>
              </div>
            ) : (
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {filteredUpcoming.map((ep) => (
                  <CalendarEpisodeCard
                    key={ep.id}
                    ep={ep}
                    isUpcoming
                    onSelect={() => setSelectedEpisode(ep)}
                  />
                ))}
              </div>
            )}
          </section>

          {/* Past Sessions Section */}
          <section>
            <div className="mb-4 flex items-center justify-between font-mono">
              <div className="flex items-center gap-2">
                <span className="rounded bg-accent px-2 py-0.5 text-xs font-bold text-accent-fg">
                  02 //
                </span>
                <h2 className="font-display text-xl font-bold tracking-tight text-fg uppercase">
                  Sessions archivées ({filteredPast.length})
                </h2>
              </div>
            </div>

            {filteredPast.length === 0 ? (
              <div className="rounded-xl border-2 border-dashed border-border-strong bg-surface-2 p-8 text-center font-mono text-xs text-muted">
                Aucun épisode archivé correspondant.
              </div>
            ) : (
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {filteredPast.map((ep) => (
                  <CalendarEpisodeCard
                    key={ep.id}
                    ep={ep}
                    onSelect={() => setSelectedEpisode(ep)}
                  />
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {/* Episode Preview Modal */}
      <EpisodePreviewModal
        ep={selectedEpisode}
        onClose={() => setSelectedEpisode(null)}
      />
    </div>
  )
}

function CalendarEpisodeCard({
  ep,
  isUpcoming = false,
  onSelect,
}: {
  ep: CalendarItemData
  isUpcoming?: boolean
  onSelect?: () => void
}) {
  return (
    <div
      onClick={onSelect}
      className={`group relative flex flex-col justify-between rounded-xl border-2 border-border-strong bg-surface p-5 shadow-[3px_3px_0px_0px_var(--color-border-strong)] transition-all cursor-pointer hover:-translate-y-1 hover:-rotate-1 hover:border-accent hover:shadow-[4px_4px_0px_0px_var(--color-accent)] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none`}
    >
      <div>
        {/* Header Metadata */}
        <div className="flex items-center justify-between gap-2 font-mono text-xs">
          <span className="font-extrabold text-accent truncate">{ep.clubName ?? 'CLUB SFEIR'}</span>
          <div className="flex items-center gap-1.5 shrink-0">
            {ep.episodeNumber != null && (
              <span className="rounded border border-border-strong bg-surface-2 px-1.5 py-0.2 text-[10px] font-extrabold uppercase text-fg">
                ÉP. {ep.episodeNumber}
              </span>
            )}
            {isUpcoming ? (
              <Badge tone="accent">À VENIR</Badge>
            ) : (
              <Badge tone="neutral">ARCHIVÉ</Badge>
            )}
          </div>
        </div>

        {/* Title */}
        <h3 className="mt-3 font-display text-lg font-bold leading-snug tracking-tight text-fg transition-colors group-hover:text-accent">
          {ep.title}
        </h3>

        {/* Date & Location */}
        <div className="mt-2 flex flex-wrap items-center gap-3 font-mono text-[11px] text-faint">
          <span>DATE // {formatDateShort(ep.date)}</span>
          {ep.location && (
            <span className="inline-flex items-center gap-1">
              <MapPin weight="bold" className="size-3 text-accent" />
              {ep.location}
            </span>
          )}
        </div>

        {/* Synopsis excerpt */}
        {ep.synopsis && (
          <p className="mt-2.5 line-clamp-2 font-sans text-xs text-muted leading-relaxed">
            {ep.synopsis}
          </p>
        )}
      </div>

      <div className="mt-4 border-t border-border-strong/60 pt-3">
        {/* Presenters */}
        {ep.presenters.length > 0 && (
          <div className="flex items-center gap-2 mb-3">
            <div className="flex -space-x-1.5">
              {ep.presenters.slice(0, 3).map((p) => (
                <Avatar key={p} name={p} size="sm" accent={isUpcoming} />
              ))}
            </div>
            <span className="truncate font-mono text-xs font-semibold text-muted">
              {ep.presenters.join(', ')}
            </span>
          </div>
        )}

        {/* Card Actions */}
        <div className="flex items-center justify-between gap-2 pt-1 font-mono text-xs" onClick={(e) => e.stopPropagation()}>
          <Link
            href={`/episodes/${ep.id}`}
            className="inline-flex items-center gap-1.5 font-bold text-fg transition-colors hover:text-accent"
          >
            <span>VOIR LA FICHE</span>
            <ArrowUpRight weight="bold" className="size-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
          </Link>

          {!ep.rawTranscript && (
            <Link
              href={`/ingest?episode=${ep.id}&kind=transcript`}
              className="inline-flex items-center gap-1 rounded border border-border-strong bg-surface-2 px-2 py-0.5 text-[10px] font-bold uppercase text-accent hover:border-accent hover:bg-accent hover:text-accent-fg"
              title="Ajouter la transcription à cet épisode"
            >
              <FileText weight="bold" className="size-3" />
              <span>ENRICHIR</span>
            </Link>
          )}
        </div>
      </div>
    </div>
  )
}
