import { db } from '@/db'
import { clubs, episodes, credits, people, topics, episodeTopics } from '@/db/schema'
import { and, eq, desc, inArray } from 'drizzle-orm'
import { isUpcoming } from './format'
import type { EpisodeCardData } from '@/components/ui'
import type { Episode } from '@/db/schema'

/** Batch presenters + topics for a set of episodes into card data. */
export async function toCards(rows: Episode[]): Promise<EpisodeCardData[]> {
  if (rows.length === 0) return []
  const ids = rows.map((r) => r.id)
  const clubIds = [...new Set(rows.map((r) => r.clubId).filter(Boolean))] as string[]

  const clubRows = clubIds.length
    ? await db.select({ id: clubs.id, name: clubs.name }).from(clubs).where(inArray(clubs.id, clubIds))
    : []
  const clubName = new Map(clubRows.map((c) => [c.id, c.name]))

  const creditRows = await db
    .select({ episodeId: credits.episodeId, name: people.displayName, role: credits.role })
    .from(credits)
    .innerJoin(people, eq(people.id, credits.personId))
    .where(inArray(credits.episodeId, ids))
  const topicRows = await db
    .select({ episodeId: episodeTopics.episodeId, name: topics.name })
    .from(episodeTopics)
    .innerJoin(topics, eq(topics.id, episodeTopics.topicId))
    .where(inArray(episodeTopics.episodeId, ids))

  const presentersBy = new Map<string, string[]>()
  for (const c of creditRows) {
    if (c.role === 'organizer') continue
    if (!presentersBy.has(c.episodeId)) presentersBy.set(c.episodeId, [])
    presentersBy.get(c.episodeId)!.push(c.name)
  }
  const topicsBy = new Map<string, string[]>()
  for (const t of topicRows) {
    if (!topicsBy.has(t.episodeId)) topicsBy.set(t.episodeId, [])
    topicsBy.get(t.episodeId)!.push(t.name)
  }

  return rows.map((r) => ({
    id: r.id,
    episodeNumber: r.episodeNumber,
    title: r.title,
    date: r.date,
    clubName: r.clubId ? clubName.get(r.clubId) ?? null : null,
    presenters: presentersBy.get(r.id) ?? [],
    topics: topicsBy.get(r.id) ?? [],
    upcoming: isUpcoming(r.date),
  }))
}

/** Home: clubs with episode counts, plus upcoming/latest rails. */
export async function getHomeData() {
  const allClubs = await db.select().from(clubs)
  const published = await db.select().from(episodes).where(eq(episodes.status, 'published'))
  const countByClub = new Map<string, number>()
  for (const e of published) if (e.clubId) countByClub.set(e.clubId, (countByClub.get(e.clubId) ?? 0) + 1)

  const upcoming = published
    .filter((e) => isUpcoming(e.date))
    .sort((a, b) => (a.date?.getTime() ?? 0) - (b.date?.getTime() ?? 0))
  const latest = published
    .filter((e) => !isUpcoming(e.date))
    .sort((a, b) => (b.date?.getTime() ?? 0) - (a.date?.getTime() ?? 0))
    .slice(0, 8)

  return {
    clubs: allClubs
      .map((c) => ({ ...c, episodeCount: countByClub.get(c.id) ?? 0 }))
      .sort((a, b) => b.episodeCount - a.episodeCount),
    upcoming: await toCards(upcoming),
    latest: await toCards(latest),
  }
}

export async function getClubBySlug(slug: string) {
  const [club] = await db.select().from(clubs).where(eq(clubs.slug, slug))
  if (!club) return null
  const eps = await db
    .select()
    .from(episodes)
    .where(and(eq(episodes.clubId, club.id), eq(episodes.status, 'published')))
    .orderBy(desc(episodes.episodeNumber), desc(episodes.date))
  const cards = await toCards(eps)
  return {
    club,
    upcoming: cards.filter((c) => c.upcoming),
    past: cards.filter((c) => !c.upcoming),
  }
}

export async function getPersonById(id: string) {
  const [person] = await db.select().from(people).where(eq(people.id, id))
  if (!person) return null
  const rows = await db
    .select({ episode: episodes, role: credits.role })
    .from(credits)
    .innerJoin(episodes, eq(episodes.id, credits.episodeId))
    .where(and(eq(credits.personId, id), eq(episodes.status, 'published')))
    .orderBy(desc(episodes.date))
  const cards = await toCards(rows.map((r) => r.episode))
  const roleById = new Map(rows.map((r) => [r.episode.id, r.role]))
  return { person, credits: cards.map((c) => ({ ...c, role: roleById.get(c.id)! })) }
}

export async function getTopicBySlug(slug: string) {
  const [topic] = await db.select().from(topics).where(eq(topics.slug, slug))
  if (!topic) return null
  const eps = await db
    .select({ episode: episodes })
    .from(episodeTopics)
    .innerJoin(episodes, eq(episodes.id, episodeTopics.episodeId))
    .where(and(eq(episodeTopics.topicId, topic.id), eq(episodes.status, 'published')))
    .orderBy(desc(episodes.date))
  return { topic, episodes: await toCards(eps.map((r) => r.episode)) }
}

export type CalendarItemData = EpisodeCardData & {
  clubSlug: string | null
  synopsis: string | null
  location: string | null
  rawTranscript: string | null
  status: string
}

export async function getCalendarData(filterClubSlug?: string) {
  const allClubs = await db.select().from(clubs)
  
  let targetClubId: string | null = null
  if (filterClubSlug) {
    const club = allClubs.find((c) => c.slug === filterClubSlug)
    if (club) targetClubId = club.id
  }

  const allEps = await db.select().from(episodes)
  const filteredEps = allEps.filter((e) => {
    if (!e.date) return false
    if (targetClubId && e.clubId !== targetClubId) return false
    return true
  })

  const cards = await toCards(filteredEps)
  const cardById = new Map(cards.map((c) => [c.id, c]))
  const clubSlugMap = new Map(allClubs.map((c) => [c.id, c.slug]))

  const fullCalendarItems: CalendarItemData[] = filteredEps.map((e) => {
    const card = cardById.get(e.id)!
    return {
      ...card,
      clubSlug: e.clubId ? clubSlugMap.get(e.clubId) ?? null : null,
      synopsis: e.synopsisFr || e.synopsisEn || null,
      location: e.locationOnsite || e.locationRemote || null,
      rawTranscript: e.rawTranscript,
      status: e.status,
    }
  })

  // Sort upcoming ascending (nearest first), past descending (most recent first)
  const upcoming = fullCalendarItems
    .filter((e) => isUpcoming(e.date))
    .sort((a, b) => (a.date?.getTime() ?? 0) - (b.date?.getTime() ?? 0))

  const past = fullCalendarItems
    .filter((e) => !isUpcoming(e.date))
    .sort((a, b) => (b.date?.getTime() ?? 0) - (a.date?.getTime() ?? 0))

  return {
    clubs: allClubs.map((c) => ({ id: c.id, name: c.name, slug: c.slug })),
    allEpisodes: fullCalendarItems,
    upcoming,
    past,
  }
}

