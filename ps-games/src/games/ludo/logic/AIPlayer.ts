import type { Player, Token } from './LudoRules'
import { getValidMoves, advanceToken, getCaptureTargets } from './LudoRules'

// Returns the token the AI should move. Priority:
// 1. Move a token that captures an opponent
// 2. Move token out of home base (if dice=6)
// 3. Move the token closest to finish
export function aiChooseToken(player: Player, dice: number, allPlayers: Player[]): Token | null {
  const valid = getValidMoves(player, dice)
  if (valid.length === 0) return null

  // Priority 1: capture
  for (const t of valid) {
    if (t.position === -1) continue
    const next = advanceToken(t, dice, player.color)
    const captures = getCaptureTargets(next, player.color, allPlayers)
    if (captures.length > 0) return t
  }

  // Priority 2: move out of home
  const fromHome = valid.find((t) => t.position === -1)
  if (fromHome) return fromHome

  // Priority 3: move the token furthest along the track
  return valid.reduce((best, t) => {
    const bestPos = best.position === -1 ? -1 : normalizeProgress(best.position, player.color)
    const tPos = t.position === -1 ? -1 : normalizeProgress(t.position, player.color)
    return tPos > bestPos ? t : best
  })
}

// Returns how far along the track a token is (0-57 scale, color-adjusted)
function normalizeProgress(position: number, color: string): number {
  if (position >= 52) return position // home column already high numbers
  const starts: Record<string, number> = { red: 0, blue: 13, yellow: 26, green: 39 }
  const start = starts[color] ?? 0
  return (position - start + 52) % 52
}
