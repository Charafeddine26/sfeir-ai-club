import { db } from '@/db'
import { episodes, clubs, credits, people } from '@/db/schema'
import { eq } from 'drizzle-orm'
import { formatEpisodeDate } from './format'

export function buildEpisodeCard(e: {
  title: string; clubName: string | null; dateLabel: string; presenters: string[]; url: string
}) {
  return {
    text: `📚 Nouvel épisode dans l'archive : ${e.title}`,
    cardsV2: [{
      cardId: 'episode-published',
      card: {
        header: { title: `🎬 ${e.title}`, subtitle: e.clubName ?? '' },
        sections: [{
          widgets: [
            { decoratedText: { topLabel: 'Quand', text: e.dateLabel } },
            { decoratedText: { topLabel: 'Présenté par', text: e.presenters.join(', ') || '—' } },
            { buttonList: { buttons: [{ text: "Voir l'épisode", onClick: { openLink: { url: e.url } } }] } },
          ],
        }],
      },
    }],
  }
}

export async function notifyEpisodePublished(episodeId: string): Promise<void> {
  const [ep] = await db.select().from(episodes).where(eq(episodes.id, episodeId))
  if (!ep) return
  const [club] = ep.clubId ? await db.select().from(clubs).where(eq(clubs.id, ep.clubId)) : [null]
  const creditRows = await db.select({ name: people.displayName, role: credits.role })
    .from(credits).innerJoin(people, eq(credits.personId, people.id))
    .where(eq(credits.episodeId, episodeId))
  const card = buildEpisodeCard({
    title: ep.title,
    clubName: club?.name ?? null,
    dateLabel: formatEpisodeDate(ep.date),
    presenters: creditRows.filter((c) => c.role !== 'organizer').map((c) => c.name),
    url: `${process.env.APP_BASE_URL ?? 'http://localhost:3000'}/episodes/${ep.id}`,
  })
  const webhook = process.env.CHAT_WEBHOOK_URL // presence decides transport — spec §3.2
  if (!webhook) { console.log('[notifier] card:', JSON.stringify(card, null, 2)); return }
  try {
    await fetch(webhook, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json; charset=UTF-8' },
      body: JSON.stringify(card),
    })
  } catch (err) {
    console.error('[notifier] webhook failed (publish still succeeded):', err)
  }
}
