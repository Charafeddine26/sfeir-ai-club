import 'dotenv/config'
import { mkdirSync, writeFileSync } from 'node:fs'
import { z } from 'zod'
import { extractObject } from '../src/lib/llm'

const stubSchema = z.object({
  club: z.object({ name: z.string(), tagline: z.string(), description: z.string() }),
  episodes: z.array(z.object({
    episodeNumber: z.number().int(),
    title: z.string(),
    presenter: z.string(), organizer: z.string(),
    topics: z.array(z.string()),
  })).length(7),
})

const episodeSchema = z.object({
  synopsisFr: z.string(), synopsisEn: z.string(),
  keyTakeaways: z.array(z.string()).min(3).max(6),
  transcript: z.string().describe('Transcription BRUTE et désordonnée en français, 500-800 mots : hésitations, fautes de transcription automatique, changements de sujet, questions du public'),
})

async function main() {
  if ((process.env.LLM_PROVIDER ?? 'replay') === 'replay') {
    console.error('gen-synthetic needs a live provider (content is 100% fictional — a personal key is fine).')
    process.exit(2)
  }
  const stub = await extractObject({
    schema: stubSchema,
    system: 'Tu inventes du contenu 100% fictif pour une démo. Noms de personnes inventés, plausibles, français/luxembourgeois. AUCUN nom réel.',
    input: "Invente un club technique interne fictif « Club Cloud & Craft » avec 7 épisodes hebdomadaires passés sur des sujets cloud/dev variés (IaC, observabilité, FinOps, Kubernetes, tests, DX, sécurité). Chaque épisode : un présentateur et un organisateur (2-3 organisateurs récurrents).",
  })
  const episodes = []
  for (const e of stub.episodes) {
    console.log(`generating episode ${e.episodeNumber}: ${e.title}`)
    const full = await extractObject({
      schema: episodeSchema,
      system: 'Contenu 100% fictif pour une démo interne. Français naturel.',
      input: `Épisode "${e.title}" présenté par ${e.presenter} (sujets : ${e.topics.join(', ')}). Génère synopsis FR, synopsis EN, points clés, et une transcription brute réaliste.`,
    })
    // dates: computed here, NEVER by the LLM — weekly Thursdays 12:00 Europe/Luxembourg (UTC+2) ending last week
    const base = new Date('2026-07-09T10:00:00.000Z')
    const date = new Date(base.getTime() - (stub.episodes.length - e.episodeNumber) * 7 * 24 * 3600 * 1000)
    episodes.push({
      episodeNumber: e.episodeNumber, title: e.title, dateIso: date.toISOString(), format: 'midi',
      locationOnsite: 'Luxembourg — Salle Atelier (3e étage)', locationRemote: 'Google Meet',
      synopsisFr: full.synopsisFr, synopsisEn: full.synopsisEn, keyTakeaways: full.keyTakeaways,
      credits: [{ name: e.presenter, role: 'presenter' }, { name: e.organizer, role: 'organizer' }],
      topics: e.topics, transcript: full.transcript, status: 'published',
    })
  }
  mkdirSync('seed/fictional', { recursive: true })
  writeFileSync('seed/fictional/club.json', JSON.stringify({
    club: { slug: 'club-cloud-craft', name: stub.club.name, tagline: stub.club.tagline, description: stub.club.description, scheduleNote: 'Hebdomadaire — jeudi midi', isFictional: true },
    episodes,
  }, null, 2))
  console.log('wrote seed/fictional/club.json')
}
main()
