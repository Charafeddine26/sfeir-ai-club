import { describe, it, expect, afterEach } from 'vitest'
import { mkdirSync, writeFileSync, rmSync } from 'node:fs'
import path from 'node:path'
import { transcribe, audioHash, parseWhisperProgress, ffmpegArgs, whisperArgs } from '@/lib/transcribe'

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
