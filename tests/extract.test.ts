import { describe, it, expect, beforeAll } from 'vitest'
import { extractInvite } from '@/lib/extract'
import { goldenInput, writeGoldenReplay } from './golden-replay'

describe('extractInvite (replay)', () => {
  beforeAll(() => {
    // materialize the golden expectation as a replay fixture for the golden input
    writeGoldenReplay()
  })

  it('parses the golden invite through the replay layer', async () => {
    const input = goldenInput()
    const out = await extractInvite(input, ['Maxime Delcourt', 'Sacha Lemoine'])
    expect(out.episodeNumber).toBe(5)
    expect(out.credits).toContainEqual({ name: 'Maxime Delcourt', role: 'presenter' })
    expect(out.credits).toContainEqual({ name: 'Sacha Lemoine', role: 'organizer' })
    expect(out.audienceLists).toContain('club.ia@example.com')
  })
})
