import { streamObject } from 'ai'
import { chatModel, extractObject, supportsStructuredStreaming } from '@/lib/llm'
import { inviteExtraction, transcriptExtraction } from '@/lib/schemas'
import { inviteSystem, transcriptSystem } from '@/lib/prompts'
import { deriveProse, rosterNames, type IngestInput } from '@/lib/ingest'

export async function POST(req: Request) {
  const { kind, text, icsRaw } = (await req.json()) as {
    kind: 'invite' | 'transcript'
    text: string
    icsRaw?: string
  }
  const input: IngestInput = { kind, text, icsRaw }
  const roster = await rosterNames()
  const prose = deriveProse(input)
  // Stream only for providers with native structured output (openai/anthropic). RAISE and
  // replay go through extractObject, which coerces/retries; streamObject would emit
  // un-coerced JSON the proxy can't schema-constrain (wrong field names → persist 500).
  const model = supportsStructuredStreaming() ? chatModel() : null

  // Branch on kind so each schema keeps a concrete type (union won't unify the generic).
  if (kind === 'invite') {
    const system = inviteSystem(roster)
    if (!model) return Response.json(await extractObject({ schema: inviteExtraction, system, input: prose }))
    return streamObject({ model, schema: inviteExtraction, system, prompt: prose }).toTextStreamResponse()
  }
  const system = transcriptSystem(roster)
  if (!model) return Response.json(await extractObject({ schema: transcriptExtraction, system, input: prose }))
  return streamObject({ model, schema: transcriptExtraction, system, prompt: prose }).toTextStreamResponse()
}
