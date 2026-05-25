export type PlayerColor = 'red' | 'blue' | 'yellow' | 'green'

// Each player's 4 tokens. Position = -1 means "at home base" (not on board).
// Position 0-51 is the main track. Position 52-56 is the color-specific home column.
// Position 57 = reached center (finished).
export interface Token {
  id: number        // 0-3 within player
  position: number  // -1 = home base, 0-51 = track, 52-56 = home column, 57 = finished
}

export interface Player {
  color: PlayerColor
  tokens: Token[]
  isBot: boolean
  finished: boolean
}

// Main track start positions for each color
export const START_POSITIONS: Record<PlayerColor, number> = {
  red: 0,
  blue: 13,
  yellow: 26,
  green: 39,
}

// Position just before entering home column for each color
export const HOME_ENTRY: Record<PlayerColor, number> = {
  red: 50,
  blue: 11,
  yellow: 24,
  green: 37,
}

// Safe squares on the main track (stars + start positions)
export const SAFE_SQUARES = new Set([0, 8, 13, 21, 26, 34, 39, 47])

export function createPlayers(numHumans: number, totalPlayers: number): Player[] {
  const colors: PlayerColor[] = ['red', 'blue', 'yellow', 'green']
  return colors.slice(0, totalPlayers).map((color, i) => ({
    color,
    tokens: [0, 1, 2, 3].map((id) => ({ id, position: -1 })),
    isBot: i >= numHumans,
    finished: false,
  }))
}

// Advance a token by `steps` on the main track / home column
export function advanceToken(token: Token, steps: number, color: PlayerColor): number {
  const entry = HOME_ENTRY[color]
  const start = START_POSITIONS[color]

  if (token.position === -1) return -1 // can't move from base without 6

  let pos = token.position

  if (pos >= 52) {
    // Already in home column (52-56)
    const newPos = pos + steps
    return newPos > 57 ? pos : newPos // overshoot = invalid
  }

  for (let i = 0; i < steps; i++) {
    if (pos === entry) {
      // Enter home column
      pos = 52
    } else {
      pos = (pos + 1) % 52
      // Adjust for circular track alignment per color
      const adjusted = (pos - start + 52) % 52
      if (adjusted === 0 && i < steps - 1) {
        // Passed start, check entry
      }
    }
  }

  return pos > 57 ? token.position : pos
}

export function getValidMoves(player: Player, dice: number): Token[] {
  return player.tokens.filter((t) => {
    if (t.position === 57) return false // already done
    if (t.position === -1) return dice === 6
    const next = advanceToken(t, dice, player.color)
    return next !== t.position
  })
}

export function isSafeSquare(position: number): boolean {
  return position >= 52 || SAFE_SQUARES.has(position)
}

// Returns tokens from other players that occupy `position` (for capture check)
export function getCaptureTargets(position: number, currentColor: PlayerColor, allPlayers: Player[]): { player: Player; token: Token }[] {
  if (isSafeSquare(position)) return []
  const targets: { player: Player; token: Token }[] = []
  for (const p of allPlayers) {
    if (p.color === currentColor) continue
    for (const t of p.tokens) {
      if (t.position === position) targets.push({ player: p, token: t })
    }
  }
  return targets
}

export function checkWin(player: Player): boolean {
  return player.tokens.every((t) => t.position === 57)
}
