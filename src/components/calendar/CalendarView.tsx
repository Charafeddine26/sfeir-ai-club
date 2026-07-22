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
  Funnel,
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
  // Default view mode is Month ('grid') as requested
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
    <div className="space-y-8">
      {/* Search & Stats Banner */}
      <div className="surface-card flex flex-wrap items-center justify-between gap-4 p-4 sm:p-5">
        <div className="relative flex-1 min-w-[240px]">
          <MagnifyingGlass weight="bold" className="absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-faint" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Rechercher une session, un intervenant, un sujet..."
            className="w-full rounded-lg border border-border bg-surface-2 py-2 pl-10 pr-4 text-xs text-fg placeholder:text-muted focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-muted hover:text-fg"
            >
              Effacer
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs text-muted font-mono">
          <span className="inline-flex items-center gap-1.5">
            <span className="size-2 rounded-full bg-accent" />
            <strong className="text-fg">{filteredUpcoming.length}</strong> à venir
          </span>
          <span className="h-3 w-px bg-border" />
          <span className="inline-flex items-center gap-1.5">
            <span className="size-2 rounded-full bg-muted" />
            <strong className="text-fg">{filteredPast.length}</strong> archivés
          </span>
        </div>
      </div>

      {/* Controls Bar: Club Filters + View Mode + iCal Export */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border/70 pb-5">
        {/* Club Filter Tabs */}
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            onClick={() => setActiveClubSlug(null)}
            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all ${
              activeClubSlug === null
                ? 'bg-accent text-accent-fg shadow-sm'
                : 'bg-surface-2 text-muted hover:bg-border/60 hover:text-fg'
            }`}
          >
            Tous les clubs
          </button>
          {clubs.map((c) => (
            <button
              key={c.id}
              onClick={() => setActiveClubSlug(c.slug)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all ${
                activeClubSlug === c.slug
                  ? 'bg-accent text-accent-fg shadow-sm'
                  : 'bg-surface-2 text-muted hover:bg-border/60 hover:text-fg'
              }`}
            >
              {c.name}
            </button>
          ))}
        </div>

        {/* View Switcher (Mois / Semaine / Liste) & iCal Export */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center rounded-lg border border-border/80 bg-surface-2 p-0.5">
            <button
              onClick={() => setViewMode('grid')}
              className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                viewMode === 'grid'
                  ? 'bg-bg text-fg shadow-xs'
                  : 'text-muted hover:text-fg'
              }`}
            >
              <CalendarBlank weight="bold" className="size-4" />
              <span>Mois</span>
            </button>

            <button
              onClick={() => setViewMode('week')}
              className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                viewMode === 'week'
                  ? 'bg-bg text-fg shadow-xs'
                  : 'text-muted hover:text-fg'
              }`}
            >
              <CalendarCheck weight="bold" className="size-4" />
              <span>Semaine</span>
            </button>

            <button
              onClick={() => setViewMode('list')}
              className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                viewMode === 'list'
                  ? 'bg-bg text-fg shadow-xs'
                  : 'text-muted hover:text-fg'
              }`}
            >
              <ListBullets weight="bold" className="size-4" />
              <span>Liste</span>
            </button>
          </div>

          {/* Export iCal */}
          <a
            href={icsExportUrl}
            download="sfeir-clubs.ics"
            className="btn-ghost h-9 px-3.5 text-xs flex items-center gap-1.5"
            title="Exporter / S'abonner au flux iCal (.ics)"
          >
            <DownloadSimple weight="bold" className="size-4 text-muted" />
            <span>S'abonner (.ics)</span>
          </a>
        </div>
      </div>

      {/* Main Active View */}
      {viewMode === 'grid' ? (
        <MonthGrid episodes={filteredAll} onSelectEpisode={(ep) => setSelectedEpisode(ep)} />
      ) : viewMode === 'week' ? (
        <WeekGrid episodes={filteredAll} onSelectEpisode={(ep) => setSelectedEpisode(ep)} />
      ) : (
        <div className="space-y-12">
          {/* Upcoming Sessions Section */}
          <section>
            <div className="mb-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="grid size-6 place-items-center rounded-full bg-accent-soft text-accent">
                  <Sparkle weight="fill" className="size-3.5 animate-pulse" />
                </span>
                <h2 className="font-display text-xl font-bold tracking-tight text-fg">
                  Prochaines sessions ({filteredUpcoming.length})
                </h2>
              </div>
            </div>

            {filteredUpcoming.length === 0 ? (
              <div className="surface-card flex flex-col items-center justify-center p-8 text-center">
                <Sparkle weight="duotone" className="size-10 text-faint" />
                <h3 className="mt-3 font-display text-base font-semibold text-fg">
                  Aucune session programmée
                </h3>
                <p className="mt-1 text-xs text-muted max-w-sm">
                  Proposez ou annoncez une nouvelle session pour alimenter le calendrier des clubs SFEIR.
                </p>
                <Link href="/ingest" className="btn-accent mt-4 h-9 px-4 text-xs">
                  <Plus weight="bold" className="size-4" />
                  Créer un épisode
                </Link>
              </div>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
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
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-display text-xl font-bold tracking-tight text-fg">
                Sessions passées & archivées ({filteredPast.length})
              </h2>
            </div>

            {filteredPast.length === 0 ? (
              <div className="surface-card p-8 text-center text-sm text-muted">
                Aucun épisode archivé correspondant.
              </div>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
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
      className={`group surface-card cursor-pointer flex flex-col justify-between p-5 transition-all hover:-translate-y-0.5 hover:border-border-strong hover:shadow-md ${
        isUpcoming ? 'ring-1 ring-accent-soft-border/60 bg-gradient-to-b from-accent-soft/10 to-transparent' : ''
      }`}
    >
      <div>
        {/* Header Metadata */}
        <div className="flex items-center justify-between gap-2 text-xs text-faint">
          <span className="font-semibold text-muted truncate">{ep.clubName ?? 'Club SFEIR'}</span>
          <div className="flex items-center gap-1.5 shrink-0">
            {ep.episodeNumber != null && (
              <span className="font-mono text-[11px] bg-surface-2 px-2 py-0.5 rounded border border-border/70 text-muted">
                Ép. {ep.episodeNumber}
              </span>
            )}
            {isUpcoming ? (
              <Badge tone="accent">À venir</Badge>
            ) : (
              <Badge tone="neutral">Archivé</Badge>
            )}
          </div>
        </div>

        {/* Title */}
        <h3 className="mt-3 font-display text-lg font-bold leading-snug tracking-tight text-fg group-hover:text-accent-text">
          {ep.title}
        </h3>

        {/* Date & Location */}
        <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-muted font-mono">
          <span>{formatDateShort(ep.date)}</span>
          {ep.location && (
            <span className="inline-flex items-center gap-1 text-faint">
              <MapPin weight="bold" className="size-3 text-accent" />
              {ep.location}
            </span>
          )}
        </div>

        {/* Synopsis excerpt */}
        {ep.synopsis && (
          <p className="mt-2.5 line-clamp-2 text-xs text-muted leading-relaxed">
            {ep.synopsis}
          </p>
        )}
      </div>

      <div className="mt-4 border-t border-border/50 pt-3.5">
        {/* Presenters */}
        {ep.presenters.length > 0 && (
          <div className="flex items-center gap-2 mb-3">
            <div className="flex -space-x-1.5">
              {ep.presenters.slice(0, 3).map((p) => (
                <Avatar key={p} name={p} size="sm" accent={isUpcoming} />
              ))}
            </div>
            <span className="truncate text-xs font-medium text-muted">
              {ep.presenters.join(', ')}
            </span>
          </div>
        )}

        {/* Card Actions */}
        <div className="flex items-center justify-between gap-2 pt-1" onClick={(e) => e.stopPropagation()}>
          <Link
            href={`/episodes/${ep.id}`}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-fg transition-colors hover:text-accent-text"
          >
            <span>Voir la fiche</span>
            <ArrowRight weight="bold" className="size-3.5 transition-transform group-hover:translate-x-0.5" />
          </Link>

          {!ep.rawTranscript && (
            <Link
              href={`/ingest?episode=${ep.id}&kind=transcript`}
              className="inline-flex items-center gap-1 rounded bg-surface-2 px-2 py-1 text-[11px] font-medium text-accent hover:bg-accent-soft hover:text-accent-text"
              title="Ajouter la transcription à cet épisode"
            >
              <FileText weight="bold" className="size-3" />
              <span>Enrichir</span>
            </Link>
          )}
        </div>
      </div>
    </div>
  )
}
