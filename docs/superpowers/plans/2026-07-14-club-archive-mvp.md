# Club Archive MVP Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A browsable archive of SFEIR club episodes with an LLM enrichment pipeline (invite + transcript → bilingual draft page → human approves → publish + Google Chat card), demoable live on 23 July 2026.

**Architecture:** Next.js App Router full-stack app over Postgres+pgvector (docker-compose). All LLM access goes through one adapter (`src/lib/llm.ts`, Vercel AI SDK `generateObject`) selected by `LLM_PROVIDER` env var, with a hash-keyed replay-fixture layer as demo insurance. Everything the LLM produces is a draft until a human approves it in a two-pane review screen.

**Tech Stack:** Next.js (App Router, TS, Tailwind), Drizzle ORM + postgres.js, pgvector, Vercel AI SDK v5 (`ai`, `@ai-sdk/openai-compatible`, `@ai-sdk/openai`, `@ai-sdk/anthropic`), zod, node-ical, Vitest.

**Spec (authoritative):** `docs/superpowers/specs/2026-07-14-club-archive-design.md` — read it before starting. Where this plan and the spec disagree, the spec wins.

## Global Constraints

- **Privacy (hard rule):** no real personal data (names, emails, distribution lists, colleague-written text) through any non-RAISE LLM/embedding provider. Every fixture, seed file, and test in this plan uses **invented names only**. Real AI Club metadata is hand-typed by the user into `seed/real-ai-club.json` (git-ignored until green light) and never transits an LLM on fallback providers.
- **LLM never emits datetimes or locations.** They are not in any zod extraction schema. `.ics` → node-ical; pasted prose → human enters them in the review screen.
- **No binary uploads anywhere.** Transcripts/emails are text columns; artifacts are URLs only.
- **Frontend design:** every UI task has an explicit "invoke the **taste** skill" step — the plan provides functional structure only; layout/typography/visual design decisions belong to the taste skill pass. UI copy is French (audience: SFEIR Luxembourg). Dates render in `Europe/Luxembourg`.
- **Structured output only:** every LLM call goes through `extractObject` with a strict zod schema. No free-text into the DB.
- **Env:** all config via env vars; `.env` git-ignored; `.env.example` committed. `LLM_PROVIDER=raise|raise-session|openai|anthropic|replay` (default `replay`). `raise` = bearer key against `https://raise.sfeir.com/openai/v1` (preferred). `raise-session` = SSO-cookie replay against the bespoke `/v2` LangGraph API (permitted fallback per spec §3.1; brittle, cookie expires, no native structured output — build only if the bearer key can't be obtained).
- **DB:** local Postgres in Docker on port **5433** (`postgres://postgres:postgres@localhost:5433/clubarchive`), image `pgvector/pgvector:pg17`. The app itself runs `next dev` — do NOT containerize the app before Task 16.
- **TDD:** for every lib task, write the failing test first, watch it fail, implement, watch it pass, commit. Tests run with `npx vitest run` against the local DB (integration tests truncate tables — re-run `npm run seed` afterwards).
- **Commits:** conventional messages (`feat:`, `test:`, `chore:`), one commit per green step-cycle minimum.
- **Node 20+.** Package manager: npm.

## Non-code critical path (user does these; the plan doesn't block on them)

| When | What |
|---|---|
| Before 16 July | 10 min with manager (demo date, evaluation mapping, invite them). 20 min with Guillaume Homberg (first customer, 23 July slot, blessing for real-metadata seed + real-email RAISE test). |
| ~15 July | Ask RAISE platform team for `RAISE_BASE_URL` + `RAISE_API_KEY` (keys are admin-gated) and confirm programmatic use is sanctioned. No key by ~19 July → demo runs on fallback provider, synthetic-only LLM inputs. |
| 16 July | Attend Épisode 5 as recon. |
| Any time | Create a Chat space incoming webhook (space menu → Apps & integrations → Add webhooks) → `CHAT_WEBHOOK_URL`. If the button is greyed out, the org setting is off — demo falls back to console notifier. |
| Before demo | Hand-type real episodes into `seed/real-ai-club.json`. Rehearse; prepared answers for "qui va maintenir ça ?" and the GDPR question. |

## File structure (target)

```
docker-compose.yml            # pgvector db only (app added in Task 16)
db-init/01-extensions.sql     # CREATE EXTENSION vector on first boot
drizzle.config.ts
vitest.config.ts
.env.example
src/db/schema.ts              # all tables
src/db/index.ts               # drizzle client
src/lib/people.ts             # normalizeName, bestPersonMatch
src/lib/ics.ts                # parseIcs (node-ical wrapper)
src/lib/llm.ts                # provider selection + extractObject + replay layer
src/lib/schemas.ts            # zod extraction schemas
src/lib/prompts.ts            # system prompts (FR-aware, roster injection)
src/lib/extract.ts            # extractInvite / extractTranscript
src/lib/ingest.ts             # ingest(input) → draft episode id
src/lib/notifier.ts           # buildEpisodeCard + notifyEpisodePublished
src/lib/search.ts             # keyword search (+ semantic in Task 15)
src/lib/format.ts             # date rendering (Europe/Luxembourg)
src/app/actions.ts            # server actions: ingestAction, approveAction, attachAction
src/app/layout.tsx, page.tsx  # nav + home
src/app/clubs/[slug]/page.tsx
src/app/episodes/[id]/page.tsx
src/app/people/[id]/page.tsx
src/app/topics/[slug]/page.tsx
src/app/search/page.tsx
src/app/ingest/page.tsx
src/app/review/[id]/page.tsx  # two-pane review screen
src/app/api/extract/route.ts  # streaming (Task 14)
fixtures/invite-golden.txt / invite-golden.expected.json
fixtures/replay/<sha256>.json # auto-recorded live results
seed/fictional/*.json         # committed synthetic club content
seed/real-ai-club.example.json
seed/real-ai-club.json        # user-supplied, git-ignored
scripts/seed.ts, golden.ts, gen-synthetic.ts
tests/*.test.ts
```

## Suggested day map (9 days to demo)

- **Jul 14–15:** Tasks 1–4 · **Jul 15–16:** Tasks 5–6 · **Jul 16–17:** Tasks 7–9 · **Jul 17–18:** Tasks 10–11 · **Jul 18–20:** Tasks 12–13 (weekend = UI polish with taste skill) · **Jul 20:** Task 14 · **Jul 21:** Tasks 15 (stretch, skip if behind) + 16 · **Jul 22:** Task 17 (rehearsal). Task 15 is the only skippable task; never skip 17.

---

### Task 1: Scaffold, tooling, database container

**Files:**
- Create: Next.js app (repo root), `docker-compose.yml`, `db-init/01-extensions.sql`, `vitest.config.ts`, `.env.example`, `README.md`
- Modify: `.gitignore`, `package.json` (scripts)

**Interfaces:**
- Produces: running dev app; `DATABASE_URL` convention `postgres://postgres:postgres@localhost:5433/clubarchive`; `npm test` (vitest) works.

- [ ] **Step 1: Scaffold Next.js in the repo root** (repo already has `docs/` and `.git` — scaffold into a temp dir and move, so create-next-app doesn't refuse a non-empty dir)

```bash
npx create-next-app@latest club-archive-tmp --typescript --tailwind --app --src-dir --no-eslint --import-alias "@/*" --use-npm --turbopack
rsync -a club-archive-tmp/ ./ --exclude .git
rm -rf club-archive-tmp
npm install
```

- [ ] **Step 2: Add docker-compose for pgvector**

`docker-compose.yml`:
```yaml
services:
  db:
    image: pgvector/pgvector:pg17
    environment:
      POSTGRES_USER: postgres
      POSTGRES_PASSWORD: postgres
      POSTGRES_DB: clubarchive
    ports:
      - "5433:5432"
    volumes:
      - dbdata:/var/lib/postgresql/data
      - ./db-init:/docker-entrypoint-initdb.d
volumes:
  dbdata:
```

`db-init/01-extensions.sql`:
```sql
CREATE EXTENSION IF NOT EXISTS vector;
```

Run: `docker compose up -d db`, then verify:
```bash
docker compose exec db psql -U postgres -d clubarchive -c "SELECT extname FROM pg_extension WHERE extname = 'vector';"
```
Expected: one row, `vector`. (If the volume pre-existed, run the CREATE EXTENSION manually with the same `psql -c`.)

- [ ] **Step 3: Install deps and test tooling**

```bash
npm i drizzle-orm postgres zod ai @ai-sdk/openai @ai-sdk/openai-compatible @ai-sdk/anthropic node-ical
npm i -D drizzle-kit vitest @types/node tsx dotenv
```

`vitest.config.ts`:
```ts
import { defineConfig } from 'vitest/config'
import path from 'node:path'

export default defineConfig({
  test: {
    environment: 'node',
    setupFiles: ['./tests/setup.ts'],
    fileParallelism: false, // integration tests share one DB
  },
  resolve: { alias: { '@': path.resolve(__dirname, './src') } },
})
```

`tests/setup.ts`:
```ts
import { config } from 'dotenv'
config({ path: '.env' })
process.env.DATABASE_URL ??= 'postgres://postgres:postgres@localhost:5433/clubarchive'
process.env.LLM_PROVIDER ??= 'replay'
```

`package.json` scripts (add):
```json
"test": "vitest run",
"db:push": "drizzle-kit push",
"seed": "tsx scripts/seed.ts",
"golden": "tsx scripts/golden.ts",
"gen-synthetic": "tsx scripts/gen-synthetic.ts"
```

- [ ] **Step 4: Env + gitignore + README data note**

`.env.example`:
```bash
DATABASE_URL=postgres://postgres:postgres@localhost:5433/clubarchive
# raise | raise-session | openai | anthropic | replay (replay = fixtures only, no network)
LLM_PROVIDER=replay
# raise (preferred): admin-issued bearer key against the OpenAI-compatible endpoint
RAISE_BASE_URL=https://raise.sfeir.com/openai/v1
RAISE_API_KEY=
RAISE_MODEL=
# raise-session (fallback): SSO cookie replay — personal, expiring secret, never commit
RAISE_SESSION_COOKIE=
OPENAI_API_KEY=
OPENAI_MODEL=gpt-4.1-mini
ANTHROPIC_API_KEY=
ANTHROPIC_MODEL=claude-sonnet-4-5
# unset = notifier logs to console; set = posts card to Google Chat
CHAT_WEBHOOK_URL=
```

Append to `.gitignore`:
```
.env
seed/real-ai-club.json
```

`README.md` — replace with:
```markdown
# Club Archive

Archive auto-alimentée des clubs SFEIR (épisodes, intervenants, sujets).

## Dev
docker compose up -d db && npm run db:push && npm run seed && npm run dev

## Données & confidentialité
Objectif : créditer des contributions volontaires et partager la connaissance —
**pas** un outil d'évaluation. Pas de notes, classements ou statistiques par
personne. Toute personne nommée peut faire corriger/supprimer ses données sur
simple demande (suppression en cascade : embeddings, artefacts). Les participants
ne sont jamais listés nominativement. Aucune donnée personnelle réelle ne
transite par un fournisseur LLM autre que RAISE/Vertex (in-tenant, UE) ; le dev
sur clé personnelle utilise exclusivement des noms fictifs. Avant tout usage en
production sur données réelles : accord de l'organisateur du club + information
du club + consultation DPO (côté entreprise).
```

- [ ] **Step 5: Verify and commit**

Run: `npm run dev` → default Next.js page on `http://localhost:3000`. Run: `npm test` → "no test files found" exit 0 (or trivial pass).
```bash
git add -A && git commit -m "chore: scaffold Next.js app, pgvector compose, vitest, env conventions"
```

---

### Task 2: Database schema + client

**Files:**
- Create: `src/db/schema.ts`, `src/db/index.ts`
- Test: `tests/db.test.ts`

**Interfaces:**
- Produces: exported Drizzle tables `clubs, people, episodes, credits, topics, episodeTopics, artifacts, episodeEmbeddings`; `db` client; types `Episode = typeof episodes.$inferSelect` etc. `episodes.clubId` is **nullable** (drafts may lack a resolved club until review); `episodes.draftCredits` (jsonb `{name, role, suggestedPersonId}[]`) and `episodes.draftTopics` (text[]) hold extracted-but-unconfirmed values until approve.

- [ ] **Step 1: Write the failing smoke test**

`tests/db.test.ts`:
```ts
import { describe, it, expect, beforeAll } from 'vitest'
import { db } from '@/db'
import { clubs } from '@/db/schema'
import { eq } from 'drizzle-orm'

describe('db schema', () => {
  it('inserts and reads a club', async () => {
    await db.delete(clubs).where(eq(clubs.slug, 'smoke-test'))
    const [row] = await db
      .insert(clubs)
      .values({ slug: 'smoke-test', name: 'Smoke Test Club', isFictional: true })
      .returning()
    expect(row.id).toBeTruthy()
    expect(row.isFictional).toBe(true)
    await db.delete(clubs).where(eq(clubs.id, row.id))
  })
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run tests/db.test.ts`
Expected: FAIL — cannot resolve `@/db`.

- [ ] **Step 3: Implement schema and client**

`src/db/schema.ts`:
```ts
import {
  pgTable, uuid, text, integer, boolean, timestamp, jsonb, primaryKey, vector,
} from 'drizzle-orm/pg-core'

export const clubs = pgTable('clubs', {
  id: uuid('id').primaryKey().defaultRandom(),
  slug: text('slug').notNull().unique(),
  name: text('name').notNull(),
  tagline: text('tagline'),
  description: text('description'),
  scheduleNote: text('schedule_note'),
  isFictional: boolean('is_fictional').notNull().default(false),
})

export const people = pgTable('people', {
  id: uuid('id').primaryKey().defaultRandom(),
  displayName: text('display_name').notNull(),
  normalizedName: text('normalized_name').notNull().unique(),
  email: text('email'),
})

export type DraftCredit = { name: string; role: 'presenter' | 'co_presenter' | 'organizer'; suggestedPersonId: string | null }

export const episodes = pgTable('episodes', {
  id: uuid('id').primaryKey().defaultRandom(),
  clubId: uuid('club_id').references(() => clubs.id), // nullable: resolved at review
  episodeNumber: integer('episode_number'),
  title: text('title').notNull().default(''),
  date: timestamp('date', { withTimezone: true }), // nullable: manual for pasted prose
  format: text('format'),
  locationOnsite: text('location_onsite'),
  locationRemote: text('location_remote'),
  synopsisFr: text('synopsis_fr'),
  synopsisEn: text('synopsis_en'),
  keyTakeaways: text('key_takeaways').array().notNull().default([]),
  audienceLists: text('audience_lists').array().notNull().default([]),
  status: text('status', { enum: ['draft', 'published'] }).notNull().default('draft'),
  sourceKind: text('source_kind', { enum: ['invite', 'transcript', 'manual'] }).notNull().default('manual'),
  rawSource: text('raw_source'),
  draftCredits: jsonb('draft_credits').$type<DraftCredit[]>().notNull().default([]),
  draftTopics: text('draft_topics').array().notNull().default([]),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
})

export const credits = pgTable('credits', {
  episodeId: uuid('episode_id').notNull().references(() => episodes.id, { onDelete: 'cascade' }),
  personId: uuid('person_id').notNull().references(() => people.id, { onDelete: 'cascade' }),
  role: text('role', { enum: ['presenter', 'co_presenter', 'organizer'] }).notNull(),
}, (t) => [primaryKey({ columns: [t.episodeId, t.personId, t.role] })])

export const topics = pgTable('topics', {
  id: uuid('id').primaryKey().defaultRandom(),
  slug: text('slug').notNull().unique(),
  name: text('name').notNull(),
})

export const episodeTopics = pgTable('episode_topics', {
  episodeId: uuid('episode_id').notNull().references(() => episodes.id, { onDelete: 'cascade' }),
  topicId: uuid('topic_id').notNull().references(() => topics.id, { onDelete: 'cascade' }),
}, (t) => [primaryKey({ columns: [t.episodeId, t.topicId] })])

export const artifacts = pgTable('artifacts', {
  id: uuid('id').primaryKey().defaultRandom(),
  episodeId: uuid('episode_id').notNull().references(() => episodes.id, { onDelete: 'cascade' }),
  kind: text('kind', { enum: ['slides', 'repo', 'recording', 'other'] }).notNull(),
  url: text('url').notNull(),
  label: text('label'),
})

export const episodeEmbeddings = pgTable('episode_embeddings', {
  episodeId: uuid('episode_id').primaryKey().references(() => episodes.id, { onDelete: 'cascade' }),
  embedding: vector('embedding', { dimensions: 768 }).notNull(),
})

export type Club = typeof clubs.$inferSelect
export type Person = typeof people.$inferSelect
export type Episode = typeof episodes.$inferSelect
export type Credit = typeof credits.$inferSelect
export type Topic = typeof topics.$inferSelect
export type Artifact = typeof artifacts.$inferSelect
```

`src/db/index.ts`:
```ts
import { drizzle } from 'drizzle-orm/postgres-js'
import postgres from 'postgres'
import * as schema from './schema'

const client = postgres(process.env.DATABASE_URL ?? 'postgres://postgres:postgres@localhost:5433/clubarchive')
export const db = drizzle(client, { schema })
```

`drizzle.config.ts` (repo root):
```ts
import 'dotenv/config'
import { defineConfig } from 'drizzle-kit'

export default defineConfig({
  schema: './src/db/schema.ts',
  out: './drizzle',
  dialect: 'postgresql',
  dbCredentials: { url: process.env.DATABASE_URL ?? 'postgres://postgres:postgres@localhost:5433/clubarchive' },
})
```

- [ ] **Step 4: Push schema and run test**

Run: `npm run db:push` — accept. Then `npx vitest run tests/db.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add -A && git commit -m "feat: drizzle schema (clubs, people, episodes, credits, topics, artifacts, embeddings) + db client"
```

---

### Task 3: Name normalization and person matching

**Files:**
- Create: `src/lib/people.ts`
- Test: `tests/people.test.ts`

**Interfaces:**
- Produces: `normalizeName(name: string): string`; `bestPersonMatch(roster: {id: string; displayName: string}[], extractedName: string): {id: string; displayName: string} | null`. Used by Task 7 (ingest suggestions) and Task 9 (review picker pre-fill).

- [ ] **Step 1: Write the failing tests**

`tests/people.test.ts`:
```ts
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
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npx vitest run tests/people.test.ts` — Expected: FAIL (module not found).

- [ ] **Step 3: Implement**

`src/lib/people.ts`:
```ts
export function normalizeName(name: string): string {
  return name
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .replace(/[^a-z\s'-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

type RosterEntry = { id: string; displayName: string }

export function bestPersonMatch(roster: RosterEntry[], extractedName: string): RosterEntry | null {
  const target = normalizeName(extractedName)
  if (!target) return null
  const targetTokens = target.split(' ')
  const targetLast = targetTokens[targetTokens.length - 1]

  let best: { entry: RosterEntry; score: number } | null = null
  for (const entry of roster) {
    const cand = normalizeName(entry.displayName)
    const candTokens = cand.split(' ')
    const candLast = candTokens[candTokens.length - 1]
    let score = 0
    if (cand === target) score = 1
    else if (candLast === targetLast && candLast.length > 2) {
      // same last name; first-token initial match strengthens it
      const sameInitial = candTokens[0][0] === targetTokens[0][0]
      score = sameInitial ? 0.8 : 0.6
    }
    if (score > 0 && (!best || score > best.score)) best = { entry, score }
  }
  return best && best.score >= 0.6 ? best.entry : null
}
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `npx vitest run tests/people.test.ts` — Expected: 6 PASS.

- [ ] **Step 5: Commit**

```bash
git add -A && git commit -m "feat: name normalization and roster matching for person resolution"
```

---

### Task 4: Deterministic .ics parsing

**Files:**
- Create: `src/lib/ics.ts`, `tests/fixtures/invite.ics`
- Test: `tests/ics.test.ts`

**Interfaces:**
- Produces: `parseIcs(icsText: string): IcsFields` where `IcsFields = { start: Date | null; end: Date | null; location: string | null; organizerEmail: string | null; summary: string | null; description: string | null }`. Consumed by Task 7.

- [ ] **Step 1: Create the test fixture** (invented names/rooms; CET summer offset is the point)

`tests/fixtures/invite.ics`:
```
BEGIN:VCALENDAR
VERSION:2.0
PRODID:-//Test//Test//FR
BEGIN:VEVENT
UID:test-episode-7@example.com
DTSTAMP:20260701T090000Z
DTSTART;TZID=Europe/Paris:20260723T120000
DTEND;TZID=Europe/Paris:20260723T130000
SUMMARY:🥪 [Club Fiction] Épisode 7 : Sujet de test
DESCRIPTION:Présentation par Maxime Delcourt.
LOCATION:Luxembourg-6ième étage-Salle Test (12)
ORGANIZER;CN=Sacha Lemoine:mailto:lemoine.s@example.com
END:VEVENT
END:VCALENDAR
```

- [ ] **Step 2: Write the failing test**

`tests/ics.test.ts`:
```ts
import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { parseIcs } from '@/lib/ics'

const ics = readFileSync('tests/fixtures/invite.ics', 'utf8')

describe('parseIcs', () => {
  it('extracts start/end as correct UTC instants (Europe/Paris, UTC+2 in July)', () => {
    const f = parseIcs(ics)
    expect(f.start?.toISOString()).toBe('2026-07-23T10:00:00.000Z')
    expect(f.end?.toISOString()).toBe('2026-07-23T11:00:00.000Z')
  })
  it('extracts location, organizer email, summary, description', () => {
    const f = parseIcs(ics)
    expect(f.location).toContain('Salle Test')
    expect(f.organizerEmail).toBe('lemoine.s@example.com')
    expect(f.summary).toContain('Épisode 7')
    expect(f.description).toContain('Maxime Delcourt')
  })
  it('returns nulls for non-event input', () => {
    const f = parseIcs('BEGIN:VCALENDAR\nVERSION:2.0\nEND:VCALENDAR')
    expect(f.start).toBeNull()
    expect(f.location).toBeNull()
  })
})
```

- [ ] **Step 3: Run test to verify it fails**

Run: `npx vitest run tests/ics.test.ts` — Expected: FAIL (module not found).

- [ ] **Step 4: Implement**

`src/lib/ics.ts`:
```ts
import ical from 'node-ical'

export type IcsFields = {
  start: Date | null
  end: Date | null
  location: string | null
  organizerEmail: string | null
  summary: string | null
  description: string | null
}

const EMPTY: IcsFields = { start: null, end: null, location: null, organizerEmail: null, summary: null, description: null }

export function parseIcs(icsText: string): IcsFields {
  let parsed: ical.CalendarResponse
  try {
    parsed = ical.sync.parseICS(icsText)
  } catch {
    return EMPTY
  }
  const event = Object.values(parsed).find((c): c is ical.VEvent => (c as ical.VEvent).type === 'VEVENT')
  if (!event) return EMPTY

  const organizerRaw = typeof event.organizer === 'string' ? event.organizer : (event.organizer as { val?: string } | undefined)?.val
  const organizerEmail = organizerRaw?.replace(/^mailto:/i, '').trim() || null

  return {
    start: event.start ? new Date(event.start) : null,
    end: event.end ? new Date(event.end) : null,
    location: event.location?.toString().trim() || null,
    organizerEmail,
    summary: event.summary?.toString().trim() || null,
    description: event.description?.toString().trim() || null,
  }
}
```

- [ ] **Step 5: Run test to verify it passes**

Run: `npx vitest run tests/ics.test.ts` — Expected: PASS. (If the UTC assertion fails by exactly 2h, node-ical's timezone handling is off — check the `TZID` is being honored, do not "fix" by shifting dates manually.)

- [ ] **Step 6: Commit**

```bash
git add -A && git commit -m "feat: deterministic .ics parsing (dates/location/organizer never touch the LLM)"
```

---

### Task 5: LLM adapter with replay layer

**Files:**
- Create: `src/lib/llm.ts`
- Test: `tests/llm.test.ts`

**Interfaces:**
- Produces: `extractObject<T>(opts: { schema: z.ZodType<T>; system: string; input: string }): Promise<T>` — the ONLY way any code calls an LLM; `inputHash(text: string): string` (sha256 of trimmed text). Behavior: `LLM_PROVIDER=replay` → serve `fixtures/replay/<hash>.json` or throw; live providers → 45s timeout, auto-record successful results to `fixtures/replay/`, fall back to fixture on error/timeout.

- [ ] **Step 1: Write the failing tests** (replay behavior only — live calls are exercised by `npm run golden`, not unit tests)

`tests/llm.test.ts`:
```ts
import { describe, it, expect, beforeEach, vi } from 'vitest'
import { mkdirSync, writeFileSync, rmSync } from 'node:fs'
import path from 'node:path'
import { z } from 'zod'
import { extractObject, inputHash } from '@/lib/llm'

const schema = z.object({ title: z.string() })
const REPLAY_DIR = path.join(process.cwd(), 'fixtures', 'replay')

describe('extractObject in replay mode', () => {
  beforeEach(() => {
    vi.stubEnv('LLM_PROVIDER', 'replay')
    mkdirSync(REPLAY_DIR, { recursive: true })
  })

  it('serves a fixture keyed by input hash', async () => {
    const input = 'unit-test input téxt' // trimmed+hashed as-is
    const file = path.join(REPLAY_DIR, `${inputHash(input)}.json`)
    writeFileSync(file, JSON.stringify({ title: 'Fixture Title' }))
    const out = await extractObject({ schema, system: 'irrelevant', input })
    expect(out.title).toBe('Fixture Title')
    rmSync(file)
  })

  it('throws a clear error when no fixture exists', async () => {
    await expect(
      extractObject({ schema, system: 'irrelevant', input: 'no fixture for this' }),
    ).rejects.toThrow(/replay/i)
  })

  it('rejects a fixture that does not match the schema', async () => {
    const input = 'bad fixture input'
    const file = path.join(REPLAY_DIR, `${inputHash(input)}.json`)
    writeFileSync(file, JSON.stringify({ nope: 1 }))
    await expect(extractObject({ schema, system: 'x', input })).rejects.toThrow()
    rmSync(file)
  })
})
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npx vitest run tests/llm.test.ts` — Expected: FAIL (module not found).

- [ ] **Step 3: Implement**

`src/lib/llm.ts`:
```ts
import { createOpenAICompatible } from '@ai-sdk/openai-compatible'
import { createOpenAI } from '@ai-sdk/openai'
import { createAnthropic } from '@ai-sdk/anthropic'
import { generateObject } from 'ai'
import { createHash } from 'node:crypto'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import type { z } from 'zod'

const REPLAY_DIR = path.join(process.cwd(), 'fixtures', 'replay')

export function inputHash(text: string): string {
  return createHash('sha256').update(text.trim()).digest('hex')
}

function readReplay(hash: string): unknown | null {
  try {
    return JSON.parse(readFileSync(path.join(REPLAY_DIR, `${hash}.json`), 'utf8'))
  } catch {
    return null
  }
}

function writeReplay(hash: string, value: unknown): void {
  try {
    mkdirSync(REPLAY_DIR, { recursive: true })
    writeFileSync(path.join(REPLAY_DIR, `${hash}.json`), JSON.stringify(value, null, 2))
  } catch {
    // recording is best-effort; never break the pipeline over it
  }
}

function liveModel() {
  const provider = process.env.LLM_PROVIDER ?? 'replay'
  if (provider === 'raise') {
    return createOpenAICompatible({
      name: 'raise',
      baseURL: process.env.RAISE_BASE_URL!,
      apiKey: process.env.RAISE_API_KEY!,
    }).chatModel(process.env.RAISE_MODEL!)
  }
  if (provider === 'openai') {
    return createOpenAI({ apiKey: process.env.OPENAI_API_KEY! })(process.env.OPENAI_MODEL ?? 'gpt-4.1-mini')
  }
  if (provider === 'anthropic') {
    return createAnthropic({ apiKey: process.env.ANTHROPIC_API_KEY! })(process.env.ANTHROPIC_MODEL ?? 'claude-sonnet-4-5')
  }
  return null // 'replay'
}

export async function extractObject<T>(opts: {
  schema: z.ZodType<T>
  system: string
  input: string
}): Promise<T> {
  const hash = inputHash(opts.input)
  const model = liveModel()

  if (!model) {
    const cached = readReplay(hash)
    if (cached === null) {
      throw new Error(`LLM_PROVIDER=replay but no fixture at fixtures/replay/${hash}.json`)
    }
    return opts.schema.parse(cached)
  }

  try {
    const { object } = await generateObject({
      model,
      schema: opts.schema,
      system: opts.system,
      prompt: opts.input,
      abortSignal: AbortSignal.timeout(45_000),
    })
    writeReplay(hash, object) // auto-record: every live success becomes demo insurance
    return object
  } catch (err) {
    const cached = readReplay(hash) // wifi/API died mid-demo → replay known input
    if (cached !== null) return opts.schema.parse(cached)
    throw err
  }
}
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `npx vitest run tests/llm.test.ts` — Expected: 3 PASS.

- [ ] **Step 5: (BUILD ONLY IF the bearer key can't be obtained) `raise-session` mode**

Default to skipping this — the `raise` bearer path above and the personal-key fallback cover the demo. Build this only if the admin-issued key hasn't arrived and you've confirmed with the RAISE platform team that programmatic session use is acceptable (spec §3.1). It cannot reuse `createOpenAICompatible` (the cookie returns 401 on `/openai/v1/*`); it must target RAISE's bespoke `/v2` LangGraph chat endpoint, which is **not** OpenAI-compatible and has **no assumed structured-output support**. Approach:
  1. Discover the real endpoint: with the RAISE tab open and DevTools Network recording, send one message in the UI and capture the POST (URL, request body shape, streaming format). Do not guess — the obvious paths (`/v2/chat`, `/v2/conversations`, `/v2/messages`) all 404.
  2. Add a `raise-session` branch inside `extractObject` (not `liveModel`, since there's no AI SDK model object): build a prompt that appends "réponds UNIQUEMENT en JSON valide conforme à ce schéma: <zodToJsonSchema(schema)>", POST it with header `Cookie: ${process.env.RAISE_SESSION_COOKIE}`, read the streamed/aggregated text, extract the JSON block, `schema.parse` it, and retry once on parse failure with the parser error appended.
  3. Same replay recording/fallback as the other providers (write `fixtures/replay/<hash>.json` on success).
  4. Test only the JSON-extraction+validate+retry helper as a pure function against canned model text; never hit the live endpoint in a unit test.
  Keep `LLM_PROVIDER=replay` as the actual demo insurance regardless of whether this exists.

- [ ] **Step 6: Commit**

```bash
git add -A && git commit -m "feat: LLM adapter (raise/openai/anthropic/replay) with auto-recorded replay fixtures"
```

---

### Task 6: Extraction schemas, prompts, golden fixture + runner

**Files:**
- Create: `src/lib/schemas.ts`, `src/lib/prompts.ts`, `src/lib/extract.ts`, `fixtures/invite-golden.txt`, `fixtures/invite-golden.expected.json`, `scripts/golden.ts`
- Test: `tests/extract.test.ts` (replay-backed)

**Interfaces:**
- Produces: `inviteExtraction` / `transcriptExtraction` zod schemas and types `InviteExtraction` / `TranscriptExtraction`; `extractInvite(text: string, rosterNames: string[]): Promise<InviteExtraction>`; `extractTranscript(text: string, rosterNames: string[]): Promise<TranscriptExtraction>`. NO date/location fields exist in either schema (spec §3.1).

- [ ] **Step 1: Write schemas**

`src/lib/schemas.ts`:
```ts
import { z } from 'zod'

export const creditSchema = z.object({
  name: z.string().describe('Full name exactly as written; match against the known-people roster when clearly the same person'),
  role: z.enum(['presenter', 'co_presenter', 'organizer']),
})

export const inviteExtraction = z.object({
  club: z.string().describe('Club name as written in the announcement'),
  episodeNumber: z.number().int().nullable(),
  title: z.string().describe('Episode title without emojis or club prefix'),
  synopsisFr: z.string().describe('Clean French synopsis, 2-5 sentences, rewritten from the announcement'),
  synopsisEn: z.string().describe('English translation of the synopsis'),
  credits: z.array(creditSchema),
  topics: z.array(z.string()).describe('3-8 technical topics'),
  format: z.string().nullable().describe("e.g. 'midi' for a lunch session, else null"),
  audienceLists: z.array(z.string()).describe('Distribution list addresses the announcement was sent to; never individual people'),
})
export type InviteExtraction = z.infer<typeof inviteExtraction>

export const transcriptExtraction = z.object({
  title: z.string(),
  synopsisFr: z.string(),
  synopsisEn: z.string(),
  keyTakeaways: z.array(z.string()).describe('3-6 concrete takeaways, French'),
  credits: z.array(creditSchema),
  topics: z.array(z.string()),
})
export type TranscriptExtraction = z.infer<typeof transcriptExtraction>
```

`src/lib/prompts.ts`:
```ts
const shared = (rosterNames: string[]) => `
Tu travailles pour une archive interne des clubs techniques de l'entreprise.
Langue source : français (parfois désordonné). Réponds via le schéma JSON strict fourni.
Règles :
- N'invente RIEN. Champ inconnu → null ou tableau vide.
- N'extrais JAMAIS de dates, heures ou lieux (gérés hors LLM).
- Rôles : "organisateur/animateur du club" → organizer ; "présente/présentation de X" → presenter ; co-présentation → co_presenter.
- Personnes connues (si un nom extrait correspond clairement à l'une d'elles, utilise EXACTEMENT cette orthographe) :
${rosterNames.map((n) => `  - ${n}`).join('\n') || '  (aucune)'}
`

export function inviteSystem(rosterNames: string[]): string {
  return `${shared(rosterNames)}
Tâche : extraire les métadonnées d'un email d'annonce d'épisode de club
(structure typique : salutation → note de format → date → intro du présentateur
→ bloc "Au programme" → instructions de participation → signature du club).
synopsisFr = réécriture propre du "Au programme". synopsisEn = sa traduction.`
}

export function transcriptSystem(rosterNames: string[]): string {
  return `${shared(rosterNames)}
Tâche : à partir d'une transcription de réunion brute et désordonnée (qualité
notes automatiques), produire un titre, un synopsis propre (FR puis EN), des
points clés concrets, les crédits (qui présente, qui organise) et les sujets.`
}
```

`src/lib/extract.ts`:
```ts
import { extractObject } from './llm'
import { inviteExtraction, transcriptExtraction, type InviteExtraction, type TranscriptExtraction } from './schemas'
import { inviteSystem, transcriptSystem } from './prompts'

export function extractInvite(text: string, rosterNames: string[]): Promise<InviteExtraction> {
  return extractObject({ schema: inviteExtraction, system: inviteSystem(rosterNames), input: text })
}

export function extractTranscript(text: string, rosterNames: string[]): Promise<TranscriptExtraction> {
  return extractObject({ schema: transcriptExtraction, system: transcriptSystem(rosterNames), input: text })
}
```

- [ ] **Step 2: Author the golden fixture pair** (synthetic twin of the real Épisode 5 announcement — same structure/tone/emojis, ALL names and topics invented; per spec §5.1 this is authored here, not user-blocked)

`fixtures/invite-golden.txt`:
```
Salut à tous,

Pour ce cinquième rendez-vous, on passe au format midi 🥪 ! Prenez votre repas,
installez-vous confortablement, et venez découvrir un sujet ultra-concret né du terrain.

📅 Le rendez-vous : Jeudi 23 Juillet (12h00 - 13h00)

Pour cette session, on vous propose une présentation de Maxime Delcourt autour de
BrowserLink, LE protocole Web à suivre en 2026.

🛠 Au programme :
BrowserLink est une proposition de standard web, incubée depuis janvier 2026 par un
groupe communautaire du W3C, qui permet à une page web d'exposer ses fonctions
JavaScript comme des outils utilisables par des agents IA. Contrairement aux
protocoles classiques qui exigent un serveur backend, BrowserLink s'exécute côté
client dans le navigateur : la page elle-même devient le serveur.

🔥 Comment participer ?
L'invitation de calendrier arrive dans vos boîtes. Acceptez-la simplement pour
confirmer votre présence et bloquer votre pause déj tech ! 🥪

On se voit le jeudi 23 juillet ! 😉

L'équipe SFEIR LUX AI CLUB
Stay Local. Stay Tech. Stay SFEIR.

Organisateur : Sacha Lemoine
Invités : club.ia@example.com, equipe.demo@example.com
```

`fixtures/invite-golden.expected.json`:
```json
{
  "club": "SFEIR LUX AI CLUB",
  "episodeNumber": 5,
  "title": "BrowserLink, LE protocole Web à suivre en 2026",
  "synopsisFr": "<non-empty French, checked loosely>",
  "synopsisEn": "<non-empty English, checked loosely>",
  "credits": [
    { "name": "Maxime Delcourt", "role": "presenter" },
    { "name": "Sacha Lemoine", "role": "organizer" }
  ],
  "topics": ["BrowserLink", "agents IA", "standards Web", "W3C", "JavaScript"],
  "format": "midi",
  "audienceLists": ["club.ia@example.com", "equipe.demo@example.com"]
}
```

- [ ] **Step 3: Write the golden runner** (loose where LLM output legitimately varies, strict where it must not)

`scripts/golden.ts`:
```ts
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
```

- [ ] **Step 4: Write the replay-backed unit test** (proves extract wiring without network)

`tests/extract.test.ts`:
```ts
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
```

- [ ] **Step 5: Run tests, then run golden live once (if a personal key is configured)**

Run: `npx vitest run tests/extract.test.ts` — Expected: PASS.
Run (optional now, mandatory before demo): `LLM_PROVIDER=openai npm run golden` — Expected: `GOLDEN PASSED` (fixture text is 100% synthetic, so a personal key is fine here).

- [ ] **Step 6: Commit**

```bash
git add -A && git commit -m "feat: extraction schemas/prompts, synthetic golden fixture pair, golden runner"
```

---

### Task 7: `ingest()` service — text in, draft episode out

**Files:**
- Create: `src/lib/ingest.ts`
- Test: `tests/ingest.test.ts`

**Interfaces:**
- Consumes: `extractInvite/extractTranscript` (Task 6), `parseIcs` (Task 4), `bestPersonMatch/normalizeName` (Task 3), `db` + schema (Task 2).
- Produces: `ingest(input: IngestInput): Promise<string>` where `IngestInput = { kind: 'invite' | 'transcript'; text: string; icsRaw?: string }` — returns the created draft episode id. Never creates Club or Person rows (spec §5.1/§5.3): club is best-name-match pre-fill or null; extracted credits land in `episodes.draftCredits` with `suggestedPersonId`; topics land in `draftTopics`.

- [ ] **Step 1: Write the failing test**

`tests/ingest.test.ts`:
```ts
import { describe, it, expect, beforeAll } from 'vitest'
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import path from 'node:path'
import { db } from '@/db'
import { clubs, people, episodes } from '@/db/schema'
import { ingest } from '@/lib/ingest'
import { inputHash } from '@/lib/llm'
import { eq } from 'drizzle-orm'

describe('ingest (invite, replay-backed)', () => {
  let clubId = ''
  let personId = ''

  beforeAll(async () => {
    await db.delete(episodes)
    await db.delete(people)
    await db.delete(clubs)
    ;[{ id: clubId }] = await db.insert(clubs).values({ slug: 'sfeir-lux-ai-club', name: 'SFEIR LUX AI Club', isFictional: false }).returning({ id: clubs.id })
    ;[{ id: personId }] = await db.insert(people).values({ displayName: 'Maxime Delcourt', normalizedName: 'maxime delcourt' }).returning({ id: people.id })
    const input = readFileSync('fixtures/invite-golden.txt', 'utf8')
    const expected = JSON.parse(readFileSync('fixtures/invite-golden.expected.json', 'utf8'))
    expected.synopsisFr = 'Un synopsis de test en français, assez long pour être réaliste et vérifiable.'
    expected.synopsisEn = 'A test synopsis in English, long enough to be realistic and verifiable.'
    mkdirSync('fixtures/replay', { recursive: true })
    writeFileSync(path.join('fixtures/replay', `${inputHash(input)}.json`), JSON.stringify(expected))
  })

  it('creates a draft with club match, suggested person, draft credits/topics', async () => {
    const text = readFileSync('fixtures/invite-golden.txt', 'utf8')
    const id = await ingest({ kind: 'invite', text })
    const [ep] = await db.select().from(episodes).where(eq(episodes.id, id))
    expect(ep.status).toBe('draft')
    expect(ep.sourceKind).toBe('invite')
    expect(ep.clubId).toBe(clubId)              // matched by name, not created
    expect(ep.episodeNumber).toBe(5)
    expect(ep.date).toBeNull()                   // pasted prose: no LLM dates, human enters
    expect(ep.rawSource).toBe(text)
    expect(ep.draftCredits.find((c) => c.name === 'Maxime Delcourt')?.suggestedPersonId).toBe(personId)
    expect(ep.draftCredits.find((c) => c.name === 'Sacha Lemoine')?.suggestedPersonId).toBeNull()
    expect(ep.draftTopics.length).toBeGreaterThan(0)
    const allPeople = await db.select().from(people)
    expect(allPeople.length).toBe(1)             // ingest never mints Person rows
  })

  it('fills date/location from .ics when provided', async () => {
    const text = readFileSync('fixtures/invite-golden.txt', 'utf8')
    const icsRaw = readFileSync('tests/fixtures/invite.ics', 'utf8')
    const id = await ingest({ kind: 'invite', text, icsRaw })
    const [ep] = await db.select().from(episodes).where(eq(episodes.id, id))
    expect(ep.date?.toISOString()).toBe('2026-07-23T10:00:00.000Z')
    expect(ep.locationOnsite).toContain('Salle Test')
  })
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run tests/ingest.test.ts` — Expected: FAIL (module not found).

- [ ] **Step 3: Implement**

`src/lib/ingest.ts`:
```ts
import { db } from '@/db'
import { clubs, people, episodes, type DraftCredit } from '@/db/schema'
import { extractInvite, extractTranscript } from './extract'
import { parseIcs } from './ics'
import { bestPersonMatch, normalizeName } from './people'

export type IngestInput = { kind: 'invite' | 'transcript'; text: string; icsRaw?: string }

export async function ingest(input: IngestInput): Promise<string> {
  const roster = await db.select({ id: people.id, displayName: people.displayName }).from(people)
  const rosterNames = roster.map((p) => p.displayName)
  const allClubs = await db.select({ id: clubs.id, name: clubs.name }).from(clubs)

  const ics = input.icsRaw ? parseIcs(input.icsRaw) : null
  const prose = input.text.trim() || [ics?.summary, ics?.description].filter(Boolean).join('\n\n')

  const toDraftCredits = (credits: { name: string; role: DraftCredit['role'] }[]): DraftCredit[] =>
    credits.map((c) => ({ ...c, suggestedPersonId: bestPersonMatch(roster, c.name)?.id ?? null }))

  const matchClub = (name: string | null) => {
    if (!name) return null
    const target = normalizeName(name)
    return allClubs.find((c) => {
      const cn = normalizeName(c.name)
      return cn === target || cn.includes(target) || target.includes(cn)
    })?.id ?? null
  }

  const base = {
    status: 'draft' as const,
    sourceKind: input.kind,
    rawSource: input.text || input.icsRaw || '',
    date: ics?.start ?? null,
    locationOnsite: ics?.location ?? null,
  }

  if (input.kind === 'invite') {
    const x = await extractInvite(prose, rosterNames)
    const [row] = await db.insert(episodes).values({
      ...base,
      clubId: matchClub(x.club),
      episodeNumber: x.episodeNumber,
      title: x.title,
      format: x.format,
      synopsisFr: x.synopsisFr,
      synopsisEn: x.synopsisEn,
      audienceLists: x.audienceLists,
      draftCredits: toDraftCredits(x.credits),
      draftTopics: x.topics,
    }).returning({ id: episodes.id })
    return row.id
  }

  const x = await extractTranscript(prose, rosterNames)
  const [row] = await db.insert(episodes).values({
    ...base,
    clubId: null,
    title: x.title,
    synopsisFr: x.synopsisFr,
    synopsisEn: x.synopsisEn,
    keyTakeaways: x.keyTakeaways,
    draftCredits: toDraftCredits(x.credits),
    draftTopics: x.topics,
  }).returning({ id: episodes.id })
  return row.id
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run tests/ingest.test.ts` — Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add -A && git commit -m "feat: ingest service — invite/transcript text to draft episode, no entity minting"
```

---

### Task 8: Ingest page + server action

**Files:**
- Create: `src/app/ingest/page.tsx`, `src/app/actions.ts`
- Test: manual (browser) — this is UI + a thin action over the tested `ingest()`

**Interfaces:**
- Consumes: `ingest()` (Task 7).
- Produces: `ingestAction(formData: FormData): Promise<void>` (server action; fields: `kind` = `invite|transcript`, `text` = textarea, `file` = optional `.txt`/`.ics` upload) → `redirect('/review/<id>')`. Task 9 builds that review route; until then the redirect 404s — that's the expected boundary.

- [ ] **Step 1: Implement the action**

`src/app/actions.ts`:
```ts
'use server'

import { redirect } from 'next/navigation'
import { ingest } from '@/lib/ingest'

export async function ingestAction(formData: FormData): Promise<void> {
  const kind = formData.get('kind') === 'transcript' ? 'transcript' as const : 'invite' as const
  const text = String(formData.get('text') ?? '')
  const file = formData.get('file') as File | null

  let icsRaw: string | undefined
  let bodyText = text
  if (file && file.size > 0) {
    const content = await file.text() // .txt or .ics only — text, never binary (spec §4)
    if (file.name.toLowerCase().endsWith('.ics')) icsRaw = content
    else bodyText = bodyText ? `${bodyText}\n\n${content}` : content
  }
  if (!bodyText.trim() && !icsRaw) throw new Error('Aucun contenu fourni')

  const id = await ingest({ kind, text: bodyText, icsRaw })
  redirect(`/review/${id}`)
}
```

- [ ] **Step 2: Implement the page (functional structure only — taste pass comes next)**

`src/app/ingest/page.tsx`:
```tsx
import { ingestAction } from '@/app/actions'

export default function IngestPage() {
  return (
    <main className="mx-auto max-w-2xl p-8">
      <h1 className="text-2xl font-semibold">Ajouter un épisode</h1>
      <p className="mt-1 text-sm opacity-70">
        Collez une annonce d’épisode ou une transcription brute — l’IA prépare un brouillon, vous validez.
      </p>
      <form action={ingestAction} className="mt-6 space-y-4">
        <fieldset className="flex gap-6">
          <label className="flex items-center gap-2">
            <input type="radio" name="kind" value="invite" defaultChecked /> Annonce / invitation
          </label>
          <label className="flex items-center gap-2">
            <input type="radio" name="kind" value="transcript" /> Transcription
          </label>
        </fieldset>
        <textarea
          name="text"
          rows={14}
          placeholder="Collez le texte ici…"
          className="w-full rounded border p-3 font-mono text-sm"
        />
        <div>
          <label className="text-sm">ou fichier .txt / .ics : </label>
          <input type="file" name="file" accept=".txt,.ics" />
        </div>
        <button type="submit" className="rounded bg-black px-4 py-2 text-white">
          Générer le brouillon
        </button>
      </form>
    </main>
  )
}
```

- [ ] **Step 3: Manual verification (replay mode — no network)**

With `LLM_PROVIDER=replay` and the replay fixture from Task 7's test present: `npm run dev`, open `http://localhost:3000/ingest`, paste the exact contents of `fixtures/invite-golden.txt`, submit.
Expected: redirect to `/review/<uuid>` (404 until Task 9 — verify the draft row exists: `docker compose exec db psql -U postgres -d clubarchive -c "SELECT title, status FROM episodes ORDER BY created_at DESC LIMIT 1;"` shows the BrowserLink draft).

- [ ] **Step 4: Invoke the taste skill on this page**

Invoke the **taste** skill and restyle `/ingest` (and the form controls) under its direction. Keep the form field names/behavior identical.

- [ ] **Step 5: Commit**

```bash
git add -A && git commit -m "feat: ingest page + server action (paste / .txt / .ics)"
```

---

### Task 9: Review screen + approve/attach actions

**Files:**
- Create: `src/app/review/[id]/page.tsx`, `src/app/review/[id]/review-form.tsx` (client), `src/lib/format.ts`
- Modify: `src/app/actions.ts`
- Test: `tests/approve.test.ts` (action logic), manual for UI

**Interfaces:**
- Consumes: schema tables, `normalizeName` (Task 3), `notifyEpisodePublished` (added by Task 10 — Task 9 leaves a marked call site).
- Produces: `approveAction(payload: ApprovePayload): Promise<void>` and `attachAction(draftId: string, targetId: string): Promise<void>` in `src/app/actions.ts`; `slugify(s: string): string` and `formatEpisodeDate(d: Date | null): string` in `src/lib/format.ts`. `ApprovePayload` (exported from `actions.ts`):

```ts
export type ApprovePayload = {
  episodeId: string
  clubId: string                  // required at approve time (spec: club resolved by human)
  title: string
  episodeNumber: number | null
  dateIso: string | null          // human-entered; null allowed for drafts kept as draft
  format: string | null
  locationOnsite: string | null
  locationRemote: string | null
  synopsisFr: string | null
  synopsisEn: string | null
  keyTakeaways: string[]
  audienceLists: string[]
  credits: { personId?: string; newName?: string; role: 'presenter' | 'co_presenter' | 'organizer' }[]
  topics: string[]
  artifacts: { kind: 'slides' | 'repo' | 'recording' | 'other'; url: string; label: string | null }[]
}
```

- [ ] **Step 1: Implement `src/lib/format.ts`**

```ts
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
```

- [ ] **Step 2: Write the failing test for approve logic**

`tests/approve.test.ts`:
```ts
import { describe, it, expect, beforeAll } from 'vitest'
import { db } from '@/db'
import { clubs, people, episodes, credits, topics, episodeTopics } from '@/db/schema'
import { applyApprove } from '@/app/actions'
import { eq } from 'drizzle-orm'

describe('applyApprove', () => {
  let clubId = ''
  let existingPersonId = ''
  let draftId = ''

  beforeAll(async () => {
    await db.delete(episodes); await db.delete(people); await db.delete(topics); await db.delete(clubs)
    ;[{ id: clubId }] = await db.insert(clubs).values({ slug: 'c', name: 'Club Test', isFictional: true }).returning({ id: clubs.id })
    ;[{ id: existingPersonId }] = await db.insert(people).values({ displayName: 'Maxime Delcourt', normalizedName: 'maxime delcourt' }).returning({ id: people.id })
    ;[{ id: draftId }] = await db.insert(episodes).values({ title: 'Brouillon', status: 'draft', sourceKind: 'invite' }).returning({ id: episodes.id })
  })

  it('publishes, resolves credits (existing + new person), creates topics', async () => {
    await applyApprove({
      episodeId: draftId, clubId, title: 'Épisode publié', episodeNumber: 7,
      dateIso: '2026-07-23T10:00:00.000Z', format: 'midi',
      locationOnsite: 'Salle Test', locationRemote: null,
      synopsisFr: 'Résumé.', synopsisEn: 'Summary.', keyTakeaways: ['a'], audienceLists: [],
      credits: [
        { personId: existingPersonId, role: 'presenter' },
        { newName: 'Sacha Lemoine', role: 'organizer' },
      ],
      topics: ['Standards Web', 'JavaScript'],
      artifacts: [{ kind: 'repo', url: 'https://example.com/repo', label: null }],
    })
    const [ep] = await db.select().from(episodes).where(eq(episodes.id, draftId))
    expect(ep.status).toBe('published')
    expect(ep.clubId).toBe(clubId)
    expect(ep.draftCredits).toEqual([])
    const creditRows = await db.select().from(credits).where(eq(credits.episodeId, draftId))
    expect(creditRows.length).toBe(2)
    const allPeople = await db.select().from(people)
    expect(allPeople.length).toBe(2) // Sacha created exactly once
    const topicRows = await db.select().from(topics)
    expect(topicRows.map((t) => t.slug).sort()).toEqual(['javascript', 'standards-web'])
    const links = await db.select().from(episodeTopics).where(eq(episodeTopics.episodeId, draftId))
    expect(links.length).toBe(2)
  })
})
```

- [ ] **Step 3: Run test to verify it fails**

Run: `npx vitest run tests/approve.test.ts` — Expected: FAIL (`applyApprove` not exported).

- [ ] **Step 4: Implement actions** (append to `src/app/actions.ts`; `applyApprove` is the testable core, `approveAction` the thin server-action wrapper)

```ts
import { db } from '@/db'
import { episodes, people, credits, topics, episodeTopics, artifacts } from '@/db/schema'
import { normalizeName } from '@/lib/people'
import { slugify } from '@/lib/format'
import { eq, sql } from 'drizzle-orm'

// (keep the existing 'use server' + ingestAction at the top of the file)

export type ApprovePayload = { /* exactly as in the Interfaces block above */ }

export async function applyApprove(p: ApprovePayload): Promise<void> {
  // resolve credit people: existing id, or upsert-by-normalizedName for new names
  const resolved: { personId: string; role: ApprovePayload['credits'][number]['role'] }[] = []
  for (const c of p.credits) {
    if (c.personId) { resolved.push({ personId: c.personId, role: c.role }); continue }
    const name = c.newName?.trim()
    if (!name) continue
    const [person] = await db.insert(people)
      .values({ displayName: name, normalizedName: normalizeName(name) })
      .onConflictDoUpdate({ target: people.normalizedName, set: { displayName: sql`${people.displayName}` } })
      .returning({ id: people.id })
    resolved.push({ personId: person.id, role: c.role })
  }

  const topicIds: string[] = []
  for (const t of p.topics.map((s) => s.trim()).filter(Boolean)) {
    const [topic] = await db.insert(topics)
      .values({ name: t, slug: slugify(t) })
      .onConflictDoUpdate({ target: topics.slug, set: { name: sql`${topics.name}` } })
      .returning({ id: topics.id })
    topicIds.push(topic.id)
  }

  await db.update(episodes).set({
    clubId: p.clubId, title: p.title, episodeNumber: p.episodeNumber,
    date: p.dateIso ? new Date(p.dateIso) : null,
    format: p.format, locationOnsite: p.locationOnsite, locationRemote: p.locationRemote,
    synopsisFr: p.synopsisFr, synopsisEn: p.synopsisEn,
    keyTakeaways: p.keyTakeaways, audienceLists: p.audienceLists,
    status: 'published', draftCredits: [], draftTopics: [], updatedAt: new Date(),
  }).where(eq(episodes.id, p.episodeId))

  await db.delete(credits).where(eq(credits.episodeId, p.episodeId))
  if (resolved.length) await db.insert(credits).values(resolved.map((r) => ({ ...r, episodeId: p.episodeId })))
  await db.delete(episodeTopics).where(eq(episodeTopics.episodeId, p.episodeId))
  if (topicIds.length) await db.insert(episodeTopics).values(topicIds.map((topicId) => ({ topicId, episodeId: p.episodeId })))
  await db.delete(artifacts).where(eq(artifacts.episodeId, p.episodeId))
  if (p.artifacts.length) await db.insert(artifacts).values(p.artifacts.map((a) => ({ ...a, episodeId: p.episodeId })))

  // TASK-10 WIRES NOTIFIER HERE: await notifyEpisodePublished(p.episodeId)
}

export async function approveAction(payloadJson: string): Promise<void> {
  const p = JSON.parse(payloadJson) as ApprovePayload
  if (!p.clubId) throw new Error('Choisissez un club avant de publier')
  await applyApprove(p)
  redirect(`/episodes/${p.episodeId}`)
}

export async function attachAction(draftId: string, targetId: string): Promise<void> {
  const [draft] = await db.select().from(episodes).where(eq(episodes.id, draftId))
  const [target] = await db.select().from(episodes).where(eq(episodes.id, targetId))
  if (!draft || !target) throw new Error('Épisode introuvable')
  // fill-empty-only (spec §5.2): draft values land only where target has nothing
  await db.update(episodes).set({
    synopsisFr: target.synopsisFr ?? draft.synopsisFr,
    synopsisEn: target.synopsisEn ?? draft.synopsisEn,
    keyTakeaways: target.keyTakeaways.length ? target.keyTakeaways : draft.keyTakeaways,
    rawSource: target.rawSource ?? draft.rawSource,
    draftCredits: target.draftCredits.length ? target.draftCredits : draft.draftCredits,
    draftTopics: target.draftTopics.length ? target.draftTopics : draft.draftTopics,
    updatedAt: new Date(),
  }).where(eq(episodes.id, targetId))
  await db.delete(episodes).where(eq(episodes.id, draftId))
  redirect(`/review/${targetId}`)
}
```

- [ ] **Step 5: Run test to verify it passes**

Run: `npx vitest run tests/approve.test.ts` — Expected: PASS.

- [ ] **Step 6: Implement the review page (server) + form (client)**

`src/app/review/[id]/page.tsx`:
```tsx
import { notFound } from 'next/navigation'
import { db } from '@/db'
import { clubs, episodes, people } from '@/db/schema'
import { eq, ne, and } from 'drizzle-orm'
import { normalizeName } from '@/lib/people'
import { ReviewForm } from './review-form'

function titleSimilarity(a: string, b: string): number {
  const ta = new Set(normalizeName(a).split(' ')), tb = new Set(normalizeName(b).split(' '))
  let hits = 0
  for (const t of ta) if (t.length > 2 && tb.has(t)) hits++
  return hits
}

export default async function ReviewPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const [draft] = await db.select().from(episodes).where(eq(episodes.id, id))
  if (!draft) notFound()
  const allClubs = await db.select().from(clubs)
  const roster = await db.select().from(people)
  // attach candidates, pre-sorted by the ONLY matching heuristic allowed (spec §5.2):
  // title-token overlap, ties broken by recency
  const others = (await db.select().from(episodes).where(and(ne(episodes.id, id), ne(episodes.status, 'draft'))))
    .map((e) => ({ id: e.id, title: e.title, score: titleSimilarity(e.title, draft.title), createdAt: e.createdAt }))
    .sort((a, b) => b.score - a.score || b.createdAt.getTime() - a.createdAt.getTime())
  return <ReviewForm draft={draft} clubs={allClubs} roster={roster} attachCandidates={others} />
}
```

`src/app/review/[id]/review-form.tsx` — client component, two panes. Left: controlled inputs seeded from the draft (title, club select required, episodeNumber, `datetime-local` input for date — human-entered per spec, format, locations, synopses FR/EN textareas, takeaways list, audience lists, credit rows, topic chips input, artifact URL rows). Right: live preview rendering current state like the episode page. Credit row = `<select>` of roster with the `suggestedPersonId` pre-selected when set, plus option `➕ créer « {name} »` (value `new:{name}`), plus role `<select>`, plus remove button; "Ajouter un crédit" button appends an empty row. Attach dropdown (only when `draft.sourceKind === 'transcript'` and candidates exist) pre-selects `attachCandidates[0]` with a button calling `attachAction`. Submit buttons: **Publier** → `approveAction(JSON.stringify(payload))`. Build the payload exactly as `ApprovePayload`; convert the `datetime-local` value (interpreted as Europe/Luxembourg wall time) to ISO with `new Date(value).toISOString()` — acceptable because the dev/demo machine is in that timezone; do not overthink this in MVP. Write the full component (~150 lines); it is plain controlled-React with `useState`, no libraries.

- [ ] **Step 7: Manual verification**

`npm run dev` → `/ingest` → paste golden text (replay fixture present) → land on `/review/<id>`.
Expected: form pre-filled (title BrowserLink…, Maxime pre-matched in the person select, Sacha as `créer «Sacha Lemoine»`, topics as chips); pick club, enter date 2026-07-23 12:00, Publier → redirected to `/episodes/<id>` (404 until Task 12 — verify `status='published'` + 2 credit rows in psql as before).

- [ ] **Step 8: Invoke the taste skill on the review screen**

Invoke the **taste** skill for the two-pane layout: editing form left, live preview right; the preview should feel like a finished episode page. Keep all field names and the payload shape identical.

- [ ] **Step 9: Commit**

```bash
git add -A && git commit -m "feat: review screen with person picker, attach-to-episode, approve/publish"
```

---

### Task 10: Notifier (console / Google Chat webhook)

**Files:**
- Create: `src/lib/notifier.ts`
- Modify: `src/app/actions.ts` (wire into `applyApprove`), `.env.example` (add `APP_BASE_URL=http://localhost:3000`)
- Test: `tests/notifier.test.ts`

**Interfaces:**
- Produces: `buildEpisodeCard(e: { title: string; clubName: string | null; dateLabel: string; presenters: string[]; url: string }): object` (Google Chat cardsV2 payload) and `notifyEpisodePublished(episodeId: string): Promise<void>` — transport chosen by **presence of `CHAT_WEBHOOK_URL`** (spec §3.2), never NODE_ENV.

- [ ] **Step 1: Write the failing test**

`tests/notifier.test.ts`:
```ts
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
```

- [ ] **Step 2: Run test to verify it fails** — `npx vitest run tests/notifier.test.ts` → FAIL.

- [ ] **Step 3: Implement**

`src/lib/notifier.ts`:
```ts
import { db } from '@/db'
import { episodes, clubs, credits, people } from '@/db/schema'
import { eq } from 'drizzle-orm'
import { formatEpisodeDate } from './format'

export function buildEpisodeCard(e: {
  title: string; clubName: string | null; dateLabel: string; presenters: string[]; url: string
}) {
  return {
    text: `📚 Nouvel épisode dans l'archive : ${e.title}`,
    cardsV2: [{
      cardId: 'episode-published',
      card: {
        header: { title: `🎬 ${e.title}`, subtitle: e.clubName ?? '' },
        sections: [{
          widgets: [
            { decoratedText: { topLabel: 'Quand', text: e.dateLabel } },
            { decoratedText: { topLabel: 'Présenté par', text: e.presenters.join(', ') || '—' } },
            { buttonList: { buttons: [{ text: "Voir l'épisode", onClick: { openLink: { url: e.url } } }] } },
          ],
        }],
      },
    }],
  }
}

export async function notifyEpisodePublished(episodeId: string): Promise<void> {
  const [ep] = await db.select().from(episodes).where(eq(episodes.id, episodeId))
  if (!ep) return
  const [club] = ep.clubId ? await db.select().from(clubs).where(eq(clubs.id, ep.clubId)) : [null]
  const creditRows = await db.select({ name: people.displayName, role: credits.role })
    .from(credits).innerJoin(people, eq(credits.personId, people.id))
    .where(eq(credits.episodeId, episodeId))
  const card = buildEpisodeCard({
    title: ep.title,
    clubName: club?.name ?? null,
    dateLabel: formatEpisodeDate(ep.date),
    presenters: creditRows.filter((c) => c.role !== 'organizer').map((c) => c.name),
    url: `${process.env.APP_BASE_URL ?? 'http://localhost:3000'}/episodes/${ep.id}`,
  })
  const webhook = process.env.CHAT_WEBHOOK_URL // presence decides transport — spec §3.2
  if (!webhook) { console.log('[notifier] card:', JSON.stringify(card, null, 2)); return }
  try {
    await fetch(webhook, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json; charset=UTF-8' },
      body: JSON.stringify(card),
    })
  } catch (err) {
    console.error('[notifier] webhook failed (publish still succeeded):', err)
  }
}
```

In `applyApprove` (Task 9), replace the `// TASK-10 WIRES NOTIFIER HERE` comment with:
```ts
await notifyEpisodePublished(p.episodeId)
```
(and import `notifyEpisodePublished` at the top of `actions.ts`).

- [ ] **Step 4: Run all tests** — `npm test` → all PASS (approve test now logs a card to console; publish must not fail when the webhook env is unset).

- [ ] **Step 5: Commit**

```bash
git add -A && git commit -m "feat: Chat notifier (console/webhook by env presence), fired on publish"
```

---

### Task 11: Synthetic content generation + seed script

**Files:**
- Create: `scripts/gen-synthetic.ts`, `scripts/seed.ts`, `seed/real-ai-club.example.json`
- Output (committed): `seed/fictional/club.json`

**Interfaces:**
- Consumes: `extractObject` (Task 5 — reused for generation with a generation schema), db schema, `normalizeName`, `slugify`.
- Produces: `npm run seed` = idempotent wipe-and-reload; **seed JSON shape** (both fictional and real files):

```ts
type SeedFile = {
  club: { slug: string; name: string; tagline?: string; description?: string; scheduleNote?: string; isFictional: boolean }
  episodes: {
    episodeNumber: number | null; title: string; dateIso: string | null; format?: string | null
    locationOnsite?: string | null; locationRemote?: string | null
    synopsisFr?: string | null; synopsisEn?: string | null
    keyTakeaways?: string[]; audienceLists?: string[]
    credits: { name: string; role: 'presenter' | 'co_presenter' | 'organizer' }[]
    topics: string[]
    artifacts?: { kind: 'slides' | 'repo' | 'recording' | 'other'; url: string; label?: string | null }[]
    transcript?: string | null   // fictional club only — becomes rawSource, sourceKind 'transcript'
    status: 'draft' | 'published'
  }[]
}
```

- [ ] **Step 1: Write `scripts/gen-synthetic.ts`** (one-time script, run with a personal key — output is 100% invented, so this is allowed; commit the output so seeding never needs a live LLM)

```ts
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
```

Run: `LLM_PROVIDER=openai npm run gen-synthetic` (or anthropic). Expected: `seed/fictional/club.json` written with 7 episodes. Eyeball the transcripts — they should read like bad Gemini notes. Commit the file.

- [ ] **Step 2: Write `scripts/seed.ts`**

```ts
import 'dotenv/config'
import { existsSync, readFileSync } from 'node:fs'
import { db } from '../src/db'
import { clubs, people, episodes, credits, topics, episodeTopics, artifacts, episodeEmbeddings } from '../src/db/schema'
import { normalizeName } from '../src/lib/people'
import { slugify } from '../src/lib/format'

type SeedFile = { /* exactly the SeedFile type from the Interfaces block */ }

async function upsertPerson(name: string): Promise<string> {
  const normalized = normalizeName(name)
  const existing = await db.query.people.findFirst({ where: (p, { eq }) => eq(p.normalizedName, normalized) })
  if (existing) return existing.id
  const [row] = await db.insert(people).values({ displayName: name, normalizedName: normalized }).returning({ id: people.id })
  return row.id
}

async function loadFile(path: string) {
  const data = JSON.parse(readFileSync(path, 'utf8')) as SeedFile
  const [club] = await db.insert(clubs).values(data.club).returning({ id: clubs.id })
  for (const e of data.episodes) {
    const [ep] = await db.insert(episodes).values({
      clubId: club.id, episodeNumber: e.episodeNumber, title: e.title,
      date: e.dateIso ? new Date(e.dateIso) : null,
      format: e.format ?? null, locationOnsite: e.locationOnsite ?? null, locationRemote: e.locationRemote ?? null,
      synopsisFr: e.synopsisFr ?? null, synopsisEn: e.synopsisEn ?? null,
      keyTakeaways: e.keyTakeaways ?? [], audienceLists: e.audienceLists ?? [],
      status: e.status, sourceKind: e.transcript ? 'transcript' : 'manual',
      rawSource: e.transcript ?? null,
    }).returning({ id: episodes.id })
    for (const c of e.credits) {
      await db.insert(credits).values({ episodeId: ep.id, personId: await upsertPerson(c.name), role: c.role })
    }
    for (const t of e.topics) {
      const slug = slugify(t)
      const existing = await db.query.topics.findFirst({ where: (tt, { eq }) => eq(tt.slug, slug) })
      const topicId = existing?.id ?? (await db.insert(topics).values({ name: t, slug }).returning({ id: topics.id }))[0].id
      await db.insert(episodeTopics).values({ episodeId: ep.id, topicId })
    }
    for (const a of e.artifacts ?? []) {
      await db.insert(artifacts).values({ episodeId: ep.id, kind: a.kind, url: a.url, label: a.label ?? null })
    }
  }
  console.log(`seeded ${data.club.name} (${data.episodes.length} episodes)`)
}

async function main() {
  await db.delete(episodeEmbeddings); await db.delete(artifacts); await db.delete(episodeTopics)
  await db.delete(topics); await db.delete(credits); await db.delete(episodes)
  await db.delete(people); await db.delete(clubs)
  await loadFile('seed/fictional/club.json')
  if (existsSync('seed/real-ai-club.json')) await loadFile('seed/real-ai-club.json')
  else console.log('seed/real-ai-club.json absent — skipped (user-supplied, see seed/real-ai-club.example.json)')
  process.exit(0)
}
main()
```

- [ ] **Step 3: Write `seed/real-ai-club.example.json`** (shape template with OBVIOUSLY fake placeholders; the user copies it to `seed/real-ai-club.json` — git-ignored — and fills real metadata by hand)

```json
{
  "club": { "slug": "sfeir-lux-ai-club", "name": "SFEIR LUX AI Club", "tagline": "Stay Local. Stay Tech. Stay SFEIR.", "scheduleNote": "Hebdomadaire — mardi/jeudi", "isFictional": false },
  "episodes": [
    {
      "episodeNumber": 1, "title": "<REMPLACER: titre réel épisode 1>", "dateIso": "2026-06-11T10:00:00.000Z",
      "format": "midi", "locationOnsite": "<REMPLACER: salle>", "locationRemote": "Google Meet",
      "synopsisFr": "<REMPLACER ou laisser null>", "synopsisEn": null,
      "credits": [ { "name": "<REMPLACER: présentateur réel>", "role": "presenter" }, { "name": "<REMPLACER: organisateur>", "role": "organizer" } ],
      "topics": ["<REMPLACER>"], "status": "published"
    },
    {
      "episodeNumber": 6, "title": "Club Archive — l'archive qui se remplit toute seule", "dateIso": "2026-07-23T10:00:00.000Z",
      "format": "midi", "locationOnsite": null, "locationRemote": "Google Meet",
      "synopsisFr": "Démo de l'archive des clubs : de l'email d'annonce à la page d'épisode, automatiquement.", "synopsisEn": null,
      "credits": [ { "name": "Charaf Eddine Benerrazam", "role": "presenter" } ],
      "topics": ["LLM", "archives", "clubs"], "status": "published"
    }
  ]
}
```

- [ ] **Step 4: Run and verify**

Run: `npm run seed` → `seeded Club Cloud & Craft (7 episodes)` + skip message for the real file.
Run: `docker compose exec db psql -U postgres -d clubarchive -c "SELECT count(*) FROM episodes;"` → 7.

- [ ] **Step 5: Commit**

```bash
git add -A && git commit -m "feat: synthetic club generator + idempotent seed script + real-club template"
```

---

### Task 12: Browse pages (home, club, episode, person, topic)

**Files:**
- Create: `src/app/clubs/[slug]/page.tsx`, `src/app/episodes/[id]/page.tsx`, `src/app/people/[id]/page.tsx`, `src/app/topics/[slug]/page.tsx`
- Modify: `src/app/layout.tsx` (nav), `src/app/page.tsx` (home)
- Test: manual (browser), against seeded data

**Interfaces:**
- Consumes: db schema, `formatEpisodeDate` (Task 9). All list pages show **published episodes only**; drafts are reachable only via `/review/<id>`.
- Produces: routes `/`, `/clubs/[slug]`, `/episodes/[id]`, `/people/[id]`, `/topics/[slug]`. "Upcoming" = `date > now` (derived, spec §4).

- [ ] **Step 1: Layout + nav.** `layout.tsx`: header with site name («Club Archive»), links Accueil / Recherche / Ajouter (`/`, `/search`, `/ingest`). Keep default fonts for now.

- [ ] **Step 2: Home (`page.tsx`).** Server component: list clubs (name, tagline, episode count) + two rails: «À venir» (published, `date > now`, ascending) and «Derniers épisodes» (published, `date <= now`, descending, limit 8). Each episode card: title, club name, date via `formatEpisodeDate`, presenter names, topic chips.

- [ ] **Step 3: Club page.** Header (name, tagline, description, scheduleNote) + upcoming section + past episodes list (grouped by episodeNumber descending).

- [ ] **Step 4: Episode page — the IMDB-style centerpiece.** Query episode + club + credits (join people) + topics + artifacts; render: club link + «Épisode N» + upcoming/past badge, title, date (`formatEpisodeDate`) + format + locations; credits grouped: «Présenté par» (presenter/co_presenter, linking to person pages) and «Organisé par»; synopsis FR then EN (labeled FR/EN); «Points clés» bullets; topic chips linking to topic pages; artifact links; if `status === 'draft'` show a banner «Brouillon — réviser» linking to `/review/[id]`.

- [ ] **Step 5: Person page.** Name + credits grouped by role, each linking to episodes with club/date. Nothing else — no stats, no counts beyond the plain list (spec §8.5: no per-person statistics).

- [ ] **Step 6: Topic page.** Topic name + episodes carrying it.

- [ ] **Step 7: Manual verification.** `npm run seed && npm run dev` → browse all five routes with fictional-club data; every link resolves; dates render in French; no draft episodes appear in lists.

- [ ] **Step 8: Invoke the taste skill — the big pass.** Invoke the **taste** skill for the whole browse surface (layout, home, club, episode, person, topic). This is the demo's first impression; give the taste skill the framing: «internal IMDB for tech clubs, French UI, must look alive and loved, not like a CRUD admin». Episode page is the hero. Re-verify all routes after restyling.

- [ ] **Step 9: Commit**

```bash
git add -A && git commit -m "feat: browse pages (home, club, episode, person, topic) with taste pass"
```

---

### Task 13: Keyword search

**Files:**
- Create: `src/lib/search.ts`, `src/app/search/page.tsx`
- Test: `tests/search.test.ts`

**Interfaces:**
- Consumes: db schema.
- Produces: `searchEpisodes(q: string): Promise<{ id: string; title: string; clubName: string | null; date: Date | null; synopsisFr: string | null }[]>` — published only, matches title/synopses/takeaways/topic names/person names, case- and accent-insensitive via ILIKE + unaccent-free normalization (match on lowercased columns; acceptable at this corpus size).

- [ ] **Step 1: Write the failing test**

`tests/search.test.ts`:
```ts
import { describe, it, expect, beforeAll } from 'vitest'
import { db } from '@/db'
import { clubs, episodes } from '@/db/schema'
import { searchEpisodes } from '@/lib/search'

describe('searchEpisodes', () => {
  beforeAll(async () => {
    await db.delete(episodes); await db.delete(clubs)
    const [club] = await db.insert(clubs).values({ slug: 's', name: 'Club S', isFictional: true }).returning({ id: clubs.id })
    await db.insert(episodes).values([
      { clubId: club.id, title: 'Observabilité en pratique', synopsisFr: 'Traces et métriques.', status: 'published' },
      { clubId: club.id, title: 'Kubernetes du quotidien', synopsisEn: 'Everyday cluster operations.', status: 'published' },
      { clubId: club.id, title: 'Épisode secret', synopsisFr: 'Observabilité cachée.', status: 'draft' },
    ])
  })

  it('matches French title', async () => {
    const r = await searchEpisodes('observabilité')
    expect(r.map((e) => e.title)).toContain('Observabilité en pratique')
  })
  it('matches English synopsis', async () => {
    const r = await searchEpisodes('cluster')
    expect(r.map((e) => e.title)).toContain('Kubernetes du quotidien')
  })
  it('never returns drafts', async () => {
    const r = await searchEpisodes('observabilité')
    expect(r.map((e) => e.title)).not.toContain('Épisode secret')
  })
})
```

- [ ] **Step 2: Run to verify FAIL**, then **Step 3: Implement**

`src/lib/search.ts`:
```ts
import { db } from '@/db'
import { clubs, episodes, topics, episodeTopics, credits, people } from '@/db/schema'
import { and, eq, ilike, or, sql, desc } from 'drizzle-orm'

export async function searchEpisodes(q: string) {
  const needle = `%${q.trim()}%`
  if (!q.trim()) return []
  const rows = await db
    .selectDistinct({
      id: episodes.id, title: episodes.title, clubName: clubs.name,
      date: episodes.date, synopsisFr: episodes.synopsisFr,
    })
    .from(episodes)
    .leftJoin(clubs, eq(episodes.clubId, clubs.id))
    .leftJoin(episodeTopics, eq(episodeTopics.episodeId, episodes.id))
    .leftJoin(topics, eq(topics.id, episodeTopics.topicId))
    .leftJoin(credits, eq(credits.episodeId, episodes.id))
    .leftJoin(people, eq(people.id, credits.personId))
    .where(and(
      eq(episodes.status, 'published'),
      or(
        ilike(episodes.title, needle),
        ilike(episodes.synopsisFr, needle),
        ilike(episodes.synopsisEn, needle),
        sql`array_to_string(${episodes.keyTakeaways}, ' ') ILIKE ${needle}`,
        ilike(topics.name, needle),
        ilike(people.displayName, needle),
      ),
    ))
    .orderBy(desc(episodes.date))
  return rows
}
```

`src/app/search/page.tsx`: server component reading `searchParams` (`?q=`), a GET form with one input, results as episode cards (title → episode page, club, date, synopsis snippet). Include the empty state («Aucun épisode trouvé pour … — essayez un sujet ou un prénom»).

- [ ] **Step 4: Run tests** → PASS. Manual: `/search?q=observabilité` returns seeded fictional episodes.

- [ ] **Step 5: Invoke the taste skill** on the search page (input + result cards + empty state), consistent with Task 12's system.

- [ ] **Step 6: Commit**

```bash
git add -A && git commit -m "feat: keyword search across titles, synopses, takeaways, topics, people"
```

---

### Task 14: Streaming extraction UX ("the page fills itself in")

**Files:**
- Create: `src/app/api/extract/route.ts`, `src/app/ingest/ingest-form.tsx` (client)
- Modify: `src/lib/llm.ts` (export `chatModel`), `src/lib/ingest.ts` (split persist from extract), `src/app/ingest/page.tsx`, `src/app/actions.ts` (add `persistDraftAction`)
- Test: existing `tests/ingest.test.ts` must stay green; streaming path is manual-verified

**Interfaces:**
- Consumes: everything from Tasks 5–8.
- Produces: `chatModel()` exported from `llm.ts` (returns the live model or `null` in replay); `persistDraft(input: IngestInput, extraction: InviteExtraction | TranscriptExtraction): Promise<string>` in `ingest.ts` (persistence only, no LLM call — `ingest()` becomes `extract` + `persistDraft` and keeps its signature); `persistDraftAction(kind, text, icsRaw, extractionJson): Promise<void>` server action (validates with the matching zod schema, persists, redirects to review).

- [ ] **Step 1: Refactor** — split `ingest()` into `persistDraft(input, extraction)` + the extract call; rename `liveModel` → exported `chatModel`. Run `npx vitest run tests/ingest.test.ts` → still PASS. Commit (`refactor: split extraction from draft persistence`).

- [ ] **Step 2: Streaming route**

`src/app/api/extract/route.ts`:
```ts
import { streamObject } from 'ai'
import { chatModel, extractObject } from '@/lib/llm'
import { inviteExtraction, transcriptExtraction } from '@/lib/schemas'
import { inviteSystem, transcriptSystem } from '@/lib/prompts'
import { db } from '@/db'
import { people } from '@/db/schema'

export async function POST(req: Request) {
  const { kind, text } = (await req.json()) as { kind: 'invite' | 'transcript'; text: string }
  const roster = (await db.select({ n: people.displayName }).from(people)).map((r) => r.n)
  const schema = kind === 'invite' ? inviteExtraction : transcriptExtraction
  const system = kind === 'invite' ? inviteSystem(roster) : transcriptSystem(roster)

  const model = chatModel()
  if (!model) {
    // replay mode: no stream — return the full object; client handles JSON responses
    const object = await extractObject({ schema, system, input: text })
    return Response.json(object)
  }
  const result = streamObject({ model, schema, system, prompt: text })
  return result.toTextStreamResponse()
}
```

- [ ] **Step 3: Client form.** `ingest-form.tsx` (client): same fields as Task 8. On submit: POST `/api/extract`; if `content-type` is JSON (replay), set the full object at once; else consume the partial-object text stream (AI SDK `useObject` with `api: '/api/extract'`, or manual reader) and render fields into a right-hand preview pane **as they arrive** — title first, synopsis growing, credits appearing. When complete, show «Ouvrir la révision» which calls `persistDraftAction(kind, text, icsRaw, JSON.stringify(object))`. `page.tsx` becomes a thin server wrapper. **Escape hatch (spec §9.2):** if partial streaming is unstable by feature-freeze (day 6), replace the live-fields preview with staged status messages («Lecture… / Extraction… / Traduction… / Brouillon prêt») — never a frozen spinner. The `persistDraftAction` path must be identical in both variants.

- [ ] **Step 4: Manual verification** — replay mode: paste golden text → fields appear (at once) → review opens, draft identical to Task 8's. Live mode (if key present): fields visibly stream in. Run `npm test` → all green.

- [ ] **Step 5: Commit**

```bash
git add -A && git commit -m "feat: streaming extraction preview with replay-safe fallback"
```

---

### Task 15 (STRETCH — skip if behind schedule): Semantic search

**Files:**
- Create: `src/lib/embeddings.ts`
- Modify: `src/app/actions.ts` (embed on publish), `scripts/seed.ts` (embed after seeding), `src/lib/search.ts` + `src/app/search/page.tsx` (semantic section), `.env.example` (`OPENAI_EMBEDDING_MODEL=text-embedding-3-small`, `RAISE_EMBEDDING_MODEL=`)
- Test: `tests/embeddings.test.ts` (privacy gate only — no live embedding calls in tests)

**Interfaces:**
- Produces: `mayEmbed(provider: string, clubIsFictional: boolean): boolean` (pure, testable — the spec §6 privacy gate); `embedEpisode(episodeId: string): Promise<void>` (no-op unless gate passes); `semanticSearch(q: string): Promise<{ id: string; title: string; distance: number }[]>`.

- [ ] **Step 1: TDD the gate.** `tests/embeddings.test.ts`: `mayEmbed('raise', false)` → true; `mayEmbed('raise', true)` → true; `mayEmbed('openai', true)` → true; `mayEmbed('openai', false)` → **false**; `mayEmbed('replay', false)` → false. Run FAIL → implement → PASS.

```ts
export function mayEmbed(provider: string, clubIsFictional: boolean): boolean {
  if (provider === 'raise') return true
  if (provider === 'openai' || provider === 'anthropic') return clubIsFictional
  return false
}
```

- [ ] **Step 2: Implement `embedEpisode` + `semanticSearch`.** `embedEpisode`: load episode + club; return early unless `mayEmbed(process.env.LLM_PROVIDER ?? 'replay', club?.isFictional ?? false)`; embed `[title, synopsisFr, synopsisEn, keyTakeaways.join(' '), topics.join(' ')].join('\n')` with the provider's embedding model at **768 dimensions** (`embed` from `ai`; OpenAI: `dimensions: 768` option; RAISE: `RAISE_EMBEDDING_MODEL`); upsert into `episodeEmbeddings`. `semanticSearch`: embed the query (same gate — if the gate fails for the query, return `[]`), then `SELECT … ORDER BY embedding <=> $query LIMIT 5` via Drizzle `cosineDistance`. Wire: `applyApprove` calls `embedEpisode` after publish (try/catch — never block publishing); `scripts/seed.ts` embeds each seeded episode (the gate silently skips real-club rows on fallback providers). Search page gains a «Recherche sémantique» section under keyword results when semantic results exist.

- [ ] **Step 3: Verify.** `npm test` green. With a personal key: `npm run seed` embeds only the fictional club; a French query like «réduire la facture cloud» surfaces the FinOps episode even without keyword overlap — that's the demo moment.

- [ ] **Step 4: Commit** — `feat: privacy-gated semantic search (768-dim, brute-force cosine)`

---

### Task 16: Baseline migration + app Dockerfile (feature-freeze day)

**Files:**
- Create: `Dockerfile`, `.dockerignore`, `drizzle/0000_*.sql` (generated)
- Modify: `next.config.ts` (`output: 'standalone'`), `docker-compose.yml` (app service), `package.json` (`"db:migrate": "drizzle-kit migrate"`)

- [ ] **Step 1: Baseline migration.** Run `npx drizzle-kit generate` → `drizzle/0000_<name>.sql`. Edit it so the **first statement** is `CREATE EXTENSION IF NOT EXISTS vector;` (spec §4 — classic first-deploy failure otherwise). Verify from scratch: `docker compose down -v && docker compose up -d db && npm run db:migrate && npm run seed` → works.

- [ ] **Step 2: Dockerfile** (multi-stage, standalone output):

```dockerfile
FROM node:22-alpine AS deps
WORKDIR /app
COPY package*.json ./
RUN npm ci

FROM node:22-alpine AS build
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npm run build

FROM node:22-alpine
WORKDIR /app
ENV NODE_ENV=production
COPY --from=build /app/.next/standalone ./
COPY --from=build /app/.next/static ./.next/static
COPY --from=build /app/public ./public
COPY --from=build /app/fixtures ./fixtures
EXPOSE 3000
CMD ["node", "server.js"]
```

`.dockerignore`: `node_modules`, `.next`, `.env`, `seed/real-ai-club.json`.

- [ ] **Step 3: Compose app service** (added now, day 6 — NOT earlier):

```yaml
  app:
    build: .
    ports: ["3000:3000"]
    environment:
      DATABASE_URL: postgres://postgres:postgres@db:5432/clubarchive
      LLM_PROVIDER: ${LLM_PROVIDER:-replay}
      APP_BASE_URL: http://localhost:3000
    depends_on: [db]
```

- [ ] **Step 4: Verify** — `docker compose up --build app` → browse seeded archive at `localhost:3000`. The demo itself still runs `npm run dev` (streaming + hot fixes); the image is the "deployable from day one" story.

- [ ] **Step 5: Commit** — `chore: baseline migration (pgvector first), standalone Dockerfile, compose app service`

---

### Task 17: Demo prep (NEVER skip)

**Files:** `docs/demo-runbook.md` (create)

- [ ] **Step 1: Real data in.** User fills `seed/real-ai-club.json` (from the example template) with the ~5 real episodes + the 23 July demo session. `npm run seed` → archive shows the real AI Club including «this session is already in the archive».
- [ ] **Step 2: Golden, live.** `LLM_PROVIDER=<live> npm run golden` → GOLDEN PASSED. If RAISE key arrived: run once with `LLM_PROVIDER=raise` — this is also the sanctioned moment to run the REAL Épisode 5 email through `/ingest` (Guillaume's blessing required, spec §5.1).
- [ ] **Step 3: Record demo insurance.** Run the two rehearsed demo inputs (announcement text + messy transcript — synthetic unless on RAISE) once through `/ingest` with the live provider: auto-record writes their replay fixtures. Kill the network and repeat → the flow must still complete via replay. Commit the fixtures.
- [ ] **Step 4: Webhook.** Create the Chat webhook in the club space (or a test space), set `CHAT_WEBHOOK_URL`, publish a test episode, confirm the card lands. Delete the test episode, reseed.
- [ ] **Step 5: Write `docs/demo-runbook.md`:** the 8-minute arc (browse 2min → paste transcript for the session the room just attended → streaming draft → approve → card pings the space → search «qu'est-ce qu'on a couvert sur X ?» → one sentence on RAISE/Vertex + env-diff slide); the cut-first order if time runs short (semantic search → invite live demo → never the transcript beat or the Chat card); prepared answers (maintenance, GDPR — from spec §10); pre-flight checklist (db up, seeded, `npm test` green, golden green, webhook OK, replay fixtures verified, laptop timezone Europe/Luxembourg, screen recording as last-resort backup).
- [ ] **Step 6: Rehearse the full arc twice**, once with network, once without (replay). Tag: `git tag demo-2026-07-23 && git commit -am "docs: demo runbook"` (commit first if dirty).

---

## Plan self-review record

- **Spec coverage:** §3 stack/adapter/notifier → T1/T5/T10; §3.1 rules (no LLM datetimes, replay, no cookie client) → T4/T5/T6/T14; §4 data model incl. audienceLists, draftCredits, vector(768), URL-only artifacts → T2; §5.1 invite path + club-picker rule + golden twin → T6/T7/T9; §5.2 transcript + attach heuristic → T7/T9; §5.3 person resolution 3 layers → T3/T7/T9; §5.4 review two-pane → T9; §6 keyword + gated semantic → T13/T15; §7 seed (real+fictional) + golden + blocked-on-user list → T11/T17 + header table; §8 privacy rules → Global Constraints + README (T1) + T15 gate; §9 DoD → T14 (streaming/replay), T16 (compose), T17 (rehearsal); §10 conversations → header table; §11 exclusions → respected (no auth, no uploads, no kudos).
- **Known deliberate deviations:** none from the spec; `draftCredits`/`draftTopics` columns are the implementation of spec §5.1/§5.3 "review confirms before entities exist".
- **Type consistency spot-checks:** `DraftCredit` (T2) consumed by T7/T9; `ApprovePayload` defined once (T9); `IngestInput` (T7) reused by T14; `chatModel` export introduced where first needed (T14).

