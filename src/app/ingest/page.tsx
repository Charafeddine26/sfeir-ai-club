import { eq } from 'drizzle-orm'
import { notFound } from 'next/navigation'
import { db } from '@/db'
import { episodes, clubs } from '@/db/schema'
import { formatDateShort, isUpcoming } from '@/lib/format'
import { IngestForm, type AttachTarget } from './ingest-form'

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export default async function IngestPage({ searchParams }: {
  searchParams: Promise<{ episode?: string }>
}) {
  const { episode } = await searchParams

  let target: AttachTarget | null = null
  if (episode) {
    if (!UUID_RE.test(episode)) notFound()
    const [ep] = await db.select().from(episodes).where(eq(episodes.id, episode))
    if (!ep) notFound()
    if (!isUpcoming(ep.date)) notFound()
    const [club] = ep.clubId ? await db.select().from(clubs).where(eq(clubs.id, ep.clubId)) : [null]
    target = {
      id: ep.id,
      label: [
        ep.episodeNumber != null ? `Épisode ${ep.episodeNumber}` : null,
        ep.title || 'Sans titre',
        club?.name ?? null,
        formatDateShort(ep.date),
      ].filter(Boolean).join(' — '),
    }
  }

  return (
    <main className="mx-auto max-w-5xl px-5 py-14">
      <p className="eyebrow">{target ? 'Enrichir un épisode' : 'Nouveau brouillon'}</p>
      <h1 className="mt-2 font-display text-4xl font-bold tracking-tight text-fg">
        {target ? 'Ajouter la transcription' : 'Ajouter un épisode'}
      </h1>
      <p className="mt-3 max-w-xl text-muted">
        {target
          ? 'Collez la transcription de la session. L’IA complète la page existante — synopsis, points clés, crédits — et vous validez avant publication.'
          : 'Collez l’annonce d’un épisode ou une transcription brute. L’IA en prépare un brouillon structuré et bilingue ; vous le relisez et le validez avant publication.'}
      </p>
      <div className="mt-9">
        <IngestForm target={target} />
      </div>
    </main>
  )
}
