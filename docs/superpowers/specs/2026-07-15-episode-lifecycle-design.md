# Episode lifecycle — enrich-existing + invitation generator (design)

**Date:** 2026-07-15 (evening session) · **Status:** approved pending user review
**Relation:** delta to `2026-07-14-club-archive-design.md` (which remains law for everything not amended here). UI work still goes through the **taste** skill.

## Context

Two features that close the episode lifecycle — an episode as **one row** that lives through *announced → happened → enriched → published*, instead of every ingest spawning a new row:

1. **Enrich primitive** (« rattacher à un épisode existant ») — **build before 23/07**. Motivation: `persistDraft` today always `INSERT`s; at the demo, pasting the transcript of the already-seeded episode #7 would publish a visible duplicate. Fixing it also upgrades the demo climax: the À-venir page planted in segment 3 fills in live in segment 6.
2. **Invitation generator** (structure → prose) — **build post-demo, with the organizer**, as the adoption play. Inverts the pipeline: the archive writes the announcement instead of reading it.

Decisions this design encodes (settled 15/07 evening): scope option B (enrich now, generator after); Calendar-first outbound transport; field-report narrative framing (see `PROJECT-OVERVIEW.md` §10).

---

## Part 1 — Enrich primitive (build now)

### Entry point

- Episode pages whose episode is `status='draft'` **or** has a future date show a button **« Ajouter la transcription »** → `/ingest?episode=<id>&kind=transcript`.
- `/ingest` with an `episode` param runs in **bound mode**: a banner shows the target (*« Rattachement à : Épisode #7 — Club Archive (23/07) »*), the source-kind selector is locked to *Transcription*, and no new episode is created. Without the param, behavior is unchanged.

### Data flow

- `persistDraft(input, extraction, targetEpisodeId?)`: when `targetEpisodeId` is present, **merge** the extraction into the target row (rules below), set `status='draft'`, return the target id → redirect to `/review/<targetId>`.
- Review and publish (`approveAction`) are unchanged; publish flips back to `published` and the Chat card fires for the enriched episode (desired demo behavior).
- Extraction, replay fixtures, and the golden test are untouched — this changes persistence only.

### Merge rules (transcript → existing row)

| Field | Rule |
|---|---|
| date, clubId, episodeNumber, format, locations, audienceLists | **Never touched** — facts stay owned by `.ics`/human (anti-hallucination boundary) |
| title | Fill only if empty (announced title is canonical; transcript titles are guesses) |
| synopsisFr, synopsisEn | **Overwrite** with non-null transcript values ("what was covered" beats "what will be covered") |
| keyTakeaways | Overwrite |
| draftCredits | **Union** by `normalizedName`; re-run `bestPersonMatch` for `suggestedPersonId` on new entries |
| draftTopics | Union, deduped by slug |
| rawSource, sourceKind | Untouched — they describe how the episode was **born** |
| rawTranscript *(new)* | Stores the pasted transcript text |

### Schema change

- `episodes.rawTranscript` — nullable `text`, one migration. Presence of `rawTranscript` = "episode has been enriched".

### Error handling

- Unknown `targetEpisodeId` → error surfaced on the ingest action, nothing written.
- Extraction failure → same as today (error surfaced, no persistence).
- Merge is a single-row `UPDATE`; no partial-write states.

### Testing

- **Unit:** each merge rule; credit union with re-match; topic slug dedupe.
- **Integration:** seeded/invite-born episode + transcript attach → still one row, rules applied; regression: ingest **without** target still inserts a new row; publish after enrich builds the Chat card.
- **Manual E2E (demo choreography):** À-venir #7 → « Ajouter la transcription » → paste → review → publish → same page enriched, home shows exactly one episode 7.

### Sequencing constraint

Land + E2E-verify **before** recording the two demo replay fixtures (fixtures pin the exact rehearsed flow).

### Accepted quirk

While under review the target is `status='draft'`, so it briefly leaves public pages (<1 min during the demo). A shadow-draft mechanism was considered and rejected (YAGNI).

---

## Part 2 — Invitation generator (post-demo)

### Manual episode creation — « Nouvel épisode »

Button on the club page → minimal form: club (pre-filled), episode number (pre-filled `max+1`), title, date/time, format, location (defaulted from the club's `scheduleNote`), presenters (existing person picker), topic chips, and **« l'angle »** — one free-text line, the "why come" hook the LLM cannot invent. Stored as new nullable column `episodes.angle` (survives regeneration). Creates a `draft` episode, `sourceKind='manual'`. No LLM. Reuse review-form components.

### Announcement generation — « Générer l'annonce »

On any draft/upcoming episode:

- `generateText` (freeform — no schema, no coercion ladder) on the existing provider path. Prompt = the episode's structured fields + `angle` + **few-shot voice examples**: up to 3 past `rawSource` invite texts from the same club (fallback: any club's; else zero-shot with style rules). Output: French announcement; first line is the email subject (`Objet: …`), deterministically split.
- Result lands in an **editable textarea** — the human gate; the organizer owns every send.
- On save, the text becomes the episode's `rawSource` (the archive-written invitation becomes the episode's source document — the lifecycle closes on one row).

### Transport ladder (pluggable, pattern = `notifier.ts` console|webhook by env presence)

- **Rung 0 (generator MVP):** « Copier » (clipboard) · « Télécharger le .ics » (deterministic string templating from episode fields — no LLM near facts) · « Poster dans Chat » (existing webhook).
- **Rung 1 (target, post-adoption): Calendar-first.** `calendar.events` OAuth consent as the organizer: create the event with `audienceLists` as attendees and the announcement as description — **Google delivers the invitations**; the `.ics` download retires. Gmail draft (`gmail.compose`, never `gmail.send`) only if the club wants a separate announcement email.
- **Political sequencing:** scopes are requested only **after** club adoption, framed like the RAISE-key story — the adopted tool earning sanctioned access.

### Out of scope (named to stay out)

`gmail.send` / any auto-send · Calendar *watch* (that's the separate Phase-2 inbound hook) · recurring-episode automation · attendee tracking (still banned by the privacy design).

---

## Narrative tie-ins (informational)

- Demo close tease: *« L'invitation de l'épisode 8 sera écrite par l'archive. »*
- Roadmap slide shows the closed loop (archive writes → Calendar invites → Meet transcribes → archive enriches → human approves at every gate) labeled **« après adoption, avec les accès sanctionnés »**.
