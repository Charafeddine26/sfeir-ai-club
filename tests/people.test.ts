import { describe, it, expect } from 'vitest'
import { normalizeName, bestPersonMatch } from '@/lib/people'

describe('normalizeName', () => {
  it('lowercases and strips accents', () => {
    expect(normalizeName('Éléonore Marchal')).toBe('eleonore marchal')
  })
  it('collapses whitespace and strips dots from initials', () => {
    expect(normalizeName('  M.  Rousseau ')).toBe('m rousseau')
  })
  it('keeps hyphens and apostrophes', () => {
    expect(normalizeName("Jean-Luc D'Hoker")).toBe("jean-luc d'hoker")
  })
})

describe('bestPersonMatch', () => {
  const roster = [
    { id: '1', displayName: 'Mathieu Rousseau' },
    { id: '2', displayName: 'Éléonore Marchal' },
  ]
  it('matches exact normalized name', () => {
    expect(bestPersonMatch(roster, 'éléonore MARCHAL')?.id).toBe('2')
  })
  it('matches initial + last name to the same person', () => {
    expect(bestPersonMatch(roster, 'M. Rousseau')?.id).toBe('1')
  })
  it('returns null for an unknown name', () => {
    expect(bestPersonMatch(roster, 'Igor Nowak')).toBeNull()
  })
})
