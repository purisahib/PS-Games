import Phaser from 'phaser'
import type { PlayerColor } from '../logic/LudoRules'
import { START_POSITIONS, SAFE_SQUARES } from '../logic/LudoRules'

export const CELL = 40
export const BOARD_SIZE = 15 * CELL

const COLOR_HEX: Record<PlayerColor, number> = {
  red: 0xe74c3c,
  blue: 0x3b82f6,
  yellow: 0xf59e0b,
  green: 0x22c55e,
}

const HOME_AREAS: Record<PlayerColor, Array<[number, number]>> = {
  red:    [[0,0],[0,1],[0,2],[0,3],[0,4],[0,5],[1,0],[1,1],[1,2],[1,3],[1,4],[1,5],[2,0],[2,1],[2,2],[2,3],[2,4],[2,5],[3,0],[3,1],[3,2],[3,3],[3,4],[3,5],[4,0],[4,1],[4,2],[4,3],[4,4],[4,5],[5,0],[5,1],[5,2],[5,3],[5,4],[5,5]],
  blue:   [[0,9],[0,10],[0,11],[0,12],[0,13],[0,14],[1,9],[1,10],[1,11],[1,12],[1,13],[1,14],[2,9],[2,10],[2,11],[2,12],[2,13],[2,14],[3,9],[3,10],[3,11],[3,12],[3,13],[3,14],[4,9],[4,10],[4,11],[4,12],[4,13],[4,14],[5,9],[5,10],[5,11],[5,12],[5,13],[5,14]],
  yellow: [[9,0],[9,1],[9,2],[9,3],[9,4],[9,5],[10,0],[10,1],[10,2],[10,3],[10,4],[10,5],[11,0],[11,1],[11,2],[11,3],[11,4],[11,5],[12,0],[12,1],[12,2],[12,3],[12,4],[12,5],[13,0],[13,1],[13,2],[13,3],[13,4],[13,5],[14,0],[14,1],[14,2],[14,3],[14,4],[14,5]],
  green:  [[9,9],[9,10],[9,11],[9,12],[9,13],[9,14],[10,9],[10,10],[10,11],[10,12],[10,13],[10,14],[11,9],[11,10],[11,11],[11,12],[11,13],[11,14],[12,9],[12,10],[12,11],[12,12],[12,13],[12,14],[13,9],[13,10],[13,11],[13,12],[13,13],[13,14],[14,9],[14,10],[14,11],[14,12],[14,13],[14,14]],
}

export const TRACK_CELLS: Array<[number, number]> = [
  [6,0],[6,1],[6,2],[6,3],[6,4],[6,5],
  [5,5],[4,5],[3,5],[2,5],[1,5],[0,5],
  [0,6],[0,7],[0,8],
  [1,8],[2,8],[3,8],[4,8],[5,8],
  [6,8],[6,9],[6,10],[6,11],[6,12],[6,13],[6,14],
  [8,14],[8,13],[8,12],[8,11],[8,10],[8,9],[8,8],
  [9,8],[10,8],[11,8],[12,8],[13,8],[14,8],
  [14,7],[14,6],
  [13,6],[12,6],[11,6],[10,6],[9,6],
  [8,6],[8,5],[8,4],[8,3],[8,2],[8,1],[8,0],
  [7,0],[7,1],[7,2],[7,3],[7,4],[7,5],
]

export const HOME_COL_CELLS: Record<PlayerColor, Array<[number, number]>> = {
  red:    [[7,1],[7,2],[7,3],[7,4],[7,5],[7,6]],
  blue:   [[1,7],[2,7],[3,7],[4,7],[5,7],[6,7]],
  yellow: [[7,13],[7,12],[7,11],[7,10],[7,9],[7,8]],
  green:  [[13,7],[12,7],[11,7],[10,7],[9,7],[8,7]],
}

export function cellToPixel(row: number, col: number) {
  return { x: col * CELL + CELL / 2, y: row * CELL + CELL / 2 }
}

export function trackIndexToPixel(position: number, color: PlayerColor) {
  if (position === -1) return { x: -999, y: -999 }
  if (position === 57) return cellToPixel(7, 7)
  if (position >= 52) {
    const cell = HOME_COL_CELLS[color][position - 52]
    return cellToPixel(cell[0], cell[1])
  }
  const start = START_POSITIONS[color]
  const idx = (position - start + 52) % 52
  const cell = TRACK_CELLS[idx]
  return cellToPixel(cell[0], cell[1])
}

export function homeBasePixel(color: PlayerColor, tokenId: number) {
  const offsets: Array<[number, number]> = [[-1, -1], [-1, 1], [1, -1], [1, 1]]
  const centers: Record<PlayerColor, [number, number]> = {
    red:    [2.5, 2.5],
    blue:   [2.5, 11.5],
    yellow: [11.5, 2.5],
    green:  [11.5, 11.5],
  }
  const [cr, cc] = centers[color]
  const [dr, dc] = offsets[tokenId]
  return cellToPixel(cr + dr, cc + dc)
}

function drawStar(g: Phaser.GameObjects.Graphics, cx: number, cy: number, r: number, color: number) {
  g.fillStyle(color, 0.9)
  const pts: Phaser.Math.Vector2[] = []
  for (let i = 0; i < 8; i++) {
    const angle = (i * Math.PI) / 4 - Math.PI / 2
    const rad = i % 2 === 0 ? r : r * 0.45
    pts.push(new Phaser.Math.Vector2(cx + Math.cos(angle) * rad, cy + Math.sin(angle) * rad))
  }
  g.fillPoints(pts, true)
}

// Map track index to absolute position on the 52-cell track
const START_TRACK_INDICES: Record<PlayerColor, number> = {
  red: 0, blue: 13, yellow: 26, green: 39,
}

export function drawBoard(graphics: Phaser.GameObjects.Graphics) {
  // Background
  graphics.fillStyle(0x0d1117)
  graphics.fillRect(0, 0, BOARD_SIZE, BOARD_SIZE)

  const colors: PlayerColor[] = ['red', 'blue', 'yellow', 'green']

  // Home areas
  for (const color of colors) {
    const col = COLOR_HEX[color]
    // Outer block fill
    for (const [r, c] of HOME_AREAS[color]) {
      graphics.fillStyle(col, 0.18)
      graphics.fillRect(c * CELL, r * CELL, CELL, CELL)
    }
    // Inner circle "home base" per color (3x3 inner region)
    const innerRanges: Record<PlayerColor, [number,number,number,number]> = {
      red:    [1, 1, 4, 4],
      blue:   [1, 10, 4, 13],
      yellow: [10, 1, 13, 4],
      green:  [10, 10, 13, 13],
    }
    const [r0, c0, r1, c1] = innerRanges[color]
    graphics.fillStyle(col, 0.55)
    graphics.fillRoundedRect(c0 * CELL + 4, r0 * CELL + 4, (c1 - c0) * CELL - 8, (r1 - r0) * CELL - 8, 8)
    graphics.fillStyle(0xffffff, 0.06)
    graphics.fillRoundedRect(c0 * CELL + 4, r0 * CELL + 4, (c1 - c0) * CELL - 8, (r1 - r0) * CELL - 8, 8)
  }

  // Track cells (white translucent)
  for (const [r, c] of TRACK_CELLS) {
    graphics.fillStyle(0xffffff, 0.07)
    graphics.fillRect(c * CELL + 1, r * CELL + 1, CELL - 2, CELL - 2)
  }

  // Home column cells (colored)
  for (const color of colors) {
    const col = COLOR_HEX[color]
    for (const [r, c] of HOME_COL_CELLS[color]) {
      graphics.fillStyle(col, 0.45)
      graphics.fillRect(c * CELL + 1, r * CELL + 1, CELL - 2, CELL - 2)
    }
  }

  // Safe squares — draw star
  const safeList = Array.from(SAFE_SQUARES)
  for (const pos of safeList) {
    // pos is relative to red's perspective (0-51 absolute track)
    // We need the absolute TRACK_CELLS index = pos itself (red starts at 0)
    const idx = pos % 52
    const cell = TRACK_CELLS[idx]
    if (!cell) continue
    const [r, c] = cell
    const cx = c * CELL + CELL / 2
    const cy = r * CELL + CELL / 2
    // Color the safe cell slightly
    const isStart = Object.values(START_TRACK_INDICES).includes(pos)
    const starColor = isStart ? 0xfbbf24 : 0x06b6d4
    graphics.fillStyle(starColor, 0.12)
    graphics.fillRect(c * CELL + 1, r * CELL + 1, CELL - 2, CELL - 2)
    drawStar(graphics, cx, cy, CELL * 0.32, starColor)
  }

  // Start position colored borders (entry cells per color)
  for (const color of colors) {
    const startIdx = START_TRACK_INDICES[color]
    const cell = TRACK_CELLS[startIdx]
    if (!cell) continue
    const [r, c] = cell
    graphics.lineStyle(2, COLOR_HEX[color], 0.9)
    graphics.strokeRect(c * CELL + 1, r * CELL + 1, CELL - 2, CELL - 2)
  }

  // Center triangles
  const cx = 7.5 * CELL
  const cy = 7.5 * CELL
  const e = 1.5 * CELL
  graphics.fillStyle(COLOR_HEX.red, 0.7)
  graphics.fillTriangle(cx - e, cy - e, cx + e, cy - e, cx, cy)
  graphics.fillStyle(COLOR_HEX.blue, 0.7)
  graphics.fillTriangle(cx + e, cy - e, cx + e, cy + e, cx, cy)
  graphics.fillStyle(COLOR_HEX.green, 0.7)
  graphics.fillTriangle(cx + e, cy + e, cx - e, cy + e, cx, cy)
  graphics.fillStyle(COLOR_HEX.yellow, 0.7)
  graphics.fillTriangle(cx - e, cy + e, cx - e, cy - e, cx, cy)

  // Center home circle
  graphics.fillStyle(0xffffff, 0.12)
  graphics.fillCircle(cx, cy, CELL * 0.7)
  graphics.lineStyle(2, 0xffffff, 0.2)
  graphics.strokeCircle(cx, cy, CELL * 0.7)

  // Grid lines
  graphics.lineStyle(1, 0xffffff, 0.04)
  for (let i = 0; i <= 15; i++) {
    graphics.lineBetween(i * CELL, 0, i * CELL, BOARD_SIZE)
    graphics.lineBetween(0, i * CELL, BOARD_SIZE, i * CELL)
  }
}
