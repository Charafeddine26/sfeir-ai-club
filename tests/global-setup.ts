import 'dotenv/config'
import postgres from 'postgres'
import { drizzle } from 'drizzle-orm/postgres-js'
import { migrate } from 'drizzle-orm/postgres-js/migrator'
import { testDatabaseUrl } from './test-db-url'

// Runs once before the suite: ensure the isolated test database exists and has the schema
// (baseline migration creates the pgvector extension first). Keeps `npm test` off the
// app/seed database entirely — see tests/test-db-url.ts.
export default async function setup() {
  const url = testDatabaseUrl()
  const u = new URL(url)
  const dbName = u.pathname.replace(/^\//, '')

  // CREATE DATABASE can't run inside a transaction, so use the maintenance db + unsafe().
  const admin = postgres({
    host: u.hostname,
    port: Number(u.port || 5432),
    user: decodeURIComponent(u.username),
    password: decodeURIComponent(u.password),
    database: 'postgres',
    max: 1,
  })
  try {
    const exists = await admin`select 1 from pg_database where datname = ${dbName}`
    if (exists.length === 0) await admin.unsafe(`create database "${dbName}"`)
  } finally {
    await admin.end()
  }

  const client = postgres(url, { max: 1 })
  try {
    await migrate(drizzle(client), { migrationsFolder: './drizzle' })
  } finally {
    await client.end()
  }
}
