import { z } from 'zod'

export const creditSchema = z.object({
  name: z.string().describe('Full name exactly as written; match against the known-people roster when clearly the same person'),
  role: z.enum(['presenter', 'co_presenter', 'organizer']),
})

export const inviteExtraction = z.object({
  club: z.string().describe('Club name as written in the announcement'),
  episodeNumber: z.number().int().nullable(),
  title: z.string().describe('Episode title without emojis or club prefix'),
  synopsisFr: z.string().describe('Clean French synopsis, 2-5 sentences, rewritten from the announcement'),
  synopsisEn: z.string().describe('English translation of the synopsis'),
  credits: z.array(creditSchema),
  topics: z.array(z.string()).describe('3-8 technical topics'),
  format: z.string().nullable().describe("e.g. 'midi' for a lunch session, else null"),
  audienceLists: z.array(z.string()).describe('Distribution list addresses the announcement was sent to; never individual people'),
})
export type InviteExtraction = z.infer<typeof inviteExtraction>

export const transcriptExtraction = z.object({
  title: z.string(),
  synopsisFr: z.string(),
  synopsisEn: z.string(),
  keyTakeaways: z.array(z.string()).describe('3-6 concrete takeaways, French'),
  credits: z.array(creditSchema),
  topics: z.array(z.string()),
})
export type TranscriptExtraction = z.infer<typeof transcriptExtraction>
