import { createHash } from 'node:crypto'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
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
