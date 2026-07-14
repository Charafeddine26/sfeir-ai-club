export function normalizeName(name: string): string {
  return name
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .replace(/[^a-z\s'-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

type RosterEntry = { id: string; displayName: string }

export function bestPersonMatch(roster: RosterEntry[], extractedName: string): RosterEntry | null {
  const target = normalizeName(extractedName)
  if (!target) return null
  const targetTokens = target.split(' ')
  const targetLast = targetTokens[targetTokens.length - 1]

  let best: { entry: RosterEntry; score: number } | null = null
  for (const entry of roster) {
    const cand = normalizeName(entry.displayName)
    const candTokens = cand.split(' ')
    const candLast = candTokens[candTokens.length - 1]
    let score = 0
    if (cand === target) score = 1
    else if (candLast === targetLast && candLast.length > 2) {
      // same last name; first-token initial match strengthens it
      const sameInitial = candTokens[0][0] === targetTokens[0][0]
      score = sameInitial ? 0.8 : 0.6
    }
    if (score > 0 && (!best || score > best.score)) best = { entry, score }
  }
  return best && best.score >= 0.6 ? best.entry : null
}
