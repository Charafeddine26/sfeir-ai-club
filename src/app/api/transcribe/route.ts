import { transcribe, type TranscribeProgress } from '@/lib/transcribe'

export const runtime = 'nodejs'

const MAX_BYTES = 200 * 1024 * 1024 // 200 MB

export async function POST(req: Request) {
  const form = await req.formData()
  const file = form.get('audio')
  if (!(file instanceof File) || file.size === 0) {
    return Response.json({ error: 'Aucun fichier audio fourni.' }, { status: 400 })
  }
  if (file.size > MAX_BYTES) {
    return Response.json({ error: 'Fichier trop volumineux (max 200 Mo).' }, { status: 400 })
  }
  const audio = Buffer.from(await file.arrayBuffer())

  const encoder = new TextEncoder()
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const send = (obj: unknown) => controller.enqueue(encoder.encode(JSON.stringify(obj) + '\n'))
      try {
        const text = await transcribe(audio, {
          lang: 'fr',
          onProgress: (p: TranscribeProgress) => send({ type: 'progress', ...p }),
        })
        send({ type: 'result', text })
      } catch (err) {
        send({ type: 'error', message: err instanceof Error ? err.message : 'Transcription échouée.' })
      } finally {
        controller.close()
      }
    },
  })

  return new Response(stream, {
    headers: { 'Content-Type': 'application/x-ndjson; charset=utf-8' },
  })
}
