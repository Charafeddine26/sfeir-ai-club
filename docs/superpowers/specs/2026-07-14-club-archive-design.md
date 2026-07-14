# Club Archive — MVP Design Spec

**Date:** 2026-07-14 · **Demo target:** Thursday 23 July 2026 (SFEIR LUX AI Club episode, slot to be confirmed with the organizer) · **Status:** approved by Charafeddine 2026-07-14

> ⚠️ This document contains real colleague names. Share it only with company-approved tools (RAISE / Vertex in-tenant) or humans.

## 1. Context and goal

SFEIR runs weekly internal clubs (first target: SFEIR LUX AI Club). Each episode a host presents AI news, a project or concept, sometimes a hands-on atelier — on-site + Google Meet. That knowledge currently evaporates: recordings go unwatched, Gemini meeting notes are poor (especially in French), presenters get no durable credit, topics repeat.

We are building an internal, self-updating archive ("IMDB for our clubs" — analogy used once in the pitch, never as the product name): a browsable web app of Clubs / Episodes / People / Topics, fed by an LLM enrichment pipeline that turns announcement emails / calendar invites and meeting transcripts into clean, structured, bilingual (FR + EN) episode pages. Every generated page is a draft until a human approves.

The builder is an intern aiming to demo this at a club episode on ~23 July 2026. The demo arc **is** the product scope:

> Browse a seeded, alive-looking archive → paste an announcement email or messy French transcript → structured bilingual draft appears in <60s → human reviews/approves → page publishes and a card fires to Google Chat.

Nothing off that path is in the MVP.

Original planning brief (superseded by this spec where they differ): `~/Downloads/club-archive-brief.md`. Six-agent critique + Google/GCP fact-check that shaped this spec: [`docs/plan-review-2026-07-14.json`](../../plan-review-2026-07-14.json).

## 2. Decisions log

| # | Decision | Choice | Rationale |
|---|----------|--------|-----------|
| D1 | Demo date | ~Thu 23 July 2026 (9 days) | Épisode 5 (16 July) already has a presenter; asking for its stage steals it. Attend the 16th as recon. |
| D2 | Seed data | Real AI Club (metadata only, hand-typed) + one clearly-fictional second club | Recognition is the emotional payload of the demo; fictional club proves multi-club generality. |
| D3 | LLM provider | RAISE-primary, personal-key fallback | RAISE (company LiteLLM gateway, `raise.sfeir.com`) routes to in-tenant Vertex in `europe-west1` — dissolves the privacy blocker and is the better career story. API keys are admin-gated (`/v2/api-keys` → 403), so a sanctioned key must be requested from the platform team; the fallback keeps the demo alive if it doesn't land. |
| D4 | Stack | Next.js App Router + TS + Tailwind, Postgres + pgvector, Drizzle | Forks in the brief closed: Drizzle over Prisma (native pgvector: `vector()` columns, `cosineDistance`); Next.js full-stack over FastAPI+React (solo builder, one deployable). |
| D5 | Adapters | Vercel AI SDK `generateObject` is the entire LLM adapter; IngestSource/AuthProvider interfaces deleted | Only the LLM seam is real. Ingestion is a plain `ingest(text, sourceMeta)` service function; the demo needs no real auth. |
| D6 | Ratings | No star ratings on colleagues, ever. No rankings, leaderboards, or per-person activity stats | Social/HR landmine. Kudos/bookmarks also **deferred out of MVP** (empty counters read as a ghost town). |

## 3. Architecture

```
┌─────────────────────────────── Next.js (App Router, TS) ───────────────────────────────┐
│  Browse pages: Home · Club · Episode · Person · Topic · Search                          │
│  Review screen: form (left) + live episode-page preview (right) → Approve = publish    │
│  Ingest: paste / .txt / .ics upload → ingest(text, sourceMeta)                          │
│           ├── .ics → node-ical (deterministic: dates, location, organizer)             │
│           └── prose → LLM extraction (generateObject + zod strict schema)              │
│  Services: llm.ts (provider by env) · notifier.ts (console | Chat webhook) · search.ts │
└──────────────┬──────────────────────────────────────────────────────────────────────────┘
               │ Drizzle
        Postgres + pgvector (docker-compose)
```

- **Local dev:** `docker compose up` runs Postgres+pgvector only; the app runs `next dev`. The app's Dockerfile is a day-6 task (after feature freeze), not day 1.
- **Prod design assumption (not provisioned during MVP week):** Cloud Run + Cloud SQL Postgres (pgvector confirmed supported). Design for it — stateless app, env-only config, `timestamptz`, no local-disk writes — but spend zero MVP days deploying.
- **Config:** env vars only; no secrets in code. `.env.example` committed.

### 3.1 LLM / embeddings adapter (`src/lib/llm.ts`)

One provider-agnostic module using **Vercel AI SDK** `generateObject` (chat) + `embed` (embeddings), with zod schemas. Provider chosen by env:

| `LLM_PROVIDER` | Transport | Data policy |
|---|---|---|
| `raise` (target, preferred) | OpenAI-compatible client against **`RAISE_BASE_URL=https://raise.sfeir.com/openai/v1`** with `RAISE_API_KEY` as a **bearer** token. Confirmed live: `/openai/v1/chat/completions` + `/openai/v1/models` exist; RAISE is LiteLLM-backed and routes to in-tenant Vertex (e.g. `vertex_ai/claude-sonnet-4@20250514`, `vertex_location: europe-west1`) + Vertex embedding models. The key is **admin-gated** (`/v2/api-keys` → 403 `api_key:read`) — request it from the RAISE platform team. Drops into the AI SDK unchanged; structured output intact. | Real company text and real names allowed (in-tenant, EU region). |
| `raise-session` (permitted fallback — see rule below) | Replays the browser **SSO session cookie** (`RAISE_SESSION_COOKIE`) against RAISE's bespoke `/v2/` LangGraph chat API. **Confirmed: the cookie does NOT authenticate `/openai/v1/*` (401 "Missing Authorization header") — so this mode cannot use the clean OpenAI surface.** Requires a hand-rolled adapter over the `/v2` endpoint (discovered at build time), prompt-based JSON + zod validate/retry (no native structured output assumed), and tolerance for cookie expiry. | Same in-tenant/EU routing as `raise`, so real data is permissible; but treat the cookie as a personal secret and confirm acceptable-use with the platform team. |
| `openai` / `anthropic` (personal-key fallback) | Personal API key. | **Fabricated names and synthetic text only. No real personal data, ever.** |

Rules:
- All extraction calls use structured output (strict zod schema); the model never free-texts into the DB.
- The LLM **never emits datetimes or locations, period** — they are not in any LLM schema. `.ics` input → node-ical fills them deterministically; pasted prose input → the human enters date/location in the review screen (pre-filled only from `.ics` when available). The LLM only sees prose (email body / SUMMARY / DESCRIPTION / transcript) and returns title, synopses, takeaways, credits, topics, audience lists.
- **Replay layer (demo insurance):** `llm.ts` supports committed fixture JSON keyed by SHA-256 of the input text. Used as the provider when `LLM_PROVIDER=replay` (offline dev), and as automatic fallback when a live call errors or exceeds ~45s for a known input hash.
- **RAISE session-cookie replay (`raise-session`) is permitted** (owner decision, 2026-07-14, overriding the earlier prohibition) as a fallback when the admin-issued bearer key is unavailable. Constraints, because the empirical facts make it strictly worse than the bearer key: (a) it cannot use the OpenAI-compatible endpoint (cookie → 401 there), only the bespoke `/v2` LangGraph API; (b) the cookie is a personal, expiring secret — env-only (`RAISE_SESSION_COOKIE`), never committed, and it will break when the SSO session rotates, so it is unsuitable as the sole path for a live demo without a rehearsed refresh; (c) structured output is not guaranteed on that endpoint — the adapter must prompt for JSON and validate/retry with zod; (d) confirm with the RAISE platform team that programmatic session use is acceptable before relying on it. Prefer the bearer key whenever it can be obtained; keep `replay` fixtures as the actual demo insurance regardless.
- If Vertex is ever called directly (post-MVP), use an EU regional endpoint (`europe-west1`), never the global endpoint.

### 3.2 Notifier (`src/lib/notifier.ts`)

One function `notifyEpisodePublished(episode)`. Transport is selected by **presence of `CHAT_WEBHOOK_URL`** (never by NODE_ENV — the demo runs on `npm run dev` and must fire a real card): unset → console log of the card payload; set → HTTP POST of a cardsV2 card to that Google Chat incoming-webhook URL (no OAuth). Known constraints: webhook creation requires the org admin setting to be on; 1 QPS per space; the URL is a bearer secret (env only, never committed).

## 4. Data model (Drizzle / Postgres)

- **Club** — id, slug, name, tagline, description, scheduleNote (e.g. "weekly Tue/Thu, midi"), isFictional (bool, for the synthetic seed club).
- **Episode** — id, clubId, episodeNumber, title, date (`timestamptz`, rendered in Europe/Luxembourg), format (e.g. "midi"), locationOnsite, locationRemote (Meet), synopsisFr, synopsisEn, keyTakeaways (string[]), audienceLists (string[] — distribution-list names from the invite, e.g. `sfeir.lux@`; never individual people), status (`draft` | `published`), sourceKind (`invite` | `transcript` | `manual`), rawSource (text — the pasted email/transcript, for provenance + future re-enrichment), createdAt/updatedAt. **Derived display state:** upcoming (date in future) vs completed — computed, not stored.
- **Person** — id, displayName, normalizedName (lowercase, accents stripped — unique key for matching), email (nullable). No Google identity binding in MVP.
- **Credit** — episodeId, personId, role (`presenter` | `co_presenter` | `organizer`).
- **Topic** — id, name, slug; **EpisodeTopic** join.
- **Artifact** — id, episodeId, kind (`slides` | `repo` | `recording` | `other`), url, label. **URLs only — no binary uploads anywhere in the MVP.** Transcripts/emails live in `Episode.rawSource`, not as files.
- **EpisodeEmbedding** (stretch) — episodeId, embedding `vector(768)`; one embedding per episode over `title + synopsisFr + synopsisEn + takeaways + topics`. Dimension is fixed at 768: both Vertex `gemini-embedding` models (via RAISE) and OpenAI `text-embedding-3-*` support an output-dimension parameter — configure whichever provider to emit 768. Switching embedding providers requires wiping and recomputing all embeddings (reseed).

Deliberately absent (deferred or banned): `Club.members`, `Episode.attendees` (aggregate count maybe later; named attendees opt-in only, never extracted from transcripts), kudos, bookmarks, comments, ratings (banned), multi-part series links.

Migrations: `drizzle-kit push` during the build week; before demo, one baseline migration whose first statement is `CREATE EXTENSION IF NOT EXISTS vector`.

## 5. Enrichment pipeline

**Build order: invite parser first, transcript pipeline second.** Invites are the reliable extraction (near-zero hallucination, creates upcoming pages, enables compliant backfill); the messy-French transcript is the demo climax.

### 5.1 Invite / announcement-email path
1. Input: pasted email text, or uploaded `.ics`.
2. `.ics` → node-ical extracts DTSTART/DTEND/LOCATION/ORGANIZER deterministically. Pasted prose carries no date/location — the human enters them in the review screen.
3. Prose (email body or SUMMARY/DESCRIPTION) → LLM → `{ club, episodeNumber, title, synopsisFr, synopsisEn, credits: [{name, role}], topics[], format, audienceLists[] }`. **Club resolution:** the extracted `club` string only pre-fills a review-screen club picker matched by name against existing clubs — **ingestion never creates a Club row.**
4. Merge deterministic + LLM fields → draft Episode (status=draft, sourceKind=invite, rawSource=input).

The real Épisode 5 announcement is the stylistic reference (structure: greeting → format note → date header → presenter intro → "Au programme" block → participation instructions → club signature). The committed **golden-test fixture is a synthetic twin** of that email (same structure/tone/emojis, invented names — authored during implementation); the real email runs through the pipeline only via RAISE/Vertex after the organizer's OK. The authoritative expected output for the golden test (this schema, not the old brief appendix's):

```json
{
  "club": "SFEIR LUX AI Club",
  "episodeNumber": 5,
  "title": "<synthetic-twin title>",
  "synopsisFr": "<clean French synopsis>",
  "synopsisEn": "<English translation>",
  "credits": [
    { "name": "<invented presenter>", "role": "presenter" },
    { "name": "<invented organizer>", "role": "organizer" }
  ],
  "topics": ["<topic>", "..."],
  "format": "midi",
  "audienceLists": ["<list>@sfeir.com"]
}
```

(The fixture pair `fixtures/invite-golden.txt` + `fixtures/invite-golden.expected.json` fills the placeholders with the invented values; no datetimes or locations appear — those are not LLM fields.)

### 5.2 Transcript path
1. Input: pasted text or `.txt` upload (messy French, Gemini-notes quality).
2. LLM → `{ title, synopsisFr, synopsisEn, keyTakeaways[], credits: [{name, role}], topics[] }`.
3. Review screen offers **"attach to existing episode"** (dropdown) or "create new". The dropdown pre-selects the episode with the highest title similarity to the extracted title (simple ILIKE/trigram token overlap; ties → most recent) — **this pre-selection is the only matching logic permitted in MVP.** Attaching fills empty fields only; no field-merge or diff logic.

### 5.3 Person resolution (demo-critical)
Extracted names are strings; three cheap layers prevent the live demo from minting a duplicate colleague:
1. The extraction prompt includes the roster of known People and asks the model to match against it.
2. Fallback: upsert by `normalizedName`.
3. The review screen renders every credit as a **person picker** pre-filled with the best match (existing people + "create new").

### 5.4 Review screen
One screen, two panes: left = flat form (text inputs, credit rows with person picker, topic chips, artifact URL rows); right = live rendered episode-page preview. **Approve** sets status=published and fires the notifier. No rich text, no diff view, no versioning.

## 6. Search

- **MVP:** keyword — ILIKE across title, synopsisFr, synopsisEn, takeaways, topic names; club/topic/person filters.
- **Stretch (day 5+, only after the full demo arc works):** semantic — one embedding per episode computed at publish/seed time, brute-force `cosineDistance` in SQL. No chunking, no HNSW index, no hybrid ranking. **Privacy gate:** embeddings are computed only when the active provider is `raise`; on fallback (personal-key) providers, embeddings are computed only for episodes of `isFictional` clubs — real-club titles/synopses must never transit a personal-key embedding API. Demo moment if built: a French query retrieving an English-synopsis episode (or vice versa). RAG "ask the archive" stays banned until Phase 3.

## 7. Seed data & tests

Seed script (`npm run seed`): idempotent wipe-and-reload.
- **Real club:** SFEIR LUX AI Club ("Stay Local. Stay Tech. Stay SFEIR.") with its ~5 real episodes — titles, dates, presenter/organizer credits **hand-typed from the intern's own inbox/calendar; real metadata never transits any LLM or embedding call on the fallback provider**. Includes Épisode 5 (WebMCP, 16 July, presenter Nicolas Frizzarin, organizer Guillaume Homberg) and the intern's own demo session as an *upcoming* page ("this session is already in the archive" beat).
- **Fictional club:** 6–8 episodes, clearly invented names/topics, generated messy-French synthetic transcripts (LLM-generated, committed as fixtures so seeding doesn't require live LLM calls).
- Seed persists raw inputs alongside outputs so the demo transcript is a known, rehearsed artifact.

Tests (minimal, high-value):
- **Golden test:** extractor reproduces `fixtures/invite-golden.expected.json` from `fixtures/invite-golden.txt` (the synthetic twin — guards against prompt regressions all week).
- Unit tests for `.ics` parsing (timezone: Europe/Luxembourg, UTC+2 in summer) and `normalizedName`.

**Blocked on user input (cannot be invented by an implementer):**
- Real-club seed rows: the ~5 real AI Club episodes' titles, dates, presenter/organizer names — hand-typed by Charafeddine from his own inbox/calendar into `seed/real-ai-club.ts` (or a JSON the seed script reads).
- `RAISE_BASE_URL` + `RAISE_API_KEY` once the platform team grants them; `CHAT_WEBHOOK_URL` once a space webhook exists.
- The synthetic-twin fixture pair is **not** blocked — it uses invented names and is authored during implementation.

## 8. Data & privacy rules (v2 — tightened from the brief)

1. No real company transcripts, recordings, or meeting content to any provider except RAISE/Vertex in-tenant — and even that only after the organizer's green light.
2. **No real personal data (names, emails, distribution lists, colleague-written text) through any non-RAISE/non-Vertex LLM or embedding provider. Dev on personal keys uses fabricated names exclusively.**
3. Real *metadata* hand-typed into the local DB is acceptable (it does not transit an LLM on the fallback path).
4. Everything LLM-generated is a draft until a human approves.
5. Purpose statement (goes in README): this archive credits voluntary contributions and shares knowledge; it is **not** an evaluation or monitoring tool. No rankings, leaderboards, or per-person statistics. Any named person can have their data corrected or removed on request (deletion cascades to embeddings/artifacts). Attendees are never listed by name; only audience distribution-list names (e.g. `sfeir.lux@`) are stored.
6. Phrase discipline: "requires no additional OAuth scopes" (never "permission-free"); "self-updating content" (never "self-maintaining").
7. Before any real-data production use: organizer blessing obtained, club informed the archive exists, DPO consult noted as a company-side step.

## 9. Definition of done (demo, 23 July)

1. `docker compose up` (db) + `npm run dev` + `npm run seed` → browsable archive at localhost: home, both clubs, episode/person/topic pages, keyword search.
2. Paste the rehearsed messy French transcript → one click → structured bilingual draft in <60s → approve → published page + notifier card. Demo insurance = the replay layer from §3.1 (fixture keyed by input hash, automatic fallback on error/timeout). Progress: stream partial object fields into the review form/preview as they arrive (AI SDK `streamObject`/`useObject`); if streaming destabilizes the demo path by feature-freeze (day 6), downgrade to staged status messages — never a frozen spinner.
3. Keyword search answers "qu'est-ce qu'on a couvert sur X ?" convincingly; semantic search only if the stretch landed.
4. Provider swap story = a one-line `.env` diff shown on a slide (not demoed live).
5. Golden test green.

## 10. Critical path outside the code (this week, before 16 July)

1. **Manager, 10 min:** demo date, how the project maps to evaluation, invite them to the episode.
2. **Guillaume Homberg (organizer), 20 min:** recruit as first customer (Phase 2 drafts his announcement emails), confirm the 23 July slot, get blessing for (a) real-metadata seeding, (b) running the real Épisode 5 email through RAISE/Vertex.
3. **RAISE platform team:** request an API key / confirm sanctioned programmatic use (keys are admin-gated). If no key by ~19 July, the demo runs on the fallback provider with synthetic-only LLM inputs — zero code change.
4. Attend the 16 July episode as recon; prepared answers ready for *"qui va maintenir ça ?"* (self-updating content ≠ self-maintained software; runbook + handover are internship deliverables; "available from September") and the GDPR question (internal-only, directory-grade data, no ratings, opt-out on request, in-tenant processing).

## 11. Explicitly out of scope (MVP)

Transcript↔episode auto-merge · PDF/audio ingestion · binary uploads/GCS · attendees · kudos/bookmarks/comments · real auth (Google OIDC is Phase 2; MVP has no login) · Drive folder watch · Meet REST API pickup (note: Gemini smart notes ARE now API-accessible via `conferenceRecords.smartNotes` — Phase 2 opportunity) · newsletter digest (top of Phase 2 — it is the readership engine) · episode proposals/sign-ups · quizzes · RAG Q&A · Cloud Run/Cloud SQL provisioning · app Dockerfile before day 6.
