import { describe, it, expect } from 'vitest'
import { buildEpisodeCard } from '@/lib/notifier'

describe('buildEpisodeCard', () => {
  it('builds a cardsV2 payload with title, club, date, presenters and link', () => {
    const card = buildEpisodeCard({
      title: 'BrowserLink', clubName: 'Club Fiction',
      dateLabel: 'jeudi 23 juillet 2026 à 12:00', presenters: ['Maxime Delcourt'],
      url: 'http://localhost:3000/episodes/abc',
    }) as { text: string; cardsV2: { card: { header: { title: string }; sections: unknown[] } }[] }
    expect(card.cardsV2).toHaveLength(1)
    expect(card.cardsV2[0].card.header.title).toContain('BrowserLink')
    expect(JSON.stringify(card)).toContain('Maxime Delcourt')
    expect(JSON.stringify(card)).toContain('/episodes/abc')
  })
})
