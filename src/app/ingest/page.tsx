import { IngestForm } from './ingest-form'

export default function IngestPage() {
  return (
    <main className="mx-auto max-w-5xl px-5 py-14">
      <p className="eyebrow">Nouveau brouillon</p>
      <h1 className="mt-2 font-display text-4xl font-bold tracking-tight text-fg">
        Ajouter un épisode
      </h1>
      <p className="mt-3 max-w-xl text-muted">
        Collez l’annonce d’un épisode ou une transcription brute. L’IA en prépare
        un brouillon structuré et bilingue ; vous le relisez et le validez avant
        publication.
      </p>
      <div className="mt-9">
        <IngestForm />
      </div>
    </main>
  )
}
