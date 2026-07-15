import { describe, it, expect, beforeEach, vi } from 'vitest'
import { mkdirSync, writeFileSync, rmSync } from 'node:fs'
import path from 'node:path'
import { z } from 'zod'
import { extractObject, inputHash, coerceJson, supportsStructuredStreaming } from '@/lib/llm'

const schema = z.object({ title: z.string() })

describe('supportsStructuredStreaming', () => {
  // Regression: the RAISE proxy has no structured-output support, so /api/extract must
  // NOT take the streamObject path for it (that path skips coerceJson/retry and yields
  // un-coerced field names like participants/tags → schema.parse 500). Only providers
  // with native structured output may stream.
  it('is true only for openai and anthropic', () => {
    vi.stubEnv('LLM_PROVIDER', 'openai'); expect(supportsStructuredStreaming()).toBe(true)
    vi.stubEnv('LLM_PROVIDER', 'anthropic'); expect(supportsStructuredStreaming()).toBe(true)
    vi.stubEnv('LLM_PROVIDER', 'raise'); expect(supportsStructuredStreaming()).toBe(false)
    vi.stubEnv('LLM_PROVIDER', 'replay'); expect(supportsStructuredStreaming()).toBe(false)
    vi.unstubAllEnvs()
  })
})
const REPLAY_DIR = path.join(process.cwd(), 'fixtures', 'replay')

describe('coerceJson', () => {
  it('parses raw JSON', () => {
    expect(coerceJson('{"a":1}')).toEqual({ a: 1 })
  })
  it('strips a ```json markdown fence', () => {
    expect(coerceJson('```json\n{"a":1}\n```')).toEqual({ a: 1 })
  })
  it('extracts the outermost object from surrounding prose', () => {
    expect(coerceJson('Voici le résultat : {"a":1} — voilà.')).toEqual({ a: 1 })
  })
  it('throws on text with no JSON object', () => {
    expect(() => coerceJson('pas de json ici')).toThrow()
  })
})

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
