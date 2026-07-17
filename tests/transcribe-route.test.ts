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
