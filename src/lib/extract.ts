import { extractObject } from './llm'
import { inviteExtraction, transcriptExtraction, type InviteExtraction, type TranscriptExtraction } from './schemas'
import { inviteSystem, transcriptSystem } from './prompts'

export function extractInvite(text: string, rosterNames: string[]): Promise<InviteExtraction> {
  return extractObject({ schema: inviteExtraction, system: inviteSystem(rosterNames), input: text })
}

export function extractTranscript(text: string, rosterNames: string[]): Promise<TranscriptExtraction> {
  return extractObject({ schema: transcriptExtraction, system: transcriptSystem(rosterNames), input: text })
}
