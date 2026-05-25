export type PieceType = 'K' | 'Q' | 'R' | 'B' | 'N' | 'P'
export type Color = 'w' | 'b'
export interface Piece { type: PieceType; color: Color }
export type Square = Piece | null
export type Board = Square[][]   // [row 0-7][col 0-7]; row 0 = rank 8

export interface Move {
  from: [number, number]
  to: [number, number]
  flags: string   // 'n'=normal 'c'=capture 'e'=enpassant 'k'=castleK 'q'=castleQ 'p'=promotion
  captured?: PieceType
  promotion?: PieceType
  san?: string
}

export interface ChessState {
  board: Board
  turn: Color
  castling: { wK: boolean; wQ: boolean; bK: boolean; bQ: boolean }
  enPassant: [number, number] | null
  moveHistory: Move[]
  capturedByW: PieceType[]
  capturedByB: PieceType[]
  status: 'playing' | 'checkmate' | 'stalemate' | 'resigned'
  winner?: Color
  inCheck: boolean
}

const BACK: PieceType[] = ['R','N','B','Q','K','B','N','R']

export function createInitialState(): ChessState {
  const board: Board = Array.from({ length: 8 }, () => Array(8).fill(null))
  for (let c = 0; c < 8; c++) {
    board[0][c] = { type: BACK[c], color: 'b' }
    board[1][c] = { type: 'P',     color: 'b' }
    board[6][c] = { type: 'P',     color: 'w' }
    board[7][c] = { type: BACK[c], color: 'w' }
  }
  return {
    board, turn: 'w',
    castling: { wK: true, wQ: true, bK: true, bQ: true },
    enPassant: null, moveHistory: [],
    capturedByW: [], capturedByB: [],
    status: 'playing', inCheck: false,
  }
}

function inB(r: number, c: number) { return r >= 0 && r < 8 && c >= 0 && c < 8 }
function opp(color: Color): Color { return color === 'w' ? 'b' : 'w' }

export function isAttackedBy(board: Board, row: number, col: number, att: Color): boolean {
  // Pawns
  const pd = att === 'w' ? 1 : -1
  for (const dc of [-1, 1]) {
    const [pr, pc] = [row + pd, col + dc]
    if (inB(pr, pc) && board[pr][pc]?.type === 'P' && board[pr][pc]?.color === att) return true
  }
  // Knights
  for (const [dr, dc] of [[-2,-1],[-2,1],[-1,-2],[-1,2],[1,-2],[1,2],[2,-1],[2,1]]) {
    const [nr, nc] = [row+dr, col+dc]
    if (inB(nr, nc) && board[nr][nc]?.type === 'N' && board[nr][nc]?.color === att) return true
  }
  // Rook/Queen
  for (const [dr, dc] of [[-1,0],[1,0],[0,-1],[0,1]]) {
    let [r, c] = [row+dr, col+dc]
    while (inB(r, c)) {
      const p = board[r][c]
      if (p) { if (p.color === att && (p.type === 'R' || p.type === 'Q')) return true; break }
      r += dr; c += dc
    }
  }
  // Bishop/Queen
  for (const [dr, dc] of [[-1,-1],[-1,1],[1,-1],[1,1]]) {
    let [r, c] = [row+dr, col+dc]
    while (inB(r, c)) {
      const p = board[r][c]
      if (p) { if (p.color === att && (p.type === 'B' || p.type === 'Q')) return true; break }
      r += dr; c += dc
    }
  }
  // King
  for (const [dr, dc] of [[-1,-1],[-1,0],[-1,1],[0,-1],[0,1],[1,-1],[1,0],[1,1]]) {
    const [nr, nc] = [row+dr, col+dc]
    if (inB(nr, nc) && board[nr][nc]?.type === 'K' && board[nr][nc]?.color === att) return true
  }
  return false
}

function findKing(board: Board, color: Color): [number, number] {
  for (let r = 0; r < 8; r++)
    for (let c = 0; c < 8; c++)
      if (board[r][c]?.type === 'K' && board[r][c]?.color === color) return [r, c]
  return [-1, -1]
}

export function isInCheck(board: Board, color: Color): boolean {
  const [kr, kc] = findKing(board, color)
  return kr >= 0 && isAttackedBy(board, kr, kc, opp(color))
}

function slide(moves: Move[], board: Board, fr: number, fc: number, dr: number, dc: number, oppColor: Color) {
  let [r, c] = [fr+dr, fc+dc]
  while (inB(r, c)) {
    const t = board[r][c]
    if (!t) { moves.push({ from:[fr,fc], to:[r,c], flags:'n' }) }
    else { if (t.color === oppColor) moves.push({ from:[fr,fc], to:[r,c], flags:'c', captured:t.type }); break }
    r += dr; c += dc
  }
}

function pseudoMoves(
  board: Board, row: number, col: number,
  castling: ChessState['castling'], ep: [number,number] | null
): Move[] {
  const piece = board[row][col]
  if (!piece) return []
  const oppColor = opp(piece.color)
  const m: Move[] = []

  if (piece.type === 'P') {
    const dir = piece.color === 'w' ? -1 : 1
    const startRow = piece.color === 'w' ? 6 : 1
    const promRow = piece.color === 'w' ? 0 : 7
    // Forward
    if (inB(row+dir, col) && !board[row+dir][col]) {
      if (row+dir === promRow) {
        for (const pt of ['Q','R','B','N'] as PieceType[])
          m.push({ from:[row,col], to:[row+dir,col], flags:'p', promotion:pt })
      } else {
        m.push({ from:[row,col], to:[row+dir,col], flags:'n' })
        if (row === startRow && !board[row+2*dir][col])
          m.push({ from:[row,col], to:[row+2*dir,col], flags:'n' })
      }
    }
    // Captures
    for (const dc of [-1,1]) {
      const [nr, nc] = [row+dir, col+dc]
      if (!inB(nr, nc)) continue
      const t = board[nr][nc]
      if (t && t.color === oppColor) {
        if (nr === promRow)
          for (const pt of ['Q','R','B','N'] as PieceType[])
            m.push({ from:[row,col], to:[nr,nc], flags:'cp', captured:t.type, promotion:pt })
        else m.push({ from:[row,col], to:[nr,nc], flags:'c', captured:t.type })
      }
      if (ep && nr === ep[0] && nc === ep[1])
        m.push({ from:[row,col], to:[nr,nc], flags:'e', captured:'P' })
    }
  } else if (piece.type === 'N') {
    for (const [dr,dc] of [[-2,-1],[-2,1],[-1,-2],[-1,2],[1,-2],[1,2],[2,-1],[2,1]]) {
      const [nr,nc] = [row+dr, col+dc]
      if (!inB(nr,nc)) continue
      const t = board[nr][nc]
      if (!t) m.push({ from:[row,col], to:[nr,nc], flags:'n' })
      else if (t.color === oppColor) m.push({ from:[row,col], to:[nr,nc], flags:'c', captured:t.type })
    }
  } else if (piece.type === 'B') {
    for (const [dr,dc] of [[-1,-1],[-1,1],[1,-1],[1,1]]) slide(m, board, row, col, dr, dc, oppColor)
  } else if (piece.type === 'R') {
    for (const [dr,dc] of [[-1,0],[1,0],[0,-1],[0,1]]) slide(m, board, row, col, dr, dc, oppColor)
  } else if (piece.type === 'Q') {
    for (const [dr,dc] of [[-1,0],[1,0],[0,-1],[0,1],[-1,-1],[-1,1],[1,-1],[1,1]])
      slide(m, board, row, col, dr, dc, oppColor)
  } else if (piece.type === 'K') {
    for (const [dr,dc] of [[-1,-1],[-1,0],[-1,1],[0,-1],[0,1],[1,-1],[1,0],[1,1]]) {
      const [nr,nc] = [row+dr, col+dc]
      if (!inB(nr,nc)) continue
      const t = board[nr][nc]
      if (!t) m.push({ from:[row,col], to:[nr,nc], flags:'n' })
      else if (t.color === oppColor) m.push({ from:[row,col], to:[nr,nc], flags:'c', captured:t.type })
    }
    const br = piece.color === 'w' ? 7 : 0
    if (row === br && col === 4) {
      const ck = piece.color === 'w' ? castling.wK : castling.bK
      const cq = piece.color === 'w' ? castling.wQ : castling.bQ
      if (ck && board[br][7]?.type === 'R' && board[br][7]?.color === piece.color &&
          !board[br][5] && !board[br][6] &&
          !isAttackedBy(board, br, 4, oppColor) && !isAttackedBy(board, br, 5, oppColor) && !isAttackedBy(board, br, 6, oppColor))
        m.push({ from:[row,col], to:[br,6], flags:'k' })
      if (cq && board[br][0]?.type === 'R' && board[br][0]?.color === piece.color &&
          !board[br][3] && !board[br][2] && !board[br][1] &&
          !isAttackedBy(board, br, 4, oppColor) && !isAttackedBy(board, br, 3, oppColor) && !isAttackedBy(board, br, 2, oppColor))
        m.push({ from:[row,col], to:[br,2], flags:'q' })
    }
  }
  return m
}

export function applyMoveToBoard(board: Board, move: Move): Board {
  const nb = board.map(r => [...r])
  const piece = nb[move.from[0]][move.from[1]]!
  nb[move.to[0]][move.to[1]] = move.promotion ? { type: move.promotion, color: piece.color } : piece
  nb[move.from[0]][move.from[1]] = null
  if (move.flags === 'e') {
    const d = piece.color === 'w' ? 1 : -1
    nb[move.to[0]+d][move.to[1]] = null
  }
  if (move.flags === 'k') { const r = piece.color === 'w' ? 7 : 0; nb[r][5] = nb[r][7]; nb[r][7] = null }
  if (move.flags === 'q') { const r = piece.color === 'w' ? 7 : 0; nb[r][3] = nb[r][0]; nb[r][0] = null }
  return nb
}

export function getLegalMovesFrom(state: ChessState, row: number, col: number): Move[] {
  const piece = state.board[row][col]
  if (!piece || piece.color !== state.turn) return []
  return pseudoMoves(state.board, row, col, state.castling, state.enPassant)
    .filter(mv => !isInCheck(applyMoveToBoard(state.board, mv), piece.color))
}

export function getAllLegalMoves(state: ChessState): Move[] {
  const moves: Move[] = []
  for (let r = 0; r < 8; r++)
    for (let c = 0; c < 8; c++)
      if (state.board[r][c]?.color === state.turn)
        moves.push(...getLegalMovesFrom(state, r, c))
  return moves
}

const FILES = 'abcdefgh'
function toSAN(state: ChessState, move: Move): string {
  if (move.flags === 'k') return 'O-O'
  if (move.flags === 'q') return 'O-O-O'
  const piece = state.board[move.from[0]][move.from[1]]!
  const tf = FILES[move.to[1]], tr = String(8 - move.to[0])
  let san = piece.type === 'P' ? '' : piece.type
  if (piece.type === 'P' && (move.flags === 'c' || move.flags === 'e' || move.flags === 'cp'))
    san = FILES[move.from[1]] + 'x'
  else if (piece.type !== 'P' && (move.flags === 'c' || move.flags.includes('c')))
    san += 'x'
  san += tf + tr
  if (move.promotion) san += '=' + move.promotion
  return san
}

export function applyMove(state: ChessState, move: Move): ChessState {
  const nb = applyMoveToBoard(state.board, move)
  const piece = state.board[move.from[0]][move.from[1]]!
  const nextTurn = opp(state.turn)

  const c = { ...state.castling }
  if (piece.type === 'K') { if (piece.color === 'w') { c.wK = false; c.wQ = false } else { c.bK = false; c.bQ = false } }
  if (piece.type === 'R') {
    if (move.from[0] === 7 && move.from[1] === 7) c.wK = false
    if (move.from[0] === 7 && move.from[1] === 0) c.wQ = false
    if (move.from[0] === 0 && move.from[1] === 7) c.bK = false
    if (move.from[0] === 0 && move.from[1] === 0) c.bQ = false
  }
  if (move.to[0] === 7 && move.to[1] === 7) c.wK = false
  if (move.to[0] === 7 && move.to[1] === 0) c.wQ = false
  if (move.to[0] === 0 && move.to[1] === 7) c.bK = false
  if (move.to[0] === 0 && move.to[1] === 0) c.bQ = false

  let ep: [number, number] | null = null
  if (piece.type === 'P' && Math.abs(move.from[0] - move.to[0]) === 2)
    ep = [(move.from[0] + move.to[0]) / 2, move.from[1]]

  const capW = [...state.capturedByW]
  const capB = [...state.capturedByB]
  if (move.captured) {
    if (piece.color === 'w') capW.push(move.captured)
    else capB.push(move.captured)
  }

  const san = toSAN(state, move)
  const next: ChessState = {
    board: nb, turn: nextTurn, castling: c, enPassant: ep,
    moveHistory: [...state.moveHistory, { ...move, san }],
    capturedByW: capW, capturedByB: capB, status: 'playing', inCheck: false,
  }
  next.inCheck = isInCheck(nb, nextTurn)
  const nextMoves = getAllLegalMoves(next)
  if (nextMoves.length === 0) {
    next.status = next.inCheck ? 'checkmate' : 'stalemate'
    if (next.inCheck) next.winner = state.turn
  }
  return next
}
