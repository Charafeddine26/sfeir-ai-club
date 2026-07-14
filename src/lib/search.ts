import { db } from '@/db'
import { clubs, episodes, topics, episodeTopics, credits, people } from '@/db/schema'
import { and, eq, ilike, or, sql, desc } from 'drizzle-orm'

export async function searchEpisodes(q: string) {
  const needle = `%${q.trim()}%`
  if (!q.trim()) return []
  const rows = await db
    .selectDistinct({
      id: episodes.id, title: episodes.title, clubName: clubs.name,
      date: episodes.date, synopsisFr: episodes.synopsisFr,
    })
    .from(episodes)
    .leftJoin(clubs, eq(episodes.clubId, clubs.id))
    .leftJoin(episodeTopics, eq(episodeTopics.episodeId, episodes.id))
    .leftJoin(topics, eq(topics.id, episodeTopics.topicId))
    .leftJoin(credits, eq(credits.episodeId, episodes.id))
    .leftJoin(people, eq(people.id, credits.personId))
    .where(and(
      eq(episodes.status, 'published'),
      or(
        ilike(episodes.title, needle),
        ilike(episodes.synopsisFr, needle),
        ilike(episodes.synopsisEn, needle),
        sql`array_to_string(${episodes.keyTakeaways}, ' ') ILIKE ${needle}`,
        ilike(topics.name, needle),
        ilike(people.displayName, needle),
      ),
    ))
    .orderBy(desc(episodes.date))
  return rows
}
