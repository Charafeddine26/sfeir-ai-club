import { createHash } from 'node:crypto'
import { spawn } from 'node:child_process'
import { mkdirSync, readFileSync, writeFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'

const AUDIO_REPLAY_DIR = path.join(process.cwd(), 'fixtures', 'replay', 'audio')

export type TranscribeProgress = { phase: 'converting' | 'transcribing'; percent?: number }

export function audioHash(audio: Buffer): string {
  return createHash('sha256').update(audio).digest('hex')
}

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

function runProcess(
  cmd: string,
  args: string[],
  onStderrLine?: (line: string) => void,
): Promise<void> {
  return new Promise((resolve, reject) => {
    let proc
    try {
      proc = spawn(cmd, args, { stdio: ['ignore', 'ignore', 'pipe'] })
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
    proc.on('close', (code) => {
      if (buf.length > 0) onStderrLine?.(buf)
      code === 0 ? resolve() : reject(new Error(`"${cmd}" a quitté avec le code ${code}`))
    })
  })
}

async function runWhisper(
  audio: Buffer,
  opts: { lang?: string; onProgress?: (p: TranscribeProgress) => void },
): Promise<string> {
  const model = process.env.WHISPER_MODEL
  if (!model) throw new Error('WHISPER_MODEL non défini (chemin du modèle GGML whisper.cpp)')
  const bin = process.env.WHISPER_BIN ?? 'whisper-cli'

  const base = path.join(
    tmpdir(),
    `stt-${audioHash(audio).slice(0, 16)}-${process.pid}-${Math.random().toString(36).slice(2, 8)}`,
  )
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

    try {
      return readFileSync(txtPath, 'utf8').trim()
    } catch (e) {
      if ((e as NodeJS.ErrnoException).code === 'ENOENT') return ''
      throw e
    }
  } finally {
    // no binary storage — always discard temp audio/output
    for (const f of [inPath, wavPath, txtPath]) rmSync(f, { force: true })
  }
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

  // provider === 'whisper'
  try {
    const text = await runWhisper(audio, opts)
    if (text.trim()) writeAudioReplay(hash, text) // auto-record: live success becomes demo insurance
    return text
  } catch (err) {
    const cached = readAudioReplay(hash) // whisper/ffmpeg died → replay a known recording
    if (cached !== null) return cached
    throw err
  }
}
