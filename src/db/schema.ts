import {
  pgTable, uuid, text, integer, boolean, timestamp, jsonb, primaryKey, vector,
} from 'drizzle-orm/pg-core'

export const clubs = pgTable('clubs', {
  id: uuid('id').primaryKey().defaultRandom(),
  slug: text('slug').notNull().unique(),
  name: text('name').notNull(),
  tagline: text('tagline'),
  description: text('description'),
  scheduleNote: text('schedule_note'),
  isFictional: boolean('is_fictional').notNull().default(false),
})

export const people = pgTable('people', {
  id: uuid('id').primaryKey().defaultRandom(),
  displayName: text('display_name').notNull(),
  normalizedName: text('normalized_name').notNull().unique(),
  email: text('email'),
})

export type DraftCredit = { name: string; role: 'presenter' | 'co_presenter' | 'organizer'; suggestedPersonId: string | null }

export const episodes = pgTable('episodes', {
  id: uuid('id').primaryKey().defaultRandom(),
  clubId: uuid('club_id').references(() => clubs.id), // nullable: resolved at review
  episodeNumber: integer('episode_number'),
  title: text('title').notNull().default(''),
  date: timestamp('date', { withTimezone: true }), // nullable: manual for pasted prose
  format: text('format'),
  locationOnsite: text('location_onsite'),
  locationRemote: text('location_remote'),
  synopsisFr: text('synopsis_fr'),
  synopsisEn: text('synopsis_en'),
  keyTakeaways: text('key_takeaways').array().notNull().default([]),
  audienceLists: text('audience_lists').array().notNull().default([]),
  status: text('status', { enum: ['draft', 'published'] }).notNull().default('draft'),
  sourceKind: text('source_kind', { enum: ['invite', 'transcript', 'manual'] }).notNull().default('manual'),
  rawSource: text('raw_source'),
  // transcript attached later to an announced/manual episode (spec 2026-07-15 Part 1);
  // rawSource + sourceKind keep describing how the episode was BORN
  rawTranscript: text('raw_transcript'),
  draftCredits: jsonb('draft_credits').$type<DraftCredit[]>().notNull().default([]),
  draftTopics: text('draft_topics').array().notNull().default([]),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
})

export const credits = pgTable('credits', {
  episodeId: uuid('episode_id').notNull().references(() => episodes.id, { onDelete: 'cascade' }),
  personId: uuid('person_id').notNull().references(() => people.id, { onDelete: 'cascade' }),
  role: text('role', { enum: ['presenter', 'co_presenter', 'organizer'] }).notNull(),
}, (t) => [primaryKey({ columns: [t.episodeId, t.personId, t.role] })])

export const topics = pgTable('topics', {
  id: uuid('id').primaryKey().defaultRandom(),
  slug: text('slug').notNull().unique(),
  name: text('name').notNull(),
})

export const episodeTopics = pgTable('episode_topics', {
  episodeId: uuid('episode_id').notNull().references(() => episodes.id, { onDelete: 'cascade' }),
  topicId: uuid('topic_id').notNull().references(() => topics.id, { onDelete: 'cascade' }),
}, (t) => [primaryKey({ columns: [t.episodeId, t.topicId] })])

export const artifacts = pgTable('artifacts', {
  id: uuid('id').primaryKey().defaultRandom(),
  episodeId: uuid('episode_id').notNull().references(() => episodes.id, { onDelete: 'cascade' }),
  kind: text('kind', { enum: ['slides', 'repo', 'recording', 'other'] }).notNull(),
  url: text('url').notNull(),
  label: text('label'),
})

export const episodeEmbeddings = pgTable('episode_embeddings', {
  episodeId: uuid('episode_id').primaryKey().references(() => episodes.id, { onDelete: 'cascade' }),
  embedding: vector('embedding', { dimensions: 768 }).notNull(),
})

export type Club = typeof clubs.$inferSelect
export type Person = typeof people.$inferSelect
export type Episode = typeof episodes.$inferSelect
export type Credit = typeof credits.$inferSelect
export type Topic = typeof topics.$inferSelect
export type Artifact = typeof artifacts.$inferSelect
