import { describe, it, expect, beforeEach, vi } from 'vitest'
import { mkdirSync, writeFileSync, rmSync } from 'node:fs'
import path from 'node:path'
import { z } from 'zod'
import { extractObject, inputHash } from '@/lib/llm'

const schema = z.object({ title: z.string() })
const REPLAY_DIR = path.join(process.cwd(), 'fixtures', 'replay')

describe('extractObject in replay mode', () => {
  beforeEach(() => {
    vi.stubEnv('LLM_PROVIDER', 'replay')
    mkdirSync(REPLAY_DIR, { recursive: true })
  })

  it('serves a fixture keyed by input hash', async () => {
    const input = 'unit-test input téxt' // trimmed+hashed as-is
    const file = path.join(REPLAY_DIR, `${inputHash(input)}.json`)
    writeFileSync(file, JSON.stringify({ title: 'Fixture Title' }))
    const out = await extractObject({ schema, system: 'irrelevant', input })
    expect(out.title).toBe('Fixture Title')
    rmSync(file)
  })

  it('throws a clear error when no fixture exists', async () => {
    await expect(
      extractObject({ schema, system: 'irrelevant', input: 'no fixture for this' }),
    ).rejects.toThrow(/replay/i)
  })

  it('rejects a fixture that does not match the schema', async () => {
    const input = 'bad fixture input'
    const file = path.join(REPLAY_DIR, `${inputHash(input)}.json`)
    writeFileSync(file, JSON.stringify({ nope: 1 }))
    await expect(extractObject({ schema, system: 'x', input })).rejects.toThrow()
    rmSync(file)
  })
})
