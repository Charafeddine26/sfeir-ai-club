'use client'

import { useState } from 'react'
import Link from 'next/link'
import { CaretLeft, CaretRight, Sparkle, MapPin, ArrowRight, FileText } from '@phosphor-icons/react'
import { formatDateShort } from '@/lib/format'
import { Badge, Avatar } from '@/components/ui'
import type { CalendarItemData } from '@/lib/queries'

function isSameDay(d1: Date, d2: Date): boolean {
  return (
    d1.getFullYear() === d2.getFullYear() &&
    d1.getMonth() === d2.getMonth() &&
    d1.getDate() === d2.getDate()
  )
}

function getMonday(d: Date): Date {
  const date = new Date(d)
  const day = date.getDay()
  const diff = date.getDate() - day + (day === 0 ? -6 : 1) // adjust when day is sunday
  return new Date(date.setDate(diff))
}

const WEEKDAYS = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche']

export function WeekGrid({
  episodes,
  onSelectEpisode,
}: {
  episodes: CalendarItemData[]
  onSelectEpisode: (ep: CalendarItemData) => void
}) {
  const [currentDate, setCurrentDate] = useState(() => {
    const firstUpcoming = episodes.find((e) => e.upcoming && e.date)
    return firstUpcoming?.date ? new Date(firstUpcoming.date) : new Date()
  })

  const monday = getMonday(currentDate)
  const sunday = new Date(monday)
  sunday.setDate(monday.getDate() + 6)

  const weekDays = Array.from({ length: 7 }).map((_, i) => {
    const d = new Date(monday)
    d.setDate(monday.getDate() + i)
    return d
  })

  const handlePrevWeek = () => {
    const prev = new Date(monday)
    prev.setDate(monday.getDate() - 7)
    setCurrentDate(prev)
  }

  const handleNextWeek = () => {
    const next = new Date(monday)
    next.setDate(monday.getDate() + 7)
    setCurrentDate(next)
  }

  const handleToday = () => {
    setCurrentDate(new Date())
  }

  const today = new Date()

  const weekLabel = `Semaine du ${monday.getDate()} ${monday.toLocaleDateString('fr-FR', {
    month: 'short',
  })} au ${sunday.getDate()} ${sunday.toLocaleDateString('fr-FR', {
    month: 'short',
    year: 'numeric',
  })}`

  return (
    <div className="surface-card overflow-hidden p-4 sm:p-6">
      {/* Header Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-5 border-b border-border/70">
        <div>
          <h3 className="font-display text-xl font-bold tracking-tight text-fg">
            Vue Semaine
          </h3>
          <p className="text-xs text-muted font-mono capitalize">{weekLabel}</p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleToday}
            className="rounded-md border border-border/80 bg-surface-2 px-3 py-1 text-xs font-semibold text-fg transition-colors hover:bg-border/60"
          >
            Aujourd'hui
          </button>
          <div className="flex items-center rounded-md border border-border/80 bg-surface-2">
            <button
              onClick={handlePrevWeek}
              aria-label="Semaine précédente"
              className="p-1.5 text-muted transition-colors hover:text-fg"
            >
              <CaretLeft weight="bold" className="size-4" />
            </button>
            <span className="h-4 w-px bg-border" />
            <button
              onClick={handleNextWeek}
              aria-label="Semaine suivante"
              className="p-1.5 text-muted transition-colors hover:text-fg"
            >
              <CaretRight weight="bold" className="size-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Week Day Columns */}
      <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-7">
        {weekDays.map((dayDate, idx) => {
          const isToday = isSameDay(dayDate, today)
          const dayEpisodes = episodes.filter(
            (e) => e.date && isSameDay(new Date(e.date), dayDate)
          )

          return (
            <div
              key={idx}
              className={`flex flex-col min-h-[220px] rounded-xl border p-3 transition-colors ${
                isToday
                  ? 'border-accent bg-accent-soft/20 shadow-xs'
                  : 'border-border/60 bg-surface-1/40'
              }`}
            >
              {/* Day Column Header */}
              <div className="flex items-center justify-between border-b border-border/50 pb-2.5">
                <div>
                  <span className="text-xs font-semibold text-muted">{WEEKDAYS[idx]}</span>
                  <p className="font-display text-lg font-bold tracking-tight text-fg">
                    {dayDate.getDate()}
                  </p>
                </div>
                {isToday && (
                  <span className="rounded bg-accent px-1.5 py-0.5 text-[10px] font-bold text-accent-fg uppercase tracking-wider">
                    Auj.
                  </span>
                )}
              </div>

              {/* Day Column Content */}
              <div className="mt-3 flex flex-col gap-2.5 flex-1">
                {dayEpisodes.length === 0 ? (
                  <div className="flex flex-1 items-center justify-center p-4 text-center text-[11px] text-faint">
                    Aucune session
                  </div>
                ) : (
                  dayEpisodes.map((ep) => (
                    <div
                      key={ep.id}
                      onClick={() => onSelectEpisode(ep)}
                      className={`group cursor-pointer rounded-lg border p-2.5 transition-all hover:scale-[1.02] hover:shadow-md ${
                        ep.upcoming
                          ? 'border-accent-soft-border bg-accent-soft/40 hover:bg-accent-soft/70'
                          : 'border-border/80 bg-surface-2 hover:border-border-strong'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1 text-[11px]">
                        <span className="font-semibold text-muted truncate">
                          {ep.clubName ?? 'SFEIR'}
                        </span>
                        {ep.upcoming && (
                          <Sparkle weight="fill" className="size-3 shrink-0 text-accent animate-pulse" />
                        )}
                      </div>

                      <h4 className="mt-1 font-display text-xs font-bold leading-snug text-fg group-hover:text-accent-text line-clamp-2">
                        {ep.title}
                      </h4>

                      <div className="mt-2 flex items-center justify-between text-[10px] text-muted font-mono border-t border-border/40 pt-1.5">
                        <span>
                          {ep.date
                            ? new Date(ep.date).toLocaleTimeString('fr-FR', {
                                hour: '2-digit',
                                minute: '2-digit',
                              })
                            : 'Horaire TBD'}
                        </span>
                        <span className="font-sans text-accent hover:underline">Aperçu &rarr;</span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
