import { createOpenAICompatible } from '@ai-sdk/openai-compatible'
import { createOpenAI } from '@ai-sdk/openai'
import { createAnthropic } from '@ai-sdk/anthropic'
import { generateObject, generateText } from 'ai'
import { createHash } from 'node:crypto'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { z } from 'zod'

const REPLAY_DIR = path.join(process.cwd(), 'fixtures', 'replay')

export function inputHash(text: string): string {
  return createHash('sha256').update(text.trim()).digest('hex')
}

function readReplay(hash: string): unknown | null {
  try {
    return JSON.parse(readFileSync(path.join(REPLAY_DIR, `${hash}.json`), 'utf8'))
  } catch {
    return null
  }
}

function writeReplay(hash: string, value: unknown): void {
  try {
    mkdirSync(REPLAY_DIR, { recursive: true })
    writeFileSync(path.join(REPLAY_DIR, `${hash}.json`), JSON.stringify(value, null, 2))
  } catch {
    // recording is best-effort; never break the pipeline over it
  }
}

export function chatModel() {
  const provider = process.env.LLM_PROVIDER ?? 'replay'
  if (provider === 'raise') {
    return createOpenAICompatible({
      name: 'raise',
      baseURL: process.env.RAISE_BASE_URL!,
      apiKey: process.env.RAISE_API_KEY!,
    }).chatModel(process.env.RAISE_MODEL!)
  }
  if (provider === 'openai') {
    return createOpenAI({ apiKey: process.env.OPENAI_API_KEY! })(process.env.OPENAI_MODEL ?? 'gpt-4.1-mini')
  }
  if (provider === 'anthropic') {
    return createAnthropic({ apiKey: process.env.ANTHROPIC_API_KEY! })(process.env.ANTHROPIC_MODEL ?? 'claude-sonnet-4-5')
  }
  return null // 'replay'
}

/**
 * Whether the active provider supports reliable structured streaming (streamObject).
 * Only openai/anthropic do. The RAISE proxy has no structured-output support, so it must
 * go through extractObject (generateText + coerceJson + retry) instead — see extractLive.
 */
export function supportsStructuredStreaming(): boolean {
  const provider = process.env.LLM_PROVIDER ?? 'replay'
  return provider === 'openai' || provider === 'anthropic'
}

type LiveModel = NonNullable<ReturnType<typeof chatModel>>

// Pull a JSON object out of possibly-chatty model text: strip a ```json fence if
// present, else take the outermost {...}. Exported for unit testing.
export function coerceJson(text: string): unknown {
  let t = text.trim()
  const fence = t.match(/```(?:json)?\s*([\s\S]*?)```/i)
  if (fence) t = fence[1].trim()
  const start = t.indexOf('{')
  const end = t.lastIndexOf('}')
  if (start !== -1 && end > start) t = t.slice(start, end + 1)
  return JSON.parse(t)
}

async function extractLive<T>(
  model: LiveModel,
  opts: { schema: z.ZodType<T>; system: string; input: string },
): Promise<T> {
  // openai/anthropic support native structured output — use it, it's most reliable.
  if ((process.env.LLM_PROVIDER ?? 'replay') !== 'raise') {
    const { object } = await generateObject({
      model,
      schema: opts.schema,
      system: opts.system,
      prompt: opts.input,
      abortSignal: AbortSignal.timeout(45_000),
    })
    return object
  }
  // The RAISE proxy has no structured-output support and its assistants ramble when
  // fed generateObject's verbose schema injection (AI_NoObjectGeneratedError ~half the
  // time). generateText + coercion + one retry is empirically reliable (8/8 measured).
  const jsonSchema = JSON.stringify(z.toJSONSchema(opts.schema))
  const system = `${opts.system}\n\nSCHÉMA JSON à respecter exactement :\n${jsonSchema}\n\nRappel : réponds UNIQUEMENT avec l'objet JSON brut conforme au schéma, rien d'autre.`
  let lastErr: unknown
  for (let attempt = 0; attempt < 2; attempt++) {
    const { text } = await generateText({
      model,
      system,
      prompt: opts.input,
      abortSignal: AbortSignal.timeout(45_000),
    })
    try {
      return opts.schema.parse(coerceJson(text))
    } catch (e) {
      lastErr = e
    }
  }
  throw lastErr
}

export async function extractObject<T>(opts: {
  schema: z.ZodType<T>
  system: string
  input: string
}): Promise<T> {
  const hash = inputHash(opts.input)
  const model = chatModel()

  if (!model) {
    const cached = readReplay(hash)
    if (cached === null) {
      throw new Error(`LLM_PROVIDER=replay but no fixture at fixtures/replay/${hash}.json`)
    }
    return opts.schema.parse(cached)
  }

  try {
    const object = await extractLive(model, opts)
    writeReplay(hash, object) // auto-record: every live success becomes demo insurance
    return object
  } catch (err) {
    const cached = readReplay(hash) // wifi/API died mid-demo → replay known input
    if (cached !== null) return opts.schema.parse(cached)
    throw err
  }
}
