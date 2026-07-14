import { describe, it, expect, beforeAll } from 'vitest'
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import path from 'node:path'
import { extractInvite } from '@/lib/extract'
import { inputHash } from '@/lib/llm'

describe('extractInvite (replay)', () => {
  beforeAll(() => {
    // materialize the golden expectation as a replay fixture for the golden input
    const input = readFileSync('fixtures/invite-golden.txt', 'utf8')
    const expected = JSON.parse(readFileSync('fixtures/invite-golden.expected.json', 'utf8'))
    expected.synopsisFr = 'Synopsis français de test suffisamment long pour ressembler à un vrai paragraphe descriptif du sujet présenté.'
    expected.synopsisEn = 'An English test synopsis long enough to look like a real descriptive paragraph about the presented topic.'
    mkdirSync('fixtures/replay', { recursive: true })
    writeFileSync(path.join('fixtures/replay', `${inputHash(input)}.json`), JSON.stringify(expected))
  })

  it('parses the golden invite through the replay layer', async () => {
    const input = readFileSync('fixtures/invite-golden.txt', 'utf8')
    const out = await extractInvite(input, ['Maxime Delcourt', 'Sacha Lemoine'])
    expect(out.episodeNumber).toBe(5)
    expect(out.credits).toContainEqual({ name: 'Maxime Delcourt', role: 'presenter' })
    expect(out.credits).toContainEqual({ name: 'Sacha Lemoine', role: 'organizer' })
    expect(out.audienceLists).toContain('club.ia@example.com')
  })
})
