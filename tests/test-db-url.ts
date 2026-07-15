// Single source of truth for the ISOLATED test database URL.
//
// Integration tests truncate tables (approve/ingest/search) — they must NEVER run against
// the app/seed database, or `npm test` silently empties the demo archive. This derives a
// sibling "*_test" database from DATABASE_URL (or honours an explicit TEST_DATABASE_URL).
export function testDatabaseUrl(): string {
  if (process.env.TEST_DATABASE_URL) return process.env.TEST_DATABASE_URL
  const base = process.env.DATABASE_URL ?? 'postgres://postgres:postgres@localhost:5433/clubarchive'
  try {
    const u = new URL(base)
    const name = u.pathname.replace(/^\//, '') || 'clubarchive'
    u.pathname = `/${name.endsWith('_test') ? name : `${name}_test`}`
    return u.toString()
  } catch {
    return 'postgres://postgres:postgres@localhost:5433/clubarchive_test'
  }
}
