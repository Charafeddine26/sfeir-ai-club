'use server'

import { redirect } from 'next/navigation'
import { ingest } from '@/lib/ingest'

export async function ingestAction(formData: FormData): Promise<void> {
  const kind = formData.get('kind') === 'transcript' ? 'transcript' as const : 'invite' as const
  const text = String(formData.get('text') ?? '')
  const file = formData.get('file') as File | null

  let icsRaw: string | undefined
  let bodyText = text
  if (file && file.size > 0) {
    const content = await file.text() // .txt or .ics only — text, never binary (spec §4)
    if (file.name.toLowerCase().endsWith('.ics')) icsRaw = content
    else bodyText = bodyText ? `${bodyText}\n\n${content}` : content
  }
  if (!bodyText.trim() && !icsRaw) throw new Error('Aucun contenu fourni')

  const id = await ingest({ kind, text: bodyText, icsRaw })
  redirect(`/review/${id}`)
}
