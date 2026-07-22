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
      ].filter(Boolean).join(' // '),
    }
  }

  return (
    <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 md:py-12 font-sans">
      {/* Swiss Architectural Hero Masthead */}
      <section className="relative overflow-hidden rounded-2xl border-2 border-border-strong bg-surface p-6 shadow-[5px_5px_0px_0px_var(--color-border-strong)] md:p-8 mb-10">
        <div className="pointer-events-none absolute -right-24 -top-24 size-96 rounded-full bg-accent/10 blur-3xl" />
        <div className="pointer-events-none absolute inset-0 bg-dot-matrix opacity-30" />

        {/* Blueprint Corner Ticks */}
        <span className="absolute top-2 left-3 select-none font-mono text-xs font-black text-border-strong">+</span>
        <span className="absolute top-2 right-3 select-none font-mono text-xs font-black text-border-strong">+</span>
        <span className="absolute bottom-2 left-3 select-none font-mono text-xs font-black text-border-strong">+</span>
        <span className="absolute bottom-2 right-3 select-none font-mono text-xs font-black text-border-strong">+</span>

        <div className="relative z-10">
          <div className="inline-flex items-center gap-2 rounded border border-border-strong bg-surface-2 px-3 py-1 font-mono text-[11px] font-bold text-fg shadow-xs">
            <span className="inline-block size-2 rounded-full bg-accent animate-pulse" />
            <span>STUDIO INGEST // {target ? "ENRICHISSEMENT D'ÉPISODE" : "NOUVEAU BROUILLON"}</span>
          </div>

          <h1 className="mt-4 font-display text-4xl font-black leading-tight tracking-tight text-fg sm:text-5xl">
            {target ? 'Ajouter la transcription' : 'Indexer un épisode'}
          </h1>
          <p className="mt-2 font-sans text-sm text-muted max-w-2xl">
            {target
              ? 'Collez la transcription de la session. L\'IA complète la page existante — synopsis, points clés, crédits — et vous validez avant publication.'
              : 'Collez l\'annonce d\'un épisode ou une transcription brute. L\'IA en prépare un brouillon structuré et bilingue ; vous le relisez et le validez avant publication.'}
          </p>
        </div>
      </section>

      {/* Main Ingest Form Console */}
      <IngestForm target={target} />
    </main>
  )
}
