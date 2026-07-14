import 'dotenv/config'
import { readFileSync } from 'node:fs'
import { extractInvite } from '../src/lib/extract'
import { normalizeName } from '../src/lib/people'

const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu, '').trim()

async function main() {
  if ((process.env.LLM_PROVIDER ?? 'replay') === 'replay') {
    console.error('golden runs against a LIVE provider. Set LLM_PROVIDER=openai|anthropic|raise.')
    process.exit(2)
  }
  const input = readFileSync('fixtures/invite-golden.txt', 'utf8')
  const expected = JSON.parse(readFileSync('fixtures/invite-golden.expected.json', 'utf8'))
  const out = await extractInvite(input, ['Maxime Delcourt', 'Sacha Lemoine'])

  const failures: string[] = []
  const check = (label: string, ok: boolean, got: unknown) => {
    console.log(`${ok ? '✅' : '❌'} ${label}${ok ? '' : ` — got: ${JSON.stringify(got)}`}`)
    if (!ok) failures.push(label)
  }

  check('club', norm(out.club).includes('ai club'), out.club)
  check('episodeNumber', out.episodeNumber === expected.episodeNumber, out.episodeNumber)
  check('title', norm(out.title).includes('browserlink'), out.title)
  check('format', out.format?.toLowerCase() === 'midi', out.format)
  const gotCredits = out.credits.map((c) => `${normalizeName(c.name)}|${c.role}`).sort()
  const expCredits = expected.credits.map((c: { name: string; role: string }) => `${normalizeName(c.name)}|${c.role}`).sort()
  check('credits', JSON.stringify(gotCredits) === JSON.stringify(expCredits), out.credits)
  const gotTopics = out.topics.map(norm)
  const hits = expected.topics.filter((t: string) => gotTopics.some((g) => g.includes(norm(t)) || norm(t).includes(g)))
  check('topics (≥3 of expected present)', hits.length >= 3, out.topics)
  check('audienceLists', JSON.stringify([...out.audienceLists].sort()) === JSON.stringify([...expected.audienceLists].sort()), out.audienceLists)
  check('synopsisFr non-trivial', out.synopsisFr.length > 80, out.synopsisFr.slice(0, 60))
  check('synopsisEn non-trivial', out.synopsisEn.length > 80, out.synopsisEn.slice(0, 60))

  if (failures.length) { console.error(`\nGOLDEN FAILED: ${failures.join(', ')}`); process.exit(1) }
  console.log('\nGOLDEN PASSED')
}
main()
