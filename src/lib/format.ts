export function slugify(s: string): string {
  return s.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase()
    .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')
}

const fmt = new Intl.DateTimeFormat('fr-LU', {
  dateStyle: 'full', timeStyle: 'short', timeZone: 'Europe/Luxembourg',
})

export function formatEpisodeDate(d: Date | null): string {
  return d ? fmt.format(d) : 'Date à confirmer'
}

const shortFmt = new Intl.DateTimeFormat('fr-LU', {
  day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Europe/Luxembourg',
})

export function formatDateShort(d: Date | null): string {
  return d ? shortFmt.format(d) : 'Date à confirmer'
}

export function isUpcoming(d: Date | null): boolean {
  return d ? d.getTime() > Date.now() : false
}

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return '?'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
}
