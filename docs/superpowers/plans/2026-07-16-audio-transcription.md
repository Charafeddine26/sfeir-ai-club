# Audio Transcription (local STT) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Let a user enrich an episode from an uploaded audio/video recording by transcribing it locally (whisper.cpp) into the transcript text the existing pipeline already consumes.

**Architecture:** Transcription is a new step *upstream* of everything that exists. A provider-abstracted `transcribe.ts` (mirroring `llm.ts`) turns audio bytes into text; a new streaming `/api/transcribe` route runs whisper.cpp locally, streams real progress, and discards the bytes; the client fills the existing transcript textarea for human review before the unchanged extract flow runs.

**Tech Stack:** Next.js 16 (App Router), React 19, TypeScript, Vitest, `node:child_process`, `ffmpeg`, `whisper.cpp`. No new npm dependencies.

## Global Constraints

- **No new paid services / no npm deps.** STT is local whisper.cpp only; cost must be $0.
- **No binary storage.** Audio is written to an OS temp file and deleted in a `finally`; only transcript text persists (in the existing `rawTranscript` column). No DB change, no object storage, no `recording` artifact.
- **Downstream is unchanged.** `/api/extract`, `transcriptExtraction`, `deriveProse`, `persistDraft`, `mergeTranscriptIntoEpisode`, `rawTranscript` are NOT modified by this plan.
- **Replay-first.** Default `TRANSCRIBE_PROVIDER=replay`; live success auto-records a fixture (`fixtures/replay/audio/<sha256>.txt`); replay with a missing fixture throws. Mirrors `extractObject` in `src/lib/llm.ts`.
- **French.** Transcription language is forced to `fr`.
- **Path alias:** import app code via `@/...` (maps to `src/`). Tests use Vitest; run with `npm test`.
- **Loading UX:** never a bare spinner — real streamed progress bar + phase label (French) + animated waveform + elapsed timer.

## File Structure

- Create `src/lib/transcribe.ts` — provider abstraction, hashing, arg builders, progress parser, whisper.cpp runner, replay cache.
- Create `src/app/api/transcribe/route.ts` — multipart POST, streams NDJSON progress + final text.
- Create `src/app/ingest/transcribe-progress.tsx` — the loading-state visual (client component).
- Modify `src/app/ingest/ingest-form.tsx` — audio file input + stream reader + progress state.
- Modify `src/app/globals.css` — waveform keyframes.
- Modify `.env.example` (create if absent) + `docs/` setup note — env vars & prerequisites.
- Create `tests/transcribe.test.ts` — unit tests (replay, hashing, parser, arg builders).
- Create `tests/transcribe-route.test.ts` — route test in replay mode.

---

### Task 1: `transcribe.ts` core — hashing + replay provider

**Files:**
- Create: `src/lib/transcribe.ts`
- Test: `tests/transcribe.test.ts`

**Interfaces:**
- Consumes: nothing (leaf module).
- Produces:
  - `audioHash(audio: Buffer): string` — SHA-256 hex of the raw bytes.
  - `type TranscribeProgress = { phase: 'converting' | 'transcribing'; percent?: number }`
  - `transcribe(audio: Buffer, opts?: { lang?: string; onProgress?: (p: TranscribeProgress) => void }): Promise<string>`

- [ ] **Step 1: Write the failing test**

Create `tests/transcribe.test.ts`:

```ts
import { describe, it, expect, afterEach } from 'vitest'
import { mkdirSync, writeFileSync, rmSync } from 'node:fs'
import path from 'node:path'
import { transcribe, audioHash } from '@/lib/transcribe'

const AUDIO_DIR = path.join(process.cwd(), 'fixtures', 'replay', 'audio')

function writeFixture(audio: Buffer, text: string): string {
  mkdirSync(AUDIO_DIR, { recursive: true })
  const hash = audioHash(audio)
  writeFileSync(path.join(AUDIO_DIR, `${hash}.txt`), text)
  return hash
}

describe('audioHash', () => {
  it('is stable and content-addressed', () => {
    expect(audioHash(Buffer.from('abc'))).toBe(audioHash(Buffer.from('abc')))
    expect(audioHash(Buffer.from('abc'))).not.toBe(audioHash(Buffer.from('abd')))
  })
})

describe('transcribe (replay)', () => {
  const written: string[] = []
  afterEach(() => {
    for (const h of written.splice(0)) rmSync(path.join(AUDIO_DIR, `${h}.txt`), { force: true })
  })

  it('returns the cached transcript for a known fixture', async () => {
    const audio = Buffer.from('fake-audio-bytes-1')
    written.push(writeFixture(audio, 'Bonjour, ceci est une transcription de test.'))
    const out = await transcribe(audio)
    expect(out).toBe('Bonjour, ceci est une transcription de test.')
  })

  it('throws when no fixture exists in replay mode', async () => {
    const audio = Buffer.from('unknown-audio-bytes-xyz')
    await expect(transcribe(audio)).rejects.toThrow(/no fixture/i)
  })
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- transcribe.test`
Expected: FAIL — cannot resolve `@/lib/transcribe`.

- [ ] **Step 3: Write minimal implementation**

Create `src/lib/transcribe.ts`:

```ts
import { createHash } from 'node:crypto'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'

const AUDIO_REPLAY_DIR = path.join(process.cwd(), 'fixtures', 'replay', 'audio')

export type TranscribeProgress = { phase: 'converting' | 'transcribing'; percent?: number }

export function audioHash(audio: Buffer): string {
  return createHash('sha256').update(audio).digest('hex')
}

function readAudioReplay(hash: string): string | null {
  try {
    return readFileSync(path.join(AUDIO_REPLAY_DIR, `${hash}.txt`), 'utf8')
  } catch {
    return null
  }
}

function writeAudioReplay(hash: string, text: string): void {
  try {
    mkdirSync(AUDIO_REPLAY_DIR, { recursive: true })
    writeFileSync(path.join(AUDIO_REPLAY_DIR, `${hash}.txt`), text)
  } catch {
    // recording is best-effort; never break the pipeline over it
  }
}

export async function transcribe(
  audio: Buffer,
  opts: { lang?: string; onProgress?: (p: TranscribeProgress) => void } = {},
): Promise<string> {
  const hash = audioHash(audio)
  const provider = process.env.TRANSCRIBE_PROVIDER ?? 'replay'

  if (provider !== 'whisper') {
    const cached = readAudioReplay(hash)
    if (cached === null) {
      throw new Error(
        `TRANSCRIBE_PROVIDER=replay but no fixture at fixtures/replay/audio/${hash}.txt`,
      )
    }
    return cached
  }

  // 'whisper' branch is added in Task 3; keep replay-only for now.
  const cached = readAudioReplay(hash)
  if (cached === null) throw new Error('whisper provider not yet implemented')
  return cached
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- transcribe.test`
Expected: PASS (3 tests).

- [ ] **Step 5: Commit**

```bash
git add src/lib/transcribe.ts tests/transcribe.test.ts
git commit -m "feat: transcribe.ts core with content-addressed replay provider"
```

---

### Task 2: whisper.cpp arg builders + progress parser (pure helpers)

**Files:**
- Modify: `src/lib/transcribe.ts`
- Test: `tests/transcribe.test.ts`

**Interfaces:**
- Produces (all pure, exported):
  - `parseWhisperProgress(line: string): number | null`
  - `ffmpegArgs(input: string, output: string): string[]`
  - `whisperArgs(wav: string, model: string, lang: string, outBase: string): string[]`

- [ ] **Step 1: Write the failing test**

Append to `tests/transcribe.test.ts`:

```ts
import { parseWhisperProgress, ffmpegArgs, whisperArgs } from '@/lib/transcribe'

describe('parseWhisperProgress', () => {
  it('extracts the percentage from a whisper.cpp progress line', () => {
    expect(parseWhisperProgress('whisper_print_progress_callback: progress =  42%')).toBe(42)
    expect(parseWhisperProgress('whisper_print_progress_callback: progress = 100%')).toBe(100)
  })
  it('clamps the overshoot whisper.cpp emits on short clips', () => {
    // real whisper.cpp output observed on a short clip: "progress = 385%"
    expect(parseWhisperProgress('whisper_print_progress_callback: progress = 385%')).toBe(100)
  })
  it('returns null for non-progress lines', () => {
    expect(parseWhisperProgress('whisper_model_load: loading model')).toBeNull()
    expect(parseWhisperProgress('')).toBeNull()
  })
})

describe('ffmpegArgs', () => {
  it('normalizes to 16kHz mono pcm wav', () => {
    expect(ffmpegArgs('in.m4a', 'out.wav')).toEqual([
      '-nostdin', '-y', '-i', 'in.m4a', '-ar', '16000', '-ac', '1', '-c:a', 'pcm_s16le', 'out.wav',
    ])
  })
})

describe('whisperArgs', () => {
  it('forces language, txt output and progress printing', () => {
    expect(whisperArgs('a.wav', '/m/ggml-large-v3.bin', 'fr', '/tmp/out')).toEqual([
      '-m', '/m/ggml-large-v3.bin', '-f', 'a.wav', '-l', 'fr', '-otxt', '-of', '/tmp/out', '-pp', '-nt',
    ])
  })
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- transcribe.test`
Expected: FAIL — `parseWhisperProgress`/`ffmpegArgs`/`whisperArgs` not exported.

- [ ] **Step 3: Write minimal implementation**

Add to `src/lib/transcribe.ts` (below `audioHash`):

```ts
export function parseWhisperProgress(line: string): number | null {
  const m = line.match(/progress\s*=\s*(\d+)%/)
  // whisper.cpp overshoots (e.g. "progress = 385%") on short clips — clamp to a bar-safe range.
  return m ? Math.min(100, Number(m[1])) : null
}

export function ffmpegArgs(input: string, output: string): string[] {
  return ['-nostdin', '-y', '-i', input, '-ar', '16000', '-ac', '1', '-c:a', 'pcm_s16le', output]
}

export function whisperArgs(wav: string, model: string, lang: string, outBase: string): string[] {
  return ['-m', model, '-f', wav, '-l', lang, '-otxt', '-of', outBase, '-pp', '-nt']
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- transcribe.test`
Expected: PASS (all suites in the file).

- [ ] **Step 5: Commit**

```bash
git add src/lib/transcribe.ts tests/transcribe.test.ts
git commit -m "feat: whisper.cpp arg builders and progress parser"
```

---

### Task 3: whisper.cpp live runner (ffmpeg + spawn + auto-record + cleanup)

**Files:**
- Modify: `src/lib/transcribe.ts`
- Modify/Create: `.env.example`
- Modify: `docs/PROJECT-OVERVIEW.md` (append a "Local audio transcription" setup note)

**Interfaces:**
- Consumes: `audioHash`, `parseWhisperProgress`, `ffmpegArgs`, `whisperArgs` (Tasks 1–2).
- Produces: the `whisper` branch of `transcribe()` (same signature — no interface change for callers). Env: `TRANSCRIBE_PROVIDER=whisper`, `WHISPER_BIN` (default `whisper-cli`), `WHISPER_MODEL` (required path to GGML model).

> **Note on testing:** the live path invokes external binaries (`ffmpeg`, `whisper-cli`) and is verified manually (Step 5), not in CI. The pure helpers it uses are already unit-tested (Task 2), and the replay fallback is covered by Task 1. Do not add a CI test that shells out to whisper.

- [ ] **Step 1: Implement the live runner**

Add to `src/lib/transcribe.ts`. Add these imports to the existing `node:fs` import and add `spawn`/`os`:

```ts
import { spawn } from 'node:child_process'
import { mkdirSync, readFileSync, writeFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
```

Add the runner helpers (below the arg builders):

```ts
function runProcess(
  cmd: string,
  args: string[],
  onStderrLine?: (line: string) => void,
): Promise<void> {
  return new Promise((resolve, reject) => {
    let proc
    try {
      proc = spawn(cmd, args)
    } catch (e) {
      reject(new Error(`Impossible de lancer "${cmd}" : ${(e as Error).message}`))
      return
    }
    let buf = ''
    proc.stderr.on('data', (d: Buffer) => {
      buf += d.toString()
      let nl: number
      while ((nl = buf.indexOf('\n')) !== -1) {
        onStderrLine?.(buf.slice(0, nl))
        buf = buf.slice(nl + 1)
      }
    })
    proc.on('error', (e) =>
      reject(new Error(`"${cmd}" introuvable ou a échoué : ${e.message}`)),
    )
    proc.on('close', (code) =>
      code === 0 ? resolve() : reject(new Error(`"${cmd}" a quitté avec le code ${code}`)),
    )
  })
}

async function runWhisper(
  audio: Buffer,
  opts: { lang?: string; onProgress?: (p: TranscribeProgress) => void },
): Promise<string> {
  const model = process.env.WHISPER_MODEL
  if (!model) throw new Error('WHISPER_MODEL non défini (chemin du modèle GGML whisper.cpp)')
  const bin = process.env.WHISPER_BIN ?? 'whisper-cli'

  const base = path.join(tmpdir(), `stt-${audioHash(audio).slice(0, 16)}`)
  const inPath = `${base}.in`
  const wavPath = `${base}.wav`
  const outBase = `${base}.out`
  const txtPath = `${outBase}.txt`

  try {
    writeFileSync(inPath, audio)
    opts.onProgress?.({ phase: 'converting' })
    await runProcess('ffmpeg', ffmpegArgs(inPath, wavPath))

    opts.onProgress?.({ phase: 'transcribing', percent: 0 })
    await runProcess(bin, whisperArgs(wavPath, model, opts.lang ?? 'fr', outBase), (line) => {
      const p = parseWhisperProgress(line)
      if (p !== null) opts.onProgress?.({ phase: 'transcribing', percent: p })
    })

    return readFileSync(txtPath, 'utf8').trim()
  } finally {
    // no binary storage — always discard temp audio/output
    for (const f of [inPath, wavPath, txtPath]) rmSync(f, { force: true })
  }
}
```

- [ ] **Step 2: Wire the `whisper` branch into `transcribe()`**

Replace the placeholder `whisper` branch from Task 1 with the real one:

```ts
  // provider === 'whisper'
  try {
    const text = await runWhisper(audio, opts)
    writeAudioReplay(hash, text) // auto-record: live success becomes demo insurance
    return text
  } catch (err) {
    const cached = readAudioReplay(hash) // whisper/ffmpeg died → replay a known recording
    if (cached !== null) return cached
    throw err
  }
```

- [ ] **Step 3: Run the existing unit tests (regression)**

Run: `npm test -- transcribe.test`
Expected: PASS — replay tests unaffected (they never set `TRANSCRIBE_PROVIDER=whisper`).

- [ ] **Step 4: Document prerequisites & env**

Append to `.env.example` (create the file if it does not exist):

```
# Local audio transcription (STT). Default 'replay' reads fixtures/replay/audio/<sha256>.txt.
# Set to 'whisper' to transcribe live via a local whisper.cpp build.
TRANSCRIBE_PROVIDER=replay
# WHISPER_BIN=whisper-cli
# WHISPER_MODEL=/absolute/path/to/ggml-large-v3.bin
```

Append this section to `docs/PROJECT-OVERVIEW.md`:

```markdown
## Local audio transcription (STT)

Audio → transcript runs locally (free, no cloud). Prereqs on macOS:
- `brew install ffmpeg`
- Build whisper.cpp and download a model:
  `git clone https://github.com/ggerganov/whisper.cpp && cd whisper.cpp && make`
  then `sh ./models/download-ggml-model.sh large-v3` (Metal is used automatically on Apple Silicon).
- Set env: `TRANSCRIBE_PROVIDER=whisper`, `WHISPER_BIN=/path/to/whisper.cpp/build/bin/whisper-cli`,
  `WHISPER_MODEL=/path/to/whisper.cpp/models/ggml-large-v3.bin`.

Bytes are transcribed to a temp file and deleted immediately — never stored. Every live
transcription is auto-recorded to `fixtures/replay/audio/<sha256>.txt` so the same upload
replays offline (demo insurance). Deploy note: this local path does not run on Cloud Run;
swapping in a hosted STT backend is a new branch in `src/lib/transcribe.ts` only.
```

- [ ] **Step 5: Manual live verification (requires ffmpeg + whisper.cpp installed)**

Record a short French clip or reuse any short `.m4a`/`.mp3`, then:

```bash
TRANSCRIBE_PROVIDER=whisper WHISPER_BIN=<path>/whisper-cli WHISPER_MODEL=<path>/ggml-large-v3.bin \
  npx tsx -e "import('./src/lib/transcribe.ts').then(async m => { \
    const { readFileSync } = await import('node:fs'); \
    const out = await m.transcribe(readFileSync(process.argv[1]), { lang:'fr', onProgress:p=>console.error(p) }); \
    console.log('\n---\n'+out); })" <path-to-clip>
```

Expected: progress objects stream to stderr (`{ phase:'transcribing', percent: ... }`), a French transcript prints, and `fixtures/replay/audio/<hash>.txt` now exists.

- [ ] **Step 6: Commit**

```bash
git add src/lib/transcribe.ts .env.example docs/PROJECT-OVERVIEW.md
git commit -m "feat: local whisper.cpp runner with streamed progress and auto-record"
```

---

### Task 4: `/api/transcribe` streaming route

**Files:**
- Create: `src/app/api/transcribe/route.ts`
- Test: `tests/transcribe-route.test.ts`

**Interfaces:**
- Consumes: `transcribe`, `audioHash`, `TranscribeProgress` from `@/lib/transcribe`.
- Produces: `POST(req: Request): Promise<Response>`. Body: `multipart/form-data` with field `audio` (a File). Response: `application/x-ndjson`, one JSON object per line:
  - `{ "type": "progress", "phase": "converting" | "transcribing", "percent"?: number }`
  - `{ "type": "result", "text": string }` (terminal on success)
  - `{ "type": "error", "message": string }` (terminal on failure)

- [ ] **Step 1: Write the failing test**

Create `tests/transcribe-route.test.ts`:

```ts
import { describe, it, expect, afterEach } from 'vitest'
import { mkdirSync, writeFileSync, rmSync } from 'node:fs'
import path from 'node:path'
import { audioHash } from '@/lib/transcribe'
import { POST } from '@/app/api/transcribe/route'

const AUDIO_DIR = path.join(process.cwd(), 'fixtures', 'replay', 'audio')

async function readNdjson(res: Response): Promise<any[]> {
  const txt = await res.text()
  return txt.trim().split('\n').filter(Boolean).map((l) => JSON.parse(l))
}

describe('POST /api/transcribe (replay)', () => {
  const written: string[] = []
  afterEach(() => {
    for (const h of written.splice(0)) rmSync(path.join(AUDIO_DIR, `${h}.txt`), { force: true })
  })

  it('streams a result line with the cached transcript', async () => {
    const bytes = Buffer.from('route-fixture-audio')
    const hash = audioHash(bytes)
    mkdirSync(AUDIO_DIR, { recursive: true })
    writeFileSync(path.join(AUDIO_DIR, `${hash}.txt`), 'Transcription de démonstration.')
    written.push(hash)

    const form = new FormData()
    form.set('audio', new File([bytes], 'clip.m4a', { type: 'audio/mp4' }))
    const res = await POST(new Request('http://t/api/transcribe', { method: 'POST', body: form }))

    const events = await readNdjson(res)
    const result = events.find((e) => e.type === 'result')
    expect(result?.text).toBe('Transcription de démonstration.')
  })

  it('returns 400 when no audio field is present', async () => {
    const res = await POST(new Request('http://t/api/transcribe', { method: 'POST', body: new FormData() }))
    expect(res.status).toBe(400)
  })
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- transcribe-route.test`
Expected: FAIL — cannot resolve `@/app/api/transcribe/route`.

- [ ] **Step 3: Write minimal implementation**

Create `src/app/api/transcribe/route.ts`:

```ts
import { transcribe, type TranscribeProgress } from '@/lib/transcribe'

const MAX_BYTES = 200 * 1024 * 1024 // 200 MB

export async function POST(req: Request) {
  const form = await req.formData()
  const file = form.get('audio')
  if (!(file instanceof File) || file.size === 0) {
    return Response.json({ error: 'Aucun fichier audio fourni.' }, { status: 400 })
  }
  if (file.size > MAX_BYTES) {
    return Response.json({ error: 'Fichier trop volumineux (max 200 Mo).' }, { status: 400 })
  }
  const audio = Buffer.from(await file.arrayBuffer())

  const encoder = new TextEncoder()
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const send = (obj: unknown) => controller.enqueue(encoder.encode(JSON.stringify(obj) + '\n'))
      try {
        const text = await transcribe(audio, {
          lang: 'fr',
          onProgress: (p: TranscribeProgress) => send({ type: 'progress', ...p }),
        })
        send({ type: 'result', text })
      } catch (err) {
        send({ type: 'error', message: err instanceof Error ? err.message : 'Transcription échouée.' })
      } finally {
        controller.close()
      }
    },
  })

  return new Response(stream, {
    headers: { 'Content-Type': 'application/x-ndjson; charset=utf-8' },
  })
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- transcribe-route.test`
Expected: PASS (2 tests).

- [ ] **Step 5: Commit**

```bash
git add src/app/api/transcribe/route.ts tests/transcribe-route.test.ts
git commit -m "feat: streaming /api/transcribe route (ndjson progress + result)"
```

---

### Task 5: Client — audio input, streamed progress UI, fill-for-review

**Files:**
- Create: `src/app/ingest/transcribe-progress.tsx`
- Modify: `src/app/ingest/ingest-form.tsx`
- Modify: `src/app/globals.css`

**Interfaces:**
- Consumes: `POST /api/transcribe` NDJSON contract (Task 4).
- Produces: UI only. `TranscribeProgress` component: `{ phase: 'converting' | 'transcribing'; percent?: number; elapsed: number }`.

- [ ] **Step 1: Add the waveform keyframes**

Append to `src/app/globals.css`:

```css
@keyframes wave {
  0%, 100% { height: 0.35rem; opacity: 0.5; }
  50% { height: 1.4rem; opacity: 1; }
}
.animate-wave { animation: wave 1s ease-in-out infinite; }
```

- [ ] **Step 2: Create the progress component**

Create `src/app/ingest/transcribe-progress.tsx`:

```tsx
'use client'

export function TranscribeProgress({
  phase, percent, elapsed,
}: { phase: 'converting' | 'transcribing'; percent?: number; elapsed: number }) {
  const label =
    phase === 'converting'
      ? "Conversion de l’audio…"
      : `Transcription en cours… ${percent ?? 0}%`
  const width = phase === 'converting' ? 8 : (percent ?? 0)
  const mm = String(Math.floor(elapsed / 60)).padStart(2, '0')
  const ss = String(elapsed % 60).padStart(2, '0')

  return (
    <div className="mt-3 rounded-xl border border-accent-soft-border bg-accent-soft p-4">
      <div className="flex items-center gap-3">
        <div className="flex h-6 items-end gap-0.5" aria-hidden>
          {[0, 1, 2, 3, 4, 5, 6].map((i) => (
            <span
              key={i}
              className="animate-wave w-1 rounded-full bg-accent"
              style={{ animationDelay: `${i * 0.12}s` }}
            />
          ))}
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-medium text-accent-text">{label}</p>
          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-accent-soft-border">
            <div
              className="h-full rounded-full bg-accent transition-all duration-300"
              style={{ width: `${width}%` }}
            />
          </div>
        </div>
        <span className="tabular-nums text-xs text-muted">{mm}:{ss}</span>
      </div>
    </div>
  )
}
```

- [ ] **Step 3: Wire the audio input + stream reader into the form**

In `src/app/ingest/ingest-form.tsx`:

(a) Add to the imports at the top:

```tsx
import { TranscribeProgress } from './transcribe-progress'
```

(b) Add state and an audio ref inside `IngestForm`, next to the existing `fileRef`:

```tsx
  const audioRef = useRef<HTMLInputElement>(null)
  const [prog, setProg] = useState<{ phase: 'converting' | 'transcribing'; percent?: number } | null>(null)
  const [elapsed, setElapsed] = useState(0)
```

(c) Add an elapsed-time ticker effect (below the existing phase-cycling `useEffect`):

```tsx
  useEffect(() => {
    if (!prog) { setElapsed(0); return }
    const t = setInterval(() => setElapsed((e) => e + 1), 1000)
    return () => clearInterval(t)
  }, [prog])
```

(d) Add the transcription handler (a new function inside the component):

```tsx
  async function transcribeAudio(file: File) {
    setError(null)
    setProg({ phase: 'converting' })
    try {
      const form = new FormData()
      form.set('audio', file)
      const res = await fetch('/api/transcribe', { method: 'POST', body: form })
      if (!res.ok) {
        const j = await res.json().catch(() => null)
        throw new Error(j?.error ?? `Transcription échouée (${res.status})`)
      }
      const reader = res.body!.getReader()
      const decoder = new TextDecoder()
      let buf = ''
      for (;;) {
        const { done, value } = await reader.read()
        if (done) break
        buf += decoder.decode(value, { stream: true })
        let nl: number
        while ((nl = buf.indexOf('\n')) !== -1) {
          const line = buf.slice(0, nl).trim()
          buf = buf.slice(nl + 1)
          if (!line) continue
          const evt = JSON.parse(line)
          if (evt.type === 'progress') setProg({ phase: evt.phase, percent: evt.percent })
          else if (evt.type === 'result') setText((t) => (t ? `${t}\n\n${evt.text}` : evt.text))
          else if (evt.type === 'error') throw new Error(evt.message)
        }
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Transcription échouée.')
    } finally {
      setProg(null)
      if (audioRef.current) audioRef.current.value = ''
    }
  }
```

(e) Render the audio input + progress. Add this block immediately AFTER the existing `.txt / .ics` attach `<div>` (the one containing the `Paperclip` icon, around `ingest-form.tsx:135-141`), and BEFORE the `{error && (...)}` block:

```tsx
        {kind === 'transcript' && (
          <div className="mt-3 flex flex-wrap items-center gap-3 rounded-xl border border-dashed border-border-strong bg-surface-2 px-4 py-3">
            <Microphone weight="bold" className="size-5 shrink-0 text-muted" />
            <label htmlFor="audio" className="text-sm text-muted">
              …ou transcrire un <span className="font-medium text-fg">enregistrement audio</span>
            </label>
            <input
              ref={audioRef}
              id="audio"
              type="file"
              accept="audio/*,video/*"
              disabled={prog !== null}
              onChange={(e) => { const f = e.target.files?.[0]; if (f) transcribeAudio(f) }}
              className="text-sm text-muted file:mr-3 file:rounded-md file:border-0 file:bg-surface file:px-3 file:py-1.5 file:text-sm file:font-medium file:text-fg file:shadow-sm hover:file:bg-border"
            />
          </div>
        )}

        {prog && <TranscribeProgress phase={prog.phase} percent={prog.percent} elapsed={elapsed} />}
```

(`Microphone` is already imported in this file — see `ingest-form.tsx:5`.)

- [ ] **Step 4: Verify the build/types**

Run: `npm run build`
Expected: compiles with no type errors.

- [ ] **Step 5: Verify in the browser (replay mode)**

Start the dev server (preview_start) and open `/ingest`.
- Confirm: with source type "Transcription" selected, the new "…ou transcrire un enregistrement audio" input appears; it is hidden for "Annonce / invitation".
- Confirm no console errors on load (preview_console_logs).
- (Full end-to-end progress-bar behavior requires whisper.cpp installed — verified in Task 3 Step 5. In replay mode a matching fixture returns instantly, so the bar flashes briefly; that is expected.)
- Screenshot the ingest panel showing the audio input.

- [ ] **Step 6: Commit**

```bash
git add src/app/ingest/ingest-form.tsx src/app/ingest/transcribe-progress.tsx src/app/globals.css
git commit -m "feat: audio upload + streamed transcription progress UI in ingest form"
```

---

## Self-Review

**Spec coverage:**
- Core principle (upstream of extract, no downstream change) → Global Constraints + Tasks 1/4/5. ✓
- Transcribe seam mirroring `llm.ts` (provider env, hash key, auto-record, replay-throw) → Tasks 1, 3. ✓
- whisper.cpp large-v3 Metal + ffmpeg → Task 3. ✓
- Transient upload, temp file, delete in finally, no storage → Task 3 (`runWhisper` finally) + Task 4 (bytes never persisted). ✓
- Streaming progress route → Task 4. ✓
- Client fill-for-review + progress UX (real bar, French phase label, waveform, elapsed) → Task 5. ✓
- `onProgress` callback interface → Tasks 1/3 signature, consumed in Task 4. ✓
- Testing: replay unit, hash, parser, arg builders, route → Tasks 1/2/4. Live path manual (documented). ✓
- Deferred Cloud Run STT → documented in Task 3 setup note + spec. ✓
- No DB / schema change → stated in Global Constraints; no task touches `schema.ts`. ✓

**Placeholder scan:** No TBD/TODO; every code step has complete code. The Task 1 `whisper` branch is an intentional, working stub explicitly replaced in Task 3 Step 2 (noted inline), not a placeholder.

**Type consistency:** `transcribe(audio, opts)`, `TranscribeProgress { phase, percent? }`, `audioHash`, `parseWhisperProgress`, `ffmpegArgs`, `whisperArgs` are used with identical names/signatures across Tasks 1–5. NDJSON event shape (`type`/`phase`/`percent`/`text`/`message`) is identical in route (Task 4) and client reader (Task 5). ✓
