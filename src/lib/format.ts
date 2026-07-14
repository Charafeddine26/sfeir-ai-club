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
