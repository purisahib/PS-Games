import type { ChessState, Move, Color, PieceType } from './ChessEngine'
import { getAllLegalMoves, applyMove } from './ChessEngine'

const PIECE_VALUE: Record<PieceType, number> = { P: 100, N: 320, B: 330, R: 500, Q: 900, K: 20000 }

// Piece-square tables (from white's perspective, row 0 = rank 8)
const PST: Record<PieceType, number[][]> = {
  P: [
    [ 0,  0,  0,  0,  0,  0,  0,  0],
    [50, 50, 50, 50, 50, 50, 50, 50],
    [10, 10, 20, 30, 30, 20, 10, 10],
    [ 5,  5, 10, 25, 25, 10,  5,  5],
    [ 0,  0,  0, 20, 20,  0,  0,  0],
    [ 5, -5,-10,  0,  0,-10, -5,  5],
    [ 5, 10, 10,-20,-20, 10, 10,  5],
    [ 0,  0,  0,  0,  0,  0,  0,  0],
  ],
  N: [
    [-50,-40,-30,-30,-30,-30,-40,-50],
    [-40,-20,  0,  0,  0,  0,-20,-40],
    [-30,  0, 10, 15, 15, 10,  0,-30],
    [-30,  5, 15, 20, 20, 15,  5,-30],
    [-30,  0, 15, 20, 20, 15,  0,-30],
    [-30,  5, 10, 15, 15, 10,  5,-30],
    [-40,-20,  0,  5,  5,  0,-20,-40],
    [-50,-40,-30,-30,-30,-30,-40,-50],
  ],
  B: [
    [-20,-10,-10,-10,-10,-10,-10,-20],
    [-10,  0,  0,  0,  0,  0,  0,-10],
    [-10,  0,  5, 10, 10,  5,  0,-10],
    [-10,  5,  5, 10, 10,  5,  5,-10],
    [-10,  0, 10, 10, 10, 10,  0,-10],
    [-10, 10, 10, 10, 10, 10, 10,-10],
    [-10,  5,  0,  0,  0,  0,  5,-10],
    [-20,-10,-10,-10,-10,-10,-10,-20],
  ],
  R: [
    [ 0,  0,  0,  0,  0,  0,  0,  0],
    [ 5, 10, 10, 10, 10, 10, 10,  5],
    [-5,  0,  0,  0,  0,  0,  0, -5],
    [-5,  0,  0,  0,  0,  0,  0, -5],
    [-5,  0,  0,  0,  0,  0,  0, -5],
    [-5,  0,  0,  0,  0,  0,  0, -5],
    [-5,  0,  0,  0,  0,  0,  0, -5],
    [ 0,  0,  0,  5,  5,  0,  0,  0],
  ],
  Q: [
    [-20,-10,-10, -5, -5,-10,-10,-20],
    [-10,  0,  0,  0,  0,  0,  0,-10],
    [-10,  0,  5,  5,  5,  5,  0,-10],
    [ -5,  0,  5,  5,  5,  5,  0, -5],
    [  0,  0,  5,  5,  5,  5,  0, -5],
    [-10,  5,  5,  5,  5,  5,  0,-10],
    [-10,  0,  5,  0,  0,  0,  0,-10],
    [-20,-10,-10, -5, -5,-10,-10,-20],
  ],
  K: [
    [-30,-40,-40,-50,-50,-40,-40,-30],
    [-30,-40,-40,-50,-50,-40,-40,-30],
    [-30,-40,-40,-50,-50,-40,-40,-30],
    [-30,-40,-40,-50,-50,-40,-40,-30],
    [-20,-30,-30,-40,-40,-30,-30,-20],
    [-10,-20,-20,-20,-20,-20,-20,-10],
    [ 20, 20,  0,  0,  0,  0, 20, 20],
    [ 20, 30, 10,  0,  0, 10, 30, 20],
  ],
}

function evaluateBoard(state: ChessState): number {
  if (state.status === 'checkmate') return state.winner === 'w' ? 100000 : -100000
  if (state.status === 'stalemate') return 0

  let score = 0
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const p = state.board[r][c]
      if (!p) continue
      const baseVal = PIECE_VALUE[p.type]
      const pstRow = p.color === 'w' ? r : 7 - r
      const pstVal = PST[p.type][pstRow][c]
      score += p.color === 'w' ? baseVal + pstVal : -(baseVal + pstVal)
    }
  }
  return score
}

function orderMoves(moves: Move[]): Move[] {
  return [...moves].sort((a, b) => {
    const av = a.captured ? PIECE_VALUE[a.captured] : 0
    const bv = b.captured ? PIECE_VALUE[b.captured] : 0
    return bv - av
  })
}

function minimax(
  state: ChessState, depth: number, alpha: number, beta: number, maximizing: boolean
): number {
  if (depth === 0 || state.status !== 'playing') return evaluateBoard(state)

  const moves = orderMoves(getAllLegalMoves(state))
  if (moves.length === 0) return evaluateBoard(state)

  if (maximizing) {
    let best = -Infinity
    for (const mv of moves) {
      const next = applyMove(state, mv)
      best = Math.max(best, minimax(next, depth - 1, alpha, beta, false))
      alpha = Math.max(alpha, best)
      if (beta <= alpha) break
    }
    return best
  } else {
    let best = Infinity
    for (const mv of moves) {
      const next = applyMove(state, mv)
      best = Math.min(best, minimax(next, depth - 1, alpha, beta, true))
      beta = Math.min(beta, best)
      if (beta <= alpha) break
    }
    return best
  }
}

export type Difficulty = 'easy' | 'medium' | 'hard'

const DEPTH_MAP: Record<Difficulty, number> = { easy: 1, medium: 2, hard: 3 }

export function getBestMove(state: ChessState, difficulty: Difficulty, aiColor: Color): Move | null {
  const moves = orderMoves(getAllLegalMoves(state))
  if (moves.length === 0) return null

  const depth = DEPTH_MAP[difficulty]
  const maximizing = aiColor === 'w'

  if (difficulty === 'easy') {
    // Random among top 5 or random move
    const shuffled = [...moves].sort(() => Math.random() - 0.5)
    return shuffled[0]
  }

  let bestMove: Move | null = null
  let bestScore = maximizing ? -Infinity : Infinity

  for (const mv of moves) {
    const next = applyMove(state, mv)
    const score = minimax(next, depth - 1, -Infinity, Infinity, !maximizing)
    if (maximizing ? score > bestScore : score < bestScore) {
      bestScore = score
      bestMove = mv
    }
  }
  return bestMove
}

export function getHintMove(state: ChessState): Move | null {
  return getBestMove(state, 'medium', state.turn)
}
