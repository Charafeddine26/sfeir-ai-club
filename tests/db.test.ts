import { describe, it, expect } from 'vitest'
import { db } from '@/db'
import { clubs } from '@/db/schema'
import { eq } from 'drizzle-orm'

describe('db schema', () => {
  it('inserts and reads a club', async () => {
    await db.delete(clubs).where(eq(clubs.slug, 'smoke-test'))
    const [row] = await db
      .insert(clubs)
      .values({ slug: 'smoke-test', name: 'Smoke Test Club', isFictional: true })
      .returning()
    expect(row.id).toBeTruthy()
    expect(row.isFictional).toBe(true)
    await db.delete(clubs).where(eq(clubs.id, row.id))
  })
})
