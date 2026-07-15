import { describe, it, expect } from 'vitest'
import { unionCredits, unionTopics } from '@/lib/merge'

const roster = [
  { id: 'p1', displayName: 'Nicolas Ferrand' },
  { id: 'p2', displayName: 'Émile Dupont' },
]

describe('unionCredits', () => {
  it('keeps existing entries untouched and appends new names with a roster suggestion', () => {
    const existing = [{ name: 'Nicolas Ferrand', role: 'presenter' as const, suggestedPersonId: 'p1' }]
    const incoming = [
      { name: 'Nicolas Ferrand', role: 'co_presenter' as const }, // duplicate: ignored, role NOT downgraded
      { name: 'Emile Dupont', role: 'co_presenter' as const },    // new: matched despite missing accent
    ]
    const out = unionCredits(existing, incoming, roster)
    expect(out).toEqual([
      { name: 'Nicolas Ferrand', role: 'presenter', suggestedPersonId: 'p1' },
      { name: 'Emile Dupont', role: 'co_presenter', suggestedPersonId: 'p2' },
    ])
  })

  it('gives unknown names a null suggestion', () => {
    const out = unionCredits([], [{ name: 'Sacha Lemoine', role: 'presenter' }], roster)
    expect(out).toEqual([{ name: 'Sacha Lemoine', role: 'presenter', suggestedPersonId: null }])
  })

  it('preserves an explicit suggestedPersonId on incoming entries', () => {
    const out = unionCredits([], [{ name: 'Émile Dupont', role: 'organizer', suggestedPersonId: 'p2' }], [])
    expect(out).toEqual([{ name: 'Émile Dupont', role: 'organizer', suggestedPersonId: 'p2' }])
  })

  it('dedupes accent/case variants of the same name', () => {
    const existing = [{ name: 'Émile Dupont', role: 'presenter' as const, suggestedPersonId: 'p2' }]
    const out = unionCredits(existing, [{ name: 'emile dupont', role: 'presenter' }], roster)
    expect(out).toHaveLength(1)
  })
})

describe('unionTopics', () => {
  it('dedupes by slug, keeping the existing label', () => {
    expect(unionTopics(['Structured Outputs'], ['structured outputs', 'MCP']))
      .toEqual(['Structured Outputs', 'MCP'])
  })

  it('dedupes within the incoming list too', () => {
    expect(unionTopics([], ['RAG', 'rag '])).toEqual(['RAG'])
  })
})
