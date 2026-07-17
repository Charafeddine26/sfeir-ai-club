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
