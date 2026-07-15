# Enrich-Existing-Episode Primitive — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Let a pasted transcript enrich an *existing* episode (merge into its row) instead of always creating a new draft — so the seeded upcoming épisode #7 fills in live at the 23/07 demo instead of duplicating.

**Architecture:** `persistDraft` gains an optional `targetEpisodeId`; when present it merges the transcript extraction into the target row (facts untouched, prose overwritten, people/topics unioned via pure helpers in a new `src/lib/merge.ts`) and flips it back to `draft` for the human gate. Entry point is a button on eligible episode pages that deep-links `/ingest?episode=<id>` into a bound mode. Review/publish flow is untouched.

**Tech Stack:** Next.js App Router (⚠ forked version — see constraints), Drizzle ORM + Postgres 16, zod, Vitest.

**Spec:** `docs/superpowers/specs/2026-07-15-episode-lifecycle-design.md` **Part 1 only.** (Part 2, the invitation generator, is explicitly out of scope for this plan.)

## Global Constraints

- **This is NOT the Next.js you know** (see `AGENTS.md`): trust patterns in the existing repo code over training data; if a convention surprises you, read the guide in `node_modules/next/dist/docs/01-app/`. Known: page `params`/`searchParams` are **Promises — `await` them** (see `src/app/search/page.tsx:10`).
- **UI tasks MUST invoke the taste skill** (the user's frontend-design skill) and follow the design spec `docs/superpowers/specs/2026-07-14-club-archive-design.md` (law). Reuse the existing utility classes: `eyebrow`, `surface-card`, `btn-accent`, `btn-ghost`, `chip`, `accent-soft`, `field-label`, `text-input`.
- **UI copy is French**, « guillemets » style, no emojis.
- **Never commit real colleague names** in tests/fixtures — fictional names only (Sofia Marchetti, Farid Benali, Maxime Delcourt…). `seed/real-ai-club.json` stays gitignored.
- Tests run against the auto-created `clubarchive_test` DB (vitest globalSetup) with `LLM_PROVIDER=replay` forced — never point them at `clubarchive`.
- Postgres must be up: `docker compose up -d db` (port 5433).
- Anti-hallucination boundary is law: the merge must never touch `date`, `clubId`, `episodeNumber`, `format`, locations, `audienceLists`.
- Baseline suite is **29 passing tests** — it must never regress.
- **Existing `attachAction`** (`src/app/actions.ts:114`, review-time fill-empty-only merge of two drafts) stays untouched — it serves a different case (combining two accidental drafts). Do not "unify" it with this work.

---

### Task 1: `rawTranscript` column + migration

**Files:**
- Modify: `src/db/schema.ts:39` (episodes table)
- Create: `drizzle/0001_add_raw_transcript.sql` (generated — do not hand-write)

**Interfaces:**
- Consumes: existing `episodes` table.
- Produces: `episodes.rawTranscript: string | null` on the `Episode` type — Tasks 3–5 rely on it.

- [ ] **Step 1: Add the column to the schema**

In `src/db/schema.ts`, directly under the `rawSource` line:

```ts
  rawSource: text('raw_source'),
  // transcript attached later to an announced/manual episode (spec 2026-07-15 Part 1);
  // rawSource + sourceKind keep describing how the episode was BORN
  rawTranscript: text('raw_transcript'),
```

- [ ] **Step 2: Generate the migration**

Run: `npx drizzle-kit generate --name add_raw_transcript`
Expected: a new file `drizzle/0001_add_raw_transcript.sql` containing exactly one statement: `ALTER TABLE "episodes" ADD COLUMN "raw_transcript" text;`

- [ ] **Step 3: Apply to the app database**

Run: `docker compose up -d db && npm run db:migrate`
Expected: exits 0. (The test DB migrates itself in globalSetup.)

- [ ] **Step 4: Verify no regression**

Run: `npm test`
Expected: `Tests  29 passed (29)`

- [ ] **Step 5: Commit**

```bash
git add src/db/schema.ts drizzle/
git commit -m "feat: add episodes.raw_transcript column for enrich path"
```

---

### Task 2: Pure union helpers (`src/lib/merge.ts`)

**Files:**
- Create: `src/lib/merge.ts`
- Test: `tests/merge.test.ts`

**Interfaces:**
- Consumes: `normalizeName`, `bestPersonMatch` from `src/lib/people.ts`; `slugify` from `src/lib/format.ts`; `DraftCredit` from `src/db/schema.ts`.
- Produces (Task 3 imports these exact signatures):
  - `unionCredits(existing: DraftCredit[], incoming: {name: string; role: DraftCredit['role']; suggestedPersonId?: string | null}[], roster: {id: string; displayName: string}[]): DraftCredit[]`
  - `unionTopics(existing: string[], incoming: string[]): string[]`

- [ ] **Step 1: Write the failing tests**

Create `tests/merge.test.ts`:

```ts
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
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npx vitest run tests/merge.test.ts`
Expected: FAIL — `Cannot find module '@/lib/merge'` (or equivalent resolution error).

- [ ] **Step 3: Write the implementation**

Create `src/lib/merge.ts`:

```ts
import type { DraftCredit } from '@/db/schema'
import { bestPersonMatch, normalizeName } from './people'
import { slugify } from './format'

type RosterEntry = { id: string; displayName: string }
type IncomingCredit = { name: string; role: DraftCredit['role']; suggestedPersonId?: string | null }

/** Union credits by normalized name. Existing entries win (role + suggestion kept);
 *  new names keep their explicit suggestion or get one from the roster. */
export function unionCredits(
  existing: DraftCredit[],
  incoming: IncomingCredit[],
  roster: RosterEntry[],
): DraftCredit[] {
  const out = [...existing]
  const seen = new Set(existing.map((c) => normalizeName(c.name)))
  for (const c of incoming) {
    const key = normalizeName(c.name)
    if (!key || seen.has(key)) continue
    seen.add(key)
    out.push({
      name: c.name,
      role: c.role,
      suggestedPersonId: c.suggestedPersonId ?? bestPersonMatch(roster, c.name)?.id ?? null,
    })
  }
  return out
}

/** Union topic labels, deduped by slug. Existing labels win. */
export function unionTopics(existing: string[], incoming: string[]): string[] {
  const out = [...existing]
  const seen = new Set(existing.map(slugify))
  for (const t of incoming) {
    const key = slugify(t)
    if (!key || seen.has(key)) continue
    seen.add(key)
    out.push(t)
  }
  return out
}
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `npx vitest run tests/merge.test.ts`
Expected: 6 passed.

- [ ] **Step 5: Commit**

```bash
git add src/lib/merge.ts tests/merge.test.ts
git commit -m "feat: credit/topic union helpers for transcript merge"
```

---

### Task 3: `persistDraft` merges into a target episode

**Files:**
- Modify: `src/lib/ingest.ts`
- Test: `tests/enrich.test.ts` (new file)

**Interfaces:**
- Consumes: `unionCredits`/`unionTopics` from Task 2; `applyApprove` from `src/app/actions.ts` (existing, unchanged).
- Produces (Task 4 relies on this exact signature): `persistDraft(input: IngestInput, extraction: InviteExtraction | TranscriptExtraction, targetEpisodeId?: string): Promise<string>` — returns the target id when merging, throws `'Épisode cible introuvable'` on unknown target, throws on `kind !== 'transcript'` with a target.

- [ ] **Step 1: Write the failing tests**

Create `tests/enrich.test.ts`:

```ts
import { describe, it, expect, beforeAll } from 'vitest'
import { eq } from 'drizzle-orm'
import { db } from '@/db'
import { clubs, people, episodes, credits, topics, episodeTopics } from '@/db/schema'
import { persistDraft } from '@/lib/ingest'
import { applyApprove } from '@/app/actions'
import type { TranscriptExtraction, InviteExtraction } from '@/lib/schemas'

const transcriptX: TranscriptExtraction = {
  title: 'Titre deviné par le LLM',
  synopsisFr: 'Ce qui a vraiment été couvert pendant la session.',
  synopsisEn: 'What was actually covered during the session.',
  keyTakeaways: ['Premier point clé', 'Deuxième point clé'],
  credits: [
    { name: 'Sofia Marchetti', role: 'presenter' },
    { name: 'Farid Benali', role: 'co_presenter' },
  ],
  topics: ['structured outputs', 'Fiabilité LLM'],
}

const inviteX: InviteExtraction = {
  club: 'Club Cloud & Craft', episodeNumber: 8, title: 'Peu importe',
  synopsisFr: 'x', synopsisEn: 'x', credits: [], topics: [], format: null, audienceLists: [],
}

describe('persistDraft with targetEpisodeId (enrich)', () => {
  let clubId = ''
  let sofiaId = ''
  let episodeId = ''

  beforeAll(async () => {
    await db.delete(episodes)
    await db.delete(people)
    await db.delete(clubs)
    await db.delete(topics)
    ;[{ id: clubId }] = await db.insert(clubs)
      .values({ slug: 'cloud-craft', name: 'Club Cloud & Craft', isFictional: true })
      .returning({ id: clubs.id })
    ;[{ id: sofiaId }] = await db.insert(people)
      .values({ displayName: 'Sofia Marchetti', normalizedName: 'sofia marchetti' })
      .returning({ id: people.id })
    // a published, announced episode — the shape of seeded #7 on demo day
    ;[{ id: episodeId }] = await db.insert(episodes).values({
      clubId, episodeNumber: 7, title: 'Titre annoncé',
      date: new Date('2026-07-23T16:30:00Z'),
      synopsisFr: 'Ce qui était annoncé.', synopsisEn: 'What was announced.',
      status: 'published', sourceKind: 'manual', rawSource: 'email d’annonce',
    }).returning({ id: episodes.id })
    await db.insert(credits).values({ episodeId, personId: sofiaId, role: 'presenter' })
    const [{ id: topicId }] = await db.insert(topics)
      .values({ slug: 'structured-outputs', name: 'Structured Outputs' })
      .returning({ id: topics.id })
    await db.insert(episodeTopics).values({ episodeId, topicId })
  })

  it('merges into the target row — no new episode, facts untouched, prose overwritten', async () => {
    const id = await persistDraft({ kind: 'transcript', text: 'transcription brute' }, transcriptX, episodeId)
    expect(id).toBe(episodeId)
    const all = await db.select().from(episodes)
    expect(all).toHaveLength(1)

    const [ep] = all
    // facts: never touched
    expect(ep.clubId).toBe(clubId)
    expect(ep.episodeNumber).toBe(7)
    expect(ep.date?.toISOString()).toBe('2026-07-23T16:30:00.000Z')
    // announced title is canonical; prose fields overwritten
    expect(ep.title).toBe('Titre annoncé')
    expect(ep.synopsisFr).toBe(transcriptX.synopsisFr)
    expect(ep.synopsisEn).toBe(transcriptX.synopsisEn)
    expect(ep.keyTakeaways).toEqual(transcriptX.keyTakeaways)
    // provenance: birth untouched, transcript recorded
    expect(ep.rawSource).toBe('email d’annonce')
    expect(ep.rawTranscript).toBe('transcription brute')
    expect(ep.sourceKind).toBe('manual')
    // back through the human gate
    expect(ep.status).toBe('draft')
    // published credits folded back into draft state + new name appended
    expect(ep.draftCredits.find((c) => c.name === 'Sofia Marchetti')?.suggestedPersonId).toBe(sofiaId)
    expect(ep.draftCredits.find((c) => c.name === 'Farid Benali')?.suggestedPersonId).toBeNull()
    // topics: union, deduped by slug, existing label kept
    expect(ep.draftTopics).toEqual(['Structured Outputs', 'Fiabilité LLM'])
  })

  it('throws on unknown target and writes nothing', async () => {
    await expect(
      persistDraft({ kind: 'transcript', text: 'x' }, transcriptX, '00000000-0000-0000-0000-000000000000'),
    ).rejects.toThrow('introuvable')
    expect(await db.select().from(episodes)).toHaveLength(1)
  })

  it('rejects attaching an invite to an existing episode', async () => {
    await expect(
      persistDraft({ kind: 'invite', text: 'x' }, inviteX, episodeId),
    ).rejects.toThrow()
  })

  it('publish-after-enrich resolves the union credits and republishes (demo path)', async () => {
    const [ep] = await db.select().from(episodes).where(eq(episodes.id, episodeId))
    await applyApprove({
      episodeId, clubId, title: ep.title, episodeNumber: ep.episodeNumber,
      dateIso: ep.date!.toISOString(), format: null, locationOnsite: null, locationRemote: null,
      synopsisFr: ep.synopsisFr, synopsisEn: ep.synopsisEn,
      keyTakeaways: ep.keyTakeaways, audienceLists: [],
      credits: ep.draftCredits.map((c) =>
        c.suggestedPersonId
          ? { personId: c.suggestedPersonId, role: c.role }
          : { newName: c.name, role: c.role }),
      topics: ep.draftTopics, artifacts: [],
    })
    const [after] = await db.select().from(episodes).where(eq(episodes.id, episodeId))
    expect(after.status).toBe('published')
    const credRows = await db.select().from(credits).where(eq(credits.episodeId, episodeId))
    expect(credRows).toHaveLength(2)
  })

  it('still inserts a new row when no target is given (regression)', async () => {
    const id = await persistDraft({ kind: 'transcript', text: 'autre transcription' }, transcriptX)
    expect(id).not.toBe(episodeId)
    expect(await db.select().from(episodes)).toHaveLength(2)
  })

  it('fills the title when the target has none', async () => {
    const [{ id: bareId }] = await db.insert(episodes)
      .values({ clubId, status: 'draft', sourceKind: 'manual' }) // title defaults to ''
      .returning({ id: episodes.id })
    await persistDraft({ kind: 'transcript', text: 't' }, transcriptX, bareId)
    const [bare] = await db.select().from(episodes).where(eq(episodes.id, bareId))
    expect(bare.title).toBe(transcriptX.title)
  })
})
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npx vitest run tests/enrich.test.ts`
Expected: FAIL — first test gets a fresh id (`expect(id).toBe(episodeId)` fails) because `persistDraft` ignores the third argument.

- [ ] **Step 3: Implement the merge path**

In `src/lib/ingest.ts` — add imports at the top:

```ts
import { eq } from 'drizzle-orm'
import { clubs, people, episodes, credits, topics, episodeTopics, type DraftCredit } from '@/db/schema'
import { unionCredits, unionTopics } from './merge'
```

(The `clubs, people, episodes, type DraftCredit` import already exists — extend it with `credits, topics, episodeTopics`.)

Add the merge function and extend `persistDraft`:

```ts
/** Merge a transcript extraction into an existing episode (spec 2026-07-15 Part 1).
 *  Facts (date/club/number/format/locations/audience) are never touched; prose is
 *  overwritten — "what was covered" beats "what will be covered"; people/topics union. */
async function mergeTranscriptIntoEpisode(
  targetEpisodeId: string,
  input: IngestInput,
  x: TranscriptExtraction,
): Promise<string> {
  const [target] = await db.select().from(episodes).where(eq(episodes.id, targetEpisodeId))
  if (!target) throw new Error('Épisode cible introuvable')

  const roster = await db.select({ id: people.id, displayName: people.displayName }).from(people)
  // A published target keeps its people/topics in relation tables, not draft fields —
  // fold them back into draft state so re-review doesn't lose them.
  const creditRows: DraftCredit[] = await db
    .select({ name: people.displayName, role: credits.role, suggestedPersonId: credits.personId })
    .from(credits)
    .innerJoin(people, eq(people.id, credits.personId))
    .where(eq(credits.episodeId, targetEpisodeId))
  const topicRows = await db
    .select({ name: topics.name })
    .from(episodeTopics)
    .innerJoin(topics, eq(topics.id, episodeTopics.topicId))
    .where(eq(episodeTopics.episodeId, targetEpisodeId))

  const mergedCredits = unionCredits(
    unionCredits(creditRows, target.draftCredits, roster),
    x.credits,
    roster,
  )
  const mergedTopics = unionTopics(
    unionTopics(topicRows.map((t) => t.name), target.draftTopics),
    x.topics,
  )

  await db.update(episodes).set({
    title: target.title.trim() ? target.title : x.title,
    synopsisFr: x.synopsisFr.trim() ? x.synopsisFr : target.synopsisFr,
    synopsisEn: x.synopsisEn.trim() ? x.synopsisEn : target.synopsisEn,
    keyTakeaways: x.keyTakeaways.length ? x.keyTakeaways : target.keyTakeaways,
    draftCredits: mergedCredits,
    draftTopics: mergedTopics,
    rawTranscript: input.text,
    status: 'draft',
    updatedAt: new Date(),
  }).where(eq(episodes.id, targetEpisodeId))

  return targetEpisodeId
}
```

Change the `persistDraft` signature and add the guard at its very top (existing body stays as the no-target path):

```ts
export async function persistDraft(
  input: IngestInput,
  extraction: InviteExtraction | TranscriptExtraction,
  targetEpisodeId?: string,
): Promise<string> {
  if (targetEpisodeId) {
    if (input.kind !== 'transcript') {
      throw new Error('Seule une transcription peut être rattachée à un épisode existant')
    }
    return mergeTranscriptIntoEpisode(targetEpisodeId, input, extraction as TranscriptExtraction)
  }
  // ...existing body unchanged from here...
```

- [ ] **Step 4: Run the full suite**

Run: `npm test`
Expected: all pass — 29 baseline + 6 merge + 6 enrich = **41 passed**.

- [ ] **Step 5: Commit**

```bash
git add src/lib/ingest.ts tests/enrich.test.ts
git commit -m "feat: persistDraft merges transcript into existing episode"
```

---

### Task 4: Bound-mode UI — action param, ingest page, episode-page button

**⚠ UI task: invoke the taste skill before writing the JSX, and follow `docs/superpowers/specs/2026-07-14-club-archive-design.md`.**

**Files:**
- Modify: `src/app/actions.ts:33-43` (`persistDraftAction`)
- Modify: `src/app/ingest/page.tsx` (full rewrite shown below)
- Modify: `src/app/ingest/ingest-form.tsx` (target prop, banner, locked kind)
- Modify: `src/app/episodes/[id]/page.tsx` (entry button)

**Interfaces:**
- Consumes: `persistDraft(input, extraction, targetEpisodeId?)` from Task 3.
- Produces: `persistDraftAction(kind, text, icsRaw, extractionJson, targetEpisodeId?)`; `IngestForm` prop `target?: AttachTarget | null` with `export type AttachTarget = { id: string; label: string }`; URL contract `/ingest?episode=<uuid>` used by the episode page (and by the runbook in Task 5).

- [ ] **Step 1: Thread the param through the server action**

In `src/app/actions.ts`, replace `persistDraftAction` with:

```ts
/** Persist a client-streamed extraction as a draft (Task 14 streaming path).
 *  With targetEpisodeId: merge into that episode instead (spec 2026-07-15 Part 1). */
export async function persistDraftAction(
  kind: 'invite' | 'transcript',
  text: string,
  icsRaw: string | undefined,
  extractionJson: string,
  targetEpisodeId?: string,
): Promise<void> {
  const schema = kind === 'invite' ? inviteExtraction : transcriptExtraction
  const extraction = schema.parse(JSON.parse(extractionJson))
  const id = await persistDraft({ kind, text, icsRaw }, extraction, targetEpisodeId)
  redirect(`/review/${id}`)
}
```

- [ ] **Step 2: Bound mode on the ingest page**

Replace `src/app/ingest/page.tsx` with:

```tsx
import { eq } from 'drizzle-orm'
import { notFound } from 'next/navigation'
import { db } from '@/db'
import { episodes, clubs } from '@/db/schema'
import { formatDateShort } from '@/lib/format'
import { IngestForm, type AttachTarget } from './ingest-form'

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export default async function IngestPage({ searchParams }: {
  searchParams: Promise<{ episode?: string }>
}) {
  const { episode } = await searchParams

  let target: AttachTarget | null = null
  if (episode) {
    if (!UUID_RE.test(episode)) notFound()
    const [ep] = await db.select().from(episodes).where(eq(episodes.id, episode))
    if (!ep) notFound()
    const [club] = ep.clubId ? await db.select().from(clubs).where(eq(clubs.id, ep.clubId)) : [null]
    target = {
      id: ep.id,
      label: [
        ep.episodeNumber != null ? `Épisode ${ep.episodeNumber}` : null,
        ep.title || 'Sans titre',
        club?.name ?? null,
        formatDateShort(ep.date),
      ].filter(Boolean).join(' — '),
    }
  }

  return (
    <main className="mx-auto max-w-5xl px-5 py-14">
      <p className="eyebrow">{target ? 'Enrichir un épisode' : 'Nouveau brouillon'}</p>
      <h1 className="mt-2 font-display text-4xl font-bold tracking-tight text-fg">
        {target ? 'Ajouter la transcription' : 'Ajouter un épisode'}
      </h1>
      <p className="mt-3 max-w-xl text-muted">
        {target
          ? 'Collez la transcription de la session. L’IA complète la page existante — synopsis, points clés, crédits — et vous validez avant publication.'
          : 'Collez l’annonce d’un épisode ou une transcription brute. L’IA en prépare un brouillon structuré et bilingue ; vous le relisez et le validez avant publication.'}
      </p>
      <div className="mt-9">
        <IngestForm target={target} />
      </div>
    </main>
  )
}
```

- [ ] **Step 3: Target prop on the form — banner instead of type selector, id threaded to the action**

In `src/app/ingest/ingest-form.tsx`:

Add `LinkSimple` to the phosphor import (line 4-6):

```ts
import {
  EnvelopeSimple, Microphone, Paperclip, Sparkle, SpinnerGap, ArrowRight, Warning, LinkSimple,
} from '@phosphor-icons/react'
```

Add the exported type and change the component signature + initial kind (lines 22-23):

```tsx
export type AttachTarget = { id: string; label: string }

export function IngestForm({ target = null }: { target?: AttachTarget | null }) {
  const [kind, setKind] = useState<Kind>(target ? 'transcript' : 'invite')
```

Replace the `<fieldset className="mb-5">…</fieldset>` block (lines 105-111) with:

```tsx
        {target ? (
          <div className="mb-5 flex items-start gap-3 rounded-xl border border-accent-soft-border bg-accent-soft p-4">
            <LinkSimple weight="bold" className="mt-0.5 size-5 shrink-0 text-accent" />
            <div>
              <p className="text-sm font-medium text-accent-text">Rattachement à un épisode existant</p>
              <p className="mt-0.5 text-sm text-muted">{target.label}</p>
            </div>
          </div>
        ) : (
          <fieldset className="mb-5">
            <legend className="field-label">Type de source</legend>
            <div className="grid grid-cols-2 gap-3">
              <TypeCard active={kind === 'invite'} onClick={() => setKind('invite')} icon={<EnvelopeSimple weight="duotone" className="size-6 text-accent" />} title="Annonce / invitation" hint="Email ou .ics" />
              <TypeCard active={kind === 'transcript'} onClick={() => setKind('transcript')} icon={<Microphone weight="duotone" className="size-6 text-accent" />} title="Transcription" hint="Notes brutes" />
            </div>
          </fieldset>
        )}
```

In `openReview()` (line 94), thread the target id:

```ts
        await persistDraftAction(kind, text, icsRaw, JSON.stringify(obj), target?.id)
```

- [ ] **Step 4: Entry button on the episode page**

In `src/app/episodes/[id]/page.tsx`: add `Microphone` to the ssr icon import (lines 3-6):

```ts
import {
  CalendarBlank, MapPin, Monitor, PencilSimpleLine, ArrowRight,
  Presentation, GithubLogo, VideoCamera, LinkSimple, Microphone,
} from '@phosphor-icons/react/dist/ssr'
```

Directly after the meta `<div className="mt-4 flex flex-wrap gap-x-5 …">…</div>` block (ends line 90), insert:

```tsx
      {(ep.status === 'draft' || upcoming) && (
        <div className="mt-5">
          <Link href={`/ingest?episode=${ep.id}`} className="btn-ghost h-10 px-3.5 text-sm">
            <Microphone weight="bold" className="size-4 text-muted" />
            Ajouter la transcription
          </Link>
        </div>
      )}
```

- [ ] **Step 5: Type-check and test**

Run: `npm run build`
Expected: compiles with no type errors.
Run: `npm test`
Expected: 41 passed.

- [ ] **Step 6: Manual smoke via dev server**

Run: `docker compose up -d db && npm run seed && npm run dev`, then verify in the browser (preview tools if available):
1. Open an upcoming episode (home → « À venir ») → the « Ajouter la transcription » button is visible.
2. Click it → `/ingest?episode=…` shows the « Rattachement à… » banner, no type selector.
3. `/ingest` without param → unchanged (both type cards).
4. A past published episode shows no button.
5. `/ingest?episode=not-a-uuid` → 404.

- [ ] **Step 7: Commit**

```bash
git add src/app/actions.ts src/app/ingest/page.tsx src/app/ingest/ingest-form.tsx 'src/app/episodes/[id]/page.tsx'
git commit -m "feat: bound-mode ingest + episode-page entry for transcript enrich"
```

---

### Task 5: E2E demo choreography + runbook update

**Files:**
- Modify: `docs/demo-runbook.md` (demo-arc step 2 + review note)

**Interfaces:**
- Consumes: everything above; the URL contract `/ingest?episode=<id>`.
- Produces: verified demo path + runbook that matches it.

- [ ] **Step 1: Full E2E on the real flow (live provider)**

Requires the RAISE proxy running (`cd ../RAISE-LLM-CLIENT && npm run dev`, fresh session) and `.env` with `LLM_PROVIDER=raise`. If RAISE is unavailable, use a personal key (`LLM_PROVIDER=anthropic` or `openai`) — then **only fictional content**: run the flow on a Club Cloud & Craft episode instead, never the real club.

1. `npm run seed && npm run dev`
2. Home → « À venir » → épisode 7 → « Ajouter la transcription »
3. Paste a short French transcript (any rehearsal text; fictional names if on a personal key) → « Générer le brouillon » → draft preview fills
4. « Ouvrir la révision » → confirm the form is **pre-filled with the episode's existing club, number, and date** (nothing to re-enter), credits show the union
5. « Publier » → lands on the same episode page, now enriched
6. **Home shows exactly one épisode 7** — this is the assertion that motivated the whole feature
7. Console shows the Chat card JSON (webhook transport if `CHAT_WEBHOOK_URL` is set)

- [ ] **Step 2: Update the runbook's demo arc**

In `docs/demo-runbook.md`, replace step 2 of « L'arc démo (8 minutes — segments 3 et 6 de la session) »:

```markdown
2. **Coller la transcription (1 min).** Depuis la page de l'épisode 7 (« À venir »)
   → **« Ajouter la transcription »** → bannière « Rattachement à : Épisode 7 » →
   coller la transcription (rehearsée) de la session que la salle vient de vivre.
   *(Le beat : la page plantée au segment 3 va se remplir sous leurs yeux.)*
```

And in step 4 (« Réviser & publier »), replace « choisir le club, entrer la date » with:

```markdown
   (club, numéro et date déjà pré-remplis — l'épisode existait), vérifier le person
   picker (le présentateur est pré-matché, un nouveau nom propose « créer »)
```

- [ ] **Step 3: Final full verification**

Run: `npm test && npm run build`
Expected: 41 passed, clean build.
Then re-seed so the DB is demo-clean: `npm run seed`.

- [ ] **Step 4: Commit**

```bash
git add docs/demo-runbook.md
git commit -m "docs: demo arc starts transcript enrich from the episode page"
```

---

## Post-plan reminders (for the human, not the implementer)

- Record the **two demo replay fixtures** only AFTER this plan lands (the transcript fixture must be recorded through the bound flow — same input text = same hash, but rehearse the real path).
- The review screen's existing « Rattacher à un épisode existant ? » box (`attachAction`) still exists for unbound drafts — unchanged by design.
- Deck rework and Wall-#2 receipts are tracked separately (task list).
