import type { DraftCredit } from '@/db/schema'
import { bestPersonMatch, normalizeName } from './people'
import { slugify } from './format'

type RosterEntry = { id: string; displayName: string }
type IncomingCredit = { name: string; role: DraftCredit['role']; suggestedPersonId?: string | null }

/** Union credits by normalized name. Existing entries win (role + suggestion kept);
 *  new names keep their explicit suggestion or get one from the roster. */
export function unionCredits(
  existing: DraftCredit[],
  incoming: IncomingCredit[],
  roster: RosterEntry[],
): DraftCredit[] {
  const out = [...existing]
  const seen = new Set(existing.map((c) => normalizeName(c.name)))
  for (const c of incoming) {
    const key = normalizeName(c.name)
    if (!key || seen.has(key)) continue
    seen.add(key)
    out.push({
      name: c.name,
      role: c.role,
      suggestedPersonId: c.suggestedPersonId ?? bestPersonMatch(roster, c.name)?.id ?? null,
    })
  }
  return out
}

/** Union topic labels, deduped by slug. Existing labels win. */
export function unionTopics(existing: string[], incoming: string[]): string[] {
  const out = [...existing]
  const seen = new Set(existing.map(slugify))
  for (const t of incoming) {
    const key = slugify(t)
    if (!key || seen.has(key)) continue
    seen.add(key)
    out.push(t)
  }
  return out
}
