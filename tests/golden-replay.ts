import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import path from 'node:path'
import { inputHash } from '@/lib/llm'

// Demo-quality extraction for the synthetic golden invite. Committed to
// fixtures/replay/<hash>.json (byte-identical to what writeGoldenReplay writes),
// so `npm test` is idempotent and pasting the golden text in replay mode looks real.
export const GOLDEN_EXTRACTION = {
  club: 'SFEIR LUX AI CLUB',
  episodeNumber: 5,
  title: 'BrowserLink, LE protocole Web à suivre en 2026',
  synopsisFr:
    "BrowserLink est une proposition de standard web, incubée depuis janvier 2026 par un groupe communautaire du W3C. Elle permet à une page web d'exposer ses fonctions JavaScript comme des outils utilisables par des agents IA. Contrairement aux protocoles classiques qui exigent un serveur backend, BrowserLink s'exécute côté client : la page elle-même devient le serveur.",
  synopsisEn:
    'BrowserLink is a proposed web standard, incubated since January 2026 by a W3C community group. It lets a web page expose its JavaScript functions as tools usable by AI agents. Unlike classic protocols that require a backend server, BrowserLink runs client-side in the browser: the page itself becomes the server.',
  credits: [
    { name: 'Maxime Delcourt', role: 'presenter' },
    { name: 'Sacha Lemoine', role: 'organizer' },
  ],
  topics: ['BrowserLink', 'agents IA', 'standards Web', 'W3C', 'JavaScript'],
  format: 'midi',
  audienceLists: ['club.ia@example.com', 'equipe.demo@example.com'],
}

export function goldenInput(): string {
  return readFileSync('fixtures/invite-golden.txt', 'utf8')
}

export function writeGoldenReplay(): void {
  const file = path.join('fixtures/replay', `${inputHash(goldenInput())}.json`)
  mkdirSync('fixtures/replay', { recursive: true })
  writeFileSync(file, JSON.stringify(GOLDEN_EXTRACTION, null, 2))
}
