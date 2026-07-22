'use client'

import { useState } from 'react'
import Link from 'next/link'
import { CaretLeft, CaretRight, Sparkle, Plus, MapPin } from '@phosphor-icons/react'
import { formatDateShort } from '@/lib/format'
import { Badge, Avatar } from '@/components/ui'
import type { CalendarItemData } from '@/lib/queries'

const WEEKDAYS = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim']

function isSameDay(d1: Date, d2: Date): boolean {
  return (
    d1.getFullYear() === d2.getFullYear() &&
    d1.getMonth() === d2.getMonth() &&
    d1.getDate() === d2.getDate()
  )
}

export function MonthGrid({
  episodes,
  onSelectEpisode,
}: {
  episodes: CalendarItemData[]
  onSelectEpisode?: (ep: CalendarItemData) => void
}) {
  // Determine default date: either month of first upcoming episode or current date
  const [currentDate, setCurrentDate] = useState(() => {
    const firstUpcoming = episodes.find((e) => e.upcoming && e.date)
    return firstUpcoming?.date ? new Date(firstUpcoming.date) : new Date()
  })

  const year = currentDate.getFullYear()
  const month = currentDate.getMonth()

  // First day of current month
  const firstDayOfMonth = new Date(year, month, 1)
  // Number of days in current month
  const daysInMonth = new Date(year, month + 1, 0).getDate()

  // Day of week offset (0 = Monday, 6 = Sunday)
  let startDayOfWeek = firstDayOfMonth.getDay() - 1
  if (startDayOfWeek === -1) startDayOfWeek = 6

  // Total grid slots (leading blanks + days in month)
  const totalSlots = Math.ceil((startDayOfWeek + daysInMonth) / 7) * 7

  const monthLabel = currentDate.toLocaleDateString('fr-FR', {
    month: 'long',
    year: 'numeric',
  })

  const handlePrevMonth = () => {
    setCurrentDate(new Date(year, month - 1, 1))
  }

  const handleNextMonth = () => {
    setCurrentDate(new Date(year, month + 1, 1))
  }

  const handleToday = () => {
    setCurrentDate(new Date())
  }

  const today = new Date()

  return (
    <div className="surface-card overflow-hidden p-4 sm:p-6">
      {/* Month Header Navigation */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-5 border-b border-border/70">
        <h3 className="font-display text-xl font-bold tracking-tight text-fg capitalize">
          {monthLabel}
        </h3>
        <div className="flex items-center gap-2">
          <button
            onClick={handleToday}
            className="rounded-md border border-border/80 bg-surface-2 px-3 py-1 text-xs font-semibold text-fg transition-colors hover:bg-border/60"
          >
            Aujourd'hui
          </button>
          <div className="flex items-center rounded-md border border-border/80 bg-surface-2">
            <button
              onClick={handlePrevMonth}
              aria-label="Mois précédent"
              className="p-1.5 text-muted transition-colors hover:text-fg"
            >
              <CaretLeft weight="bold" className="size-4" />
            </button>
            <span className="h-4 w-px bg-border" />
            <button
              onClick={handleNextMonth}
              aria-label="Mois suivant"
              className="p-1.5 text-muted transition-colors hover:text-fg"
            >
              <CaretRight weight="bold" className="size-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Weekday headers */}
      <div className="mt-4 grid grid-cols-7 text-center text-xs font-semibold text-muted">
        {WEEKDAYS.map((day) => (
          <div key={day} className="py-2">
            {day}
          </div>
        ))}
      </div>

      {/* Days Grid */}
      <div className="grid grid-cols-7 gap-1 border-t border-border/50 pt-1">
        {Array.from({ length: totalSlots }).map((_, index) => {
          const dayNum = index - startDayOfWeek + 1
          const isCurrentMonth = dayNum > 0 && dayNum <= daysInMonth

          if (!isCurrentMonth) {
            return (
              <div
                key={index}
                className="min-h-[90px] rounded-lg bg-surface-2/20 p-2 opacity-40"
              />
            )
          }

          const slotDate = new Date(year, month, dayNum)
          const isTodaySlot = isSameDay(slotDate, today)

          const dayEpisodes = episodes.filter(
            (e) => e.date && isSameDay(new Date(e.date), slotDate)
          )

          return (
            <div
              key={index}
              className={`group min-h-[95px] sm:min-h-[110px] rounded-lg border p-2 transition-colors flex flex-col justify-between ${
                isTodaySlot
                  ? 'border-accent bg-accent-soft/20'
                  : dayEpisodes.length > 0
                  ? 'border-border-strong bg-surface-2/60'
                  : 'border-border/40 bg-surface-1/30 hover:border-border'
              }`}
            >
              <div className="flex items-center justify-between text-xs">
                <span
                  className={`inline-grid size-6 place-items-center rounded-full font-mono text-xs ${
                    isTodaySlot
                      ? 'bg-accent font-bold text-accent-fg'
                      : 'font-semibold text-fg'
                  }`}
                >
                  {dayNum}
                </span>
                {dayEpisodes.length > 0 && (
                  <span className="text-[10px] font-medium text-faint">
                    {dayEpisodes.length} sess.
                  </span>
                )}
              </div>

              <div className="mt-1.5 flex flex-col gap-1 overflow-y-auto max-h-[80px]">
                {dayEpisodes.map((ep) => (
                  <button
                    key={ep.id}
                    onClick={() => {
                      if (onSelectEpisode) onSelectEpisode(ep)
                    }}
                    className={`block w-full text-left rounded px-1.5 py-1 transition-all ${
                      ep.upcoming
                        ? 'bg-accent-soft border border-accent-soft-border text-accent-text hover:brightness-110'
                        : 'bg-surface-2 border border-border/70 text-fg hover:border-border-strong'
                    }`}
                  >
                    <div className="flex items-center gap-1">
                      {ep.upcoming && (
                        <Sparkle weight="fill" className="size-3 shrink-0 text-accent" />
                      )}
                      <span className="truncate font-display text-[11px] font-semibold">
                        {ep.title}
                      </span>
                    </div>
                    {ep.clubName && (
                      <p className="truncate text-[10px] text-muted">{ep.clubName}</p>
                    )}
                  </button>
                ))}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
