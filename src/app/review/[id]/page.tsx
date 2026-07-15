import { notFound } from 'next/navigation'
import { db } from '@/db'
import { artifacts, clubs, episodes, people } from '@/db/schema'
import { eq, ne, and } from 'drizzle-orm'
import { normalizeName } from '@/lib/people'
import { ReviewForm } from './review-form'

function titleSimilarity(a: string, b: string): number {
  const ta = new Set(normalizeName(a).split(' ')), tb = new Set(normalizeName(b).split(' '))
  let hits = 0
  for (const t of ta) if (t.length > 2 && tb.has(t)) hits++
  return hits
}

export default async function ReviewPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const [draft] = await db.select().from(episodes).where(eq(episodes.id, id))
  if (!draft) notFound()
  const allClubs = await db.select().from(clubs)
  const roster = await db.select().from(people)
  const draftArtifacts = await db.select().from(artifacts).where(eq(artifacts.episodeId, id))
  // attach candidates, pre-sorted by the ONLY matching heuristic allowed (spec §5.2):
  // title-token overlap, ties broken by recency
  const others = (await db.select().from(episodes).where(and(ne(episodes.id, id), ne(episodes.status, 'draft'))))
    .map((e) => ({ id: e.id, title: e.title, score: titleSimilarity(e.title, draft.title), createdAt: e.createdAt }))
    .sort((a, b) => b.score - a.score || b.createdAt.getTime() - a.createdAt.getTime())
  return (
    <ReviewForm
      draft={draft}
      clubs={allClubs}
      roster={roster}
      attachCandidates={others.map((o) => ({ id: o.id, title: o.title }))}
      draftArtifacts={draftArtifacts.map((a) => ({ kind: a.kind, url: a.url, label: a.label }))}
    />
  )
}
