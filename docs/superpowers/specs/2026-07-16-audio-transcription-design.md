# Audio transcription (local STT) — design

**Date:** 2026-07-16
**Status:** Approved, pending implementation plan
**Branch context:** `club-archive-mvp`

## Problem

Today the "transcript enrich" flow is **text-only**: a transcript is pasted into a
textarea or attached as `.txt`, then fed to the LLM extraction pipeline
(`/api/extract` → `transcriptExtraction` schema → `mergeTranscriptIntoEpisode` →
`rawTranscript`). We want to accept an **audio/video recording** of a session and
turn it into that same transcript text, so a user can enrich an episode from a
recording instead of a hand-written transcript.

## Constraints (decided during brainstorming)

- **$0, no bill ever.** No paid APIs, no free-tier-until-they-change-pricing traps.
- **French accuracy is a heavy priority.** Sessions are messy, multi-speaker French.
- **No binary storage.** Honors the existing project rule *"URL only. No binary
  uploads anywhere."* Audio is transcribed then discarded; only the resulting text
  is kept (in `rawTranscript`, unchanged).
- **Local now, deploy later.** Must run on the developer's Mac for the demo.
  Running STT on the deployed (free Cloud Run) app is explicitly **out of scope** —
  local Whisper won't run there without a paid GPU. Deferred, not solved.
- **Provider not OpenAI, not RAISE** (RAISE has no audio endpoint). Chosen backend:
  self-hosted **whisper.cpp**, which is free and runs well on Apple Silicon.

## Core principle

Audio → text happens **upstream of everything that exists today**. The transcription
step produces the same `text` that currently comes from the textarea. Downstream is
**completely unchanged**: no DB schema change, no new persisted storage, no new
extraction logic. STT "just fills the textarea we already have."

## Architecture

### Unit 1 — `src/lib/transcribe.ts` (the transcribe seam)

Mirrors the existing provider + replay-fixture shape of `extractObject` in
`src/lib/llm.ts`.

- Env `TRANSCRIBE_PROVIDER`: `whisper` (live, local) | `replay` (default).
- Keyed by **SHA-256 of the audio bytes** → fixture at
  `fixtures/replay/audio/<hash>.txt`.
- `replay` (default): read the cached transcript; **throw** if the fixture is
  missing (consistent with `extractObject`'s replay behavior).
- `whisper` (live): run local Whisper, then **auto-record** the transcript to a
  fixture — the same "wifi died mid-demo" insurance the LLM pipeline already uses.
  If the live call fails, fall back to a cached fixture if one exists, else throw.

**Interface:**
```
transcribe(audio: Buffer, opts?: {
  lang?: string,
  onProgress?: (p: { phase: 'converting' | 'transcribing', percent?: number }) => void,
}): Promise<string>                                                    // returns transcript text
audioHash(audio: Buffer): string                                       // SHA-256, for fixture keying
```
The `onProgress` callback is how the route (Unit 3) turns whisper.cpp's stderr
progress into the streamed events. In `replay` mode it is never called.

**Why this shape:** it is the single point that makes "deploy later" cheap. Swapping
local Whisper for Google Cloud STT / Groq / a future RAISE-audio endpoint is a new
branch in this one file; nothing else in the app moves.

### Unit 2 — Local Whisper backend (whisper.cpp)

- **whisper.cpp with `large-v3-turbo`, Metal-accelerated, language forced to `fr`.**
  Free, fast on Apple Silicon, strong on French. Installed & verified 2026-07-17 on an
  Apple M4 Pro (Metal active, French confirmed). Binary
  `~/whisper.cpp/build/bin/whisper-cli`, model
  `~/whisper.cpp/models/ggml-large-v3-turbo.bin`. (A French fine-tune GGML may be
  substituted later for even better messy-meeting accuracy; not required for v1.)
- Uploads are normalized to **16 kHz mono WAV via `ffmpeg`** (`brew install ffmpeg`),
  because whisper.cpp expects WAV input.
- Invoked from the route via `child_process`; the transcript is read from
  whisper.cpp's `-otxt` output.
- **Setup prerequisites** (documented for the developer): `ffmpeg` installed,
  whisper.cpp binary built, `large-v3` GGML model downloaded. Paths configured via
  env (e.g. `WHISPER_BIN`, `WHISPER_MODEL`).

### Unit 3 — `src/app/api/transcribe/route.ts` (transient upload path, streaming progress)

New `POST` API route accepting a **multipart** body. A new route (not the existing
`file.text()` path) is required because audio is binary. The existing `/api/extract`
route is the closest precedent — it **already streams a response**, and we reuse that
pattern so the client can show real progress instead of an opaque spinner.

Flow:
1. Receive the audio file.
2. Write bytes to an **OS temp file**.
3. `ffmpeg` → 16 kHz mono WAV.
4. `transcribe()` (Unit 1) with whisper.cpp run using `--print-progress`; its stderr
   emits `progress = N%` lines that we parse and **stream to the client** as progress
   events (a `ReadableStream`, matching the extract route). The final chunk carries
   the transcript text.
5. **Delete the temp file(s) in a `finally` block** — nothing persists: no DB row,
   no object storage, no `recording` artifact. The "no binary storage" rule holds.
6. Stream ends with `{ text }`.

**Progress phases** surfaced to the client: `converting` (ffmpeg, brief) →
`transcribing` (whisper, with `0–100%`) → `done`. In `replay` mode there is no live
progress, so the route returns the cached text immediately (client shows a short
indeterminate state, not the progress bar).

### Unit 4 — Client (`src/app/ingest/ingest-form.tsx`)

Add an **audio file input** (`accept="audio/*,video/*"`), shown for the `transcript`
source kind, alongside the existing `.txt/.ics` attach control.

Flow (**fill-for-review**):
1. On file select, POST the file to `/api/transcribe` (multipart).
2. Read the streamed progress and show an **engaging, non-blocking working state**
   (see UX below).
3. On completion, **populate the transcript textarea** with the returned text.
4. The user **reviews and corrects** the text (important — French STT will have
   errors), then presses the existing **Generate** button.

STT does not auto-chain into extraction. It stops at filling the textarea so a human
can correct before the LLM extracts structured data.

**Transcription UX (the loading state matters — runs can take minutes):**
- A **real progress bar** driven by the streamed whisper percentage — not an
  indeterminate spinner. The user always sees forward motion.
- A **phase label** in French that tracks the stream: "Conversion de l'audio…" →
  "Transcription en cours… {N}%" → done.
- An **animated audio-waveform** motif (CSS-only, brand-consistent with the existing
  ingest UI / accent tokens) as the visual anchor, plus an **elapsed-time** readout so
  a long run reads as "working," not "stuck."
- Keep it inline in the ingest panel (no modal), matching the existing staged-status
  aesthetic of the extract step. Reuse existing design tokens; no new color system.
- Graceful: on error the state resolves to the existing inline error message; the
  textarea remains editable so the user can fall back to pasting text.

## Data flow

```
[audio file] → /api/transcribe (temp file → ffmpeg → whisper.cpp --print-progress)
            → streams {phase, percent} → client progress UI (bar + waveform + elapsed)
            → final {text} → textarea populated → user reviews/edits  (temp deleted)
            → Generate → /api/extract (UNCHANGED) → transcriptExtraction
            → persistDraft / mergeTranscriptIntoEpisode → rawTranscript (UNCHANGED)
```

## Error handling

- Missing `ffmpeg` or whisper binary/model → clear, actionable setup message.
- Unsupported / corrupt audio → HTTP 400 with a readable error.
- Oversized or very long file → enforce a size cap; warn the user.
- Temp files always removed in `finally`, even on error.
- `TRANSCRIBE_PROVIDER=replay` with no matching fixture → throw (mirrors
  `extractObject`).

## Testing

- **Unit:** `transcribe.ts` against the `replay` provider — deterministic, needs no
  audio binary in CI. Cover: fixture hit, fixture miss (throws), hash stability.
- **Unit:** whisper.cpp stderr progress parser — given sample `progress = N%` lines,
  emits the expected `{ phase, percent }` sequence.
- **Golden:** one small audio fixture → known transcript, following the existing
  `tests/extract.test.ts` + golden-replay harness pattern.
- Downstream extraction tests are unaffected (pipeline unchanged).

## Explicitly out of scope

- Running STT on the deployed Cloud Run app (needs a paid GPU or a hosted STT
  service). Deferred; the Unit 1 seam is what makes it a later config change.
- Persisting audio / linking a `recording` artifact from the upload.
- Speaker diarization, timestamps, live-mic capture.

## Non-changes (explicit)

- DB schema: **no change**. `rawTranscript` already stores transcript text.
- `/api/extract`, `transcriptExtraction`, `mergeTranscriptIntoEpisode`,
  `persistDraft`: **unchanged**.
