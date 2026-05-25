import { useState, useEffect, useRef } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import {
  createInitialState, getLegalMovesFrom, applyMove,
  type ChessState, type Move, type Color, type PieceType,
} from './logic/ChessEngine'
import { getBestMove, getHintMove, type Difficulty } from './logic/ChessAI'

// ─── Piece rendering ────────────────────────────────────────────────────────

const UNICODE: Record<Color, Record<PieceType, string>> = {
  w: { K: '♔', Q: '♕', R: '♖', B: '♗', N: '♘', P: '♙' },
  b: { K: '♚', Q: '♛', R: '♜', B: '♝', N: '♞', P: '♟' },
}

function PieceSymbol({ type, color, size = 28 }: { type: PieceType; color: Color; size?: number }) {
  return (
    <span style={{
      fontSize: size,
      lineHeight: 1,
      color: color === 'w' ? '#fff' : '#1a1a2e',
      textShadow: color === 'w'
        ? '0 1px 3px #000, 0 0 8px #000'
        : '0 1px 2px #00000066',
      display: 'block',
      userSelect: 'none',
    }}>
      {UNICODE[color][type]}
    </span>
  )
}

// ─── Timer hook ─────────────────────────────────────────────────────────────

function useChessTimer(active: boolean, initialSeconds: number) {
  const [seconds, setSeconds] = useState(initialSeconds)
  const ref = useRef<ReturnType<typeof setInterval> | null>(null)

  useEffect(() => {
    if (active && seconds > 0) {
      ref.current = setInterval(() => setSeconds(s => Math.max(0, s - 1)), 1000)
    }
    return () => { if (ref.current) clearInterval(ref.current) }
  }, [active])

  const fmt = (s: number) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`
  return { seconds, fmt: fmt(seconds), reset: () => setSeconds(initialSeconds) }
}

// ─── Player panel ────────────────────────────────────────────────────────────

function PlayerPanel({
  label, isActive, timerFmt, captured, isBottom,
}: {
  label: string; isActive: boolean; timerFmt: string
  captured: PieceType[]; isBottom: boolean
}) {
  const captureDisplay = captured.slice(0, 12)
  return (
    <div style={{
      display: 'flex', alignItems: 'center', gap: 10,
      padding: '10px 14px',
      background: isActive ? '#1a0e2e' : '#0d0d1a',
      borderTop: isBottom ? '2px solid ' + (isActive ? '#a855f7' : '#1a1a30') : undefined,
      borderBottom: !isBottom ? '2px solid ' + (isActive ? '#a855f7' : '#1a1a30') : undefined,
      transition: 'all 0.3s',
    }}>
      {/* Avatar */}
      <div style={{
        width: 36, height: 36, borderRadius: 10,
        background: isBottom ? 'linear-gradient(135deg,#e2e8f0,#94a3b8)' : 'linear-gradient(135deg,#1e1b4b,#3730a3)',
        border: `2px solid ${isActive ? '#a855f7' : '#2a2a4a'}`,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        fontSize: 18, flexShrink: 0,
      }}>
        {isBottom ? '♔' : '♚'}
      </div>
      <div style={{ flex: 1 }}>
        <div style={{ color: '#fff', fontWeight: 700, fontSize: 13 }}>{label}</div>
        <div style={{ display: 'flex', gap: 2, flexWrap: 'wrap', marginTop: 2 }}>
          {captureDisplay.map((p, i) => (
            <span key={i} style={{ fontSize: 10, color: '#9ca3af' }}>
              {isBottom ? UNICODE.b[p] : UNICODE.w[p]}
            </span>
          ))}
        </div>
      </div>
      {/* Timer */}
      <div style={{
        background: isActive ? '#a855f7' : '#1a1a30',
        color: '#fff', fontWeight: 900, fontSize: 14,
        padding: '6px 12px', borderRadius: 8, fontFamily: 'monospace',
        minWidth: 64, textAlign: 'center',
        boxShadow: isActive ? '0 0 12px #a855f766' : 'none',
        transition: 'all 0.3s',
      }}>
        {timerFmt}
      </div>
    </div>
  )
}

// ─── Board square ────────────────────────────────────────────────────────────

function Square({
  row, col, piece, isSelected, isLegalTo, isLastMove, isCheck, isHint, onClick,
}: {
  row: number; col: number; piece: { type: PieceType; color: Color } | null
  isSelected: boolean; isLegalTo: boolean; isLastMove: boolean
  isCheck: boolean; isHint: boolean; onClick: () => void
}) {
  const isLight = (row + col) % 2 === 0
  let bg = isLight ? '#f0d9b5' : '#b58863'
  if (isLastMove) bg = isLight ? '#cdd26a' : '#aaa23a'
  if (isSelected) bg = '#f6f669'
  if (isHint) bg = '#66aaff'

  return (
    <div
      onClick={onClick}
      style={{
        width: '12.5%', aspectRatio: '1',
        background: bg,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        position: 'relative', cursor: 'pointer',
        outline: isCheck ? '3px solid #ef4444' : 'none',
        outlineOffset: '-2px',
      }}
    >
      {/* Legal move dot */}
      {isLegalTo && !piece && (
        <div style={{
          width: '32%', height: '32%', borderRadius: '50%',
          background: '#00000033', pointerEvents: 'none',
        }} />
      )}
      {/* Legal capture ring */}
      {isLegalTo && piece && (
        <div style={{
          position: 'absolute', inset: 0,
          borderRadius: 0,
          border: '4px solid #00000044',
          pointerEvents: 'none',
        }} />
      )}
      {piece && <PieceSymbol type={piece.type} color={piece.color} size={Math.min(22, 28)} />}

      {/* Rank labels (col 0) */}
      {col === 0 && (
        <span style={{
          position: 'absolute', top: 1, left: 2,
          fontSize: 8, fontWeight: 700, lineHeight: 1,
          color: isLight ? '#b58863' : '#f0d9b5',
          pointerEvents: 'none',
        }}>{8 - row}</span>
      )}
      {/* File labels (row 7) */}
      {row === 7 && (
        <span style={{
          position: 'absolute', bottom: 1, right: 2,
          fontSize: 8, fontWeight: 700, lineHeight: 1,
          color: isLight ? '#b58863' : '#f0d9b5',
          pointerEvents: 'none',
        }}>{'abcdefgh'[col]}</span>
      )}
    </div>
  )
}

// ─── Move history panel ──────────────────────────────────────────────────────

function MoveHistory({ moves }: { moves: Move[] }) {
  const pairs: Array<{ n: number; w?: string; b?: string }> = []
  for (let i = 0; i < moves.length; i++) {
    if (i % 2 === 0) pairs.push({ n: Math.floor(i / 2) + 1, w: moves[i].san })
    else pairs[pairs.length - 1].b = moves[i].san
  }
  const endRef = useRef<HTMLDivElement>(null)
  useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth' }) }, [moves.length])

  return (
    <div style={{
      flex: 1, overflowY: 'auto', padding: '6px 10px',
      display: 'flex', flexDirection: 'column', gap: 2,
    }}>
      {pairs.map(p => (
        <div key={p.n} style={{ display: 'flex', gap: 4, fontSize: 11 }}>
          <span style={{ color: '#6b7280', width: 24, textAlign: 'right', flexShrink: 0 }}>{p.n}.</span>
          <span style={{
            flex: 1, color: '#e2e8f0', background: '#1a1a30',
            borderRadius: 4, padding: '1px 6px', fontFamily: 'monospace',
          }}>{p.w ?? ''}</span>
          <span style={{
            flex: 1, color: '#e2e8f0', background: '#1a1a30',
            borderRadius: 4, padding: '1px 6px', fontFamily: 'monospace',
          }}>{p.b ?? ''}</span>
        </div>
      ))}
      <div ref={endRef} />
    </div>
  )
}

// ─── Promotion dialog ────────────────────────────────────────────────────────

function PromotionDialog({ color, onSelect }: { color: Color; onSelect: (p: PieceType) => void }) {
  const pieces: PieceType[] = ['Q', 'R', 'B', 'N']
  return (
    <div style={{
      position: 'absolute', inset: 0, zIndex: 100,
      background: '#00000088', display: 'flex', alignItems: 'center', justifyContent: 'center',
    }}>
      <div style={{
        background: '#1a1a30', borderRadius: 16, padding: 20,
        border: '1px solid #a855f7', display: 'flex', gap: 12,
      }}>
        {pieces.map(p => (
          <button
            key={p}
            onClick={() => onSelect(p)}
            style={{
              width: 56, height: 56, borderRadius: 12,
              background: '#2a2a4a', border: '1px solid #3a3a5a',
              cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}
          >
            <PieceSymbol type={p} color={color} size={32} />
          </button>
        ))}
      </div>
    </div>
  )
}

// ─── Game over overlay ───────────────────────────────────────────────────────

function GameOverOverlay({
  state, playerColor, onRematch, onHome,
}: {
  state: ChessState; playerColor: Color; onRematch: () => void; onHome: () => void
}) {
  const isWinner = state.winner === playerColor
  const isDraw = state.status === 'stalemate'
  const isResigned = state.status === 'resigned'

  let headline = ''
  let sub = ''
  if (isDraw) { headline = 'Draw'; sub = 'Stalemate' }
  else if (isResigned) {
    headline = state.winner === playerColor ? 'You Win!' : 'You Lost'
    sub = state.winner !== playerColor ? 'You resigned' : 'Opponent resigned'
  } else {
    headline = isWinner ? 'You Win! 🎉' : 'You Lost'
    sub = isWinner ? 'Checkmate! Well played.' : 'Checkmate. Better luck next time.'
  }

  return (
    <div style={{
      position: 'absolute', inset: 0, zIndex: 50,
      background: '#00000099', display: 'flex', alignItems: 'center', justifyContent: 'center',
    }}>
      <div style={{
        background: '#0d0d20', borderRadius: 20, padding: 28, textAlign: 'center',
        border: `1px solid ${isWinner || isDraw ? '#a855f7' : '#ef444444'}`,
        boxShadow: `0 0 40px ${isWinner ? '#a855f744' : '#ef444422'}`,
        width: 260,
      }}>
        <div style={{ fontSize: 48, marginBottom: 8 }}>
          {isDraw ? '🤝' : isWinner ? '🏆' : '♟'}
        </div>
        <div style={{ color: '#fff', fontWeight: 900, fontSize: 22, marginBottom: 4 }}>{headline}</div>
        <div style={{ color: '#9ca3af', fontSize: 13, marginBottom: 24 }}>{sub}</div>
        <div style={{ display: 'flex', gap: 10 }}>
          <button
            onClick={onHome}
            style={{
              flex: 1, padding: '12px 0', borderRadius: 12,
              background: '#1a1a30', border: '1px solid #2a2a4a',
              color: '#9ca3af', fontWeight: 700, fontSize: 13, cursor: 'pointer',
            }}
          >Home</button>
          <button
            onClick={onRematch}
            style={{
              flex: 1, padding: '12px 0', borderRadius: 12,
              background: 'linear-gradient(135deg,#a855f7,#ec4899)',
              border: 'none', color: '#fff', fontWeight: 900, fontSize: 13, cursor: 'pointer',
            }}
          >Rematch</button>
        </div>
      </div>
    </div>
  )
}

// ─── Main component ──────────────────────────────────────────────────────────

export default function ChessScreen() {
  const navigate = useNavigate()
  const location = useLocation()
  const locState = location.state as { isPvP: boolean; difficulty: Difficulty | null } | null

  const isPvP = locState?.isPvP ?? true
  const difficulty = locState?.difficulty ?? 'medium'
  const playerColor: Color = 'w'  // human always plays white
  const aiColor: Color = 'b'

  const [gameState, setGameState] = useState<ChessState>(createInitialState)
  const [selected, setSelected] = useState<[number, number] | null>(null)
  const [legalMoves, setLegalMoves] = useState<Move[]>([])
  const [lastMove, setLastMove] = useState<Move | null>(null)
  const [hintSquare, setHintSquare] = useState<[number, number] | null>(null)
  const [pendingPromotion, setPendingPromotion] = useState<{ move: Move } | null>(null)
  const [aiThinking, setAiThinking] = useState(false)

  const isGameOver = gameState.status !== 'playing'
  // Timers — 10 minutes each
  const wTimer = useChessTimer(gameState.turn === 'w' && !isGameOver, 600)
  const bTimer = useChessTimer(gameState.turn === 'b' && !isGameOver, 600)

  // AI move
  useEffect(() => {
    if (isPvP || isGameOver || gameState.turn !== aiColor) return
    setAiThinking(true)
    const t = setTimeout(() => {
      const mv = getBestMove(gameState, difficulty, aiColor)
      if (mv) {
        if (mv.flags === 'p' || mv.flags === 'cp') {
          // AI always promotes to queen
          const promoted = { ...mv, promotion: 'Q' as PieceType }
          setGameState(s => applyMove(s, promoted))
          setLastMove(promoted)
        } else {
          setGameState(s => applyMove(s, mv))
          setLastMove(mv)
        }
      }
      setAiThinking(false)
      setSelected(null)
      setLegalMoves([])
    }, 400)
    return () => clearTimeout(t)
  }, [gameState.turn, isPvP, isGameOver])

  function handleSquareClick(row: number, col: number) {
    if (isGameOver || aiThinking) return
    if (!isPvP && gameState.turn !== playerColor) return

    const clickedPiece = gameState.board[row][col]

    if (selected) {
      const mv = legalMoves.find(m => m.to[0] === row && m.to[1] === col)
      if (mv) {
        if (mv.flags === 'p' || mv.flags === 'cp') {
          // Promotion: need to ask which piece
          const allPromos = legalMoves.filter(m => m.to[0] === row && m.to[1] === col)
          setPendingPromotion({ move: allPromos[0] })
          return
        }
        const newState = applyMove(gameState, mv)
        setGameState(newState)
        setLastMove(mv)
        setSelected(null)
        setLegalMoves([])
        setHintSquare(null)
        return
      }
      // Clicked own piece — re-select
      if (clickedPiece && clickedPiece.color === gameState.turn) {
        setSelected([row, col])
        setLegalMoves(getLegalMovesFrom(gameState, row, col))
        return
      }
      setSelected(null)
      setLegalMoves([])
      return
    }

    if (clickedPiece && clickedPiece.color === gameState.turn) {
      setSelected([row, col])
      setLegalMoves(getLegalMovesFrom(gameState, row, col))
    }
  }

  function handlePromotion(pt: PieceType) {
    if (!pendingPromotion) return
    const mv = { ...pendingPromotion.move, promotion: pt }
    const newState = applyMove(gameState, mv)
    setGameState(newState)
    setLastMove(mv)
    setPendingPromotion(null)
    setSelected(null)
    setLegalMoves([])
  }

  function handleHint() {
    const mv = getHintMove(gameState)
    if (mv) setHintSquare(mv.from)
    setTimeout(() => setHintSquare(null), 2200)
  }

  function handleUndo() {
    if (gameState.moveHistory.length === 0) return
    // Rebuild state by replaying from start
    const toReplay = isPvP
      ? gameState.moveHistory.slice(0, -1)
      : gameState.moveHistory.slice(0, -2)  // undo player+AI move pair
    let s = createInitialState()
    for (const mv of toReplay) s = applyMove(s, mv)
    setGameState(s)
    setSelected(null)
    setLegalMoves([])
    setLastMove(toReplay.length > 0 ? toReplay[toReplay.length - 1] : null)
    setHintSquare(null)
  }

  function handleResign() {
    setGameState(s => ({
      ...s,
      status: 'resigned',
      winner: s.turn === 'w' ? 'b' : 'w',
    }))
  }

  function handleRematch() {
    setGameState(createInitialState())
    setSelected(null)
    setLegalMoves([])
    setLastMove(null)
    setHintSquare(null)
    setPendingPromotion(null)
  }

  const legalToSet = new Set(legalMoves.map(m => `${m.to[0]},${m.to[1]}`))

  // Find king square for check highlight
  let checkKingSquare: [number, number] | null = null
  if (gameState.inCheck) {
    for (let r = 0; r < 8; r++)
      for (let c = 0; c < 8; c++)
        if (gameState.board[r][c]?.type === 'K' && gameState.board[r][c]?.color === gameState.turn)
          checkKingSquare = [r, c]
  }

  const topColor: Color = 'b'
  const botColor: Color = 'w'
  const topLabel = isPvP ? 'Player 2 (Black)' : 'AI Opponent'
  const botLabel = isPvP ? 'Player 1 (White)' : 'You (White)'

  return (
    <div style={{
      width: '100%', height: '100%', display: 'flex', flexDirection: 'column',
      background: '#0a0a1a', overflow: 'hidden', position: 'relative',
    }}>
      {/* Top bar */}
      <div style={{
        display: 'flex', alignItems: 'center', gap: 10,
        padding: '10px 14px', borderBottom: '1px solid #1a1a30',
        background: '#0d0d20',
      }}>
        <button
          onClick={() => navigate('/chess/mode')}
          style={{ background: 'none', border: 'none', color: '#a855f7', fontSize: 20, cursor: 'pointer', padding: 0 }}
        >‹</button>
        <span style={{ flex: 1, color: '#fff', fontWeight: 800, fontSize: 15, letterSpacing: 1 }}>
          ♟ Chess
        </span>
        <span style={{ color: '#6b7280', fontSize: 11 }}>
          {isPvP ? 'PvP' : `vs AI (${difficulty})`}
        </span>
        {aiThinking && (
          <span style={{ color: '#a855f7', fontSize: 11, marginLeft: 4 }}>AI thinking…</span>
        )}
      </div>

      {/* Top player */}
      <PlayerPanel
        label={topLabel}
        isActive={gameState.turn === topColor && !isGameOver}
        timerFmt={bTimer.fmt}
        captured={gameState.capturedByW}
        isBottom={false}
      />

      {/* Board + move history */}
      <div style={{ flex: 1, display: 'flex', overflow: 'hidden' }}>
        {/* Chess board */}
        <div style={{ position: 'relative', aspectRatio: '1', height: '100%', flexShrink: 0 }}>
          <div style={{
            width: '100%', height: '100%',
            display: 'flex', flexWrap: 'wrap',
          }}>
            {Array.from({ length: 64 }, (_, i) => {
              const row = Math.floor(i / 8)
              const col = i % 8
              const piece = gameState.board[row][col]
              const isSelected = selected?.[0] === row && selected?.[1] === col
              const isLegalTo = legalToSet.has(`${row},${col}`)
              const isLastMoveSquare = lastMove
                ? (lastMove.from[0] === row && lastMove.from[1] === col) ||
                  (lastMove.to[0] === row && lastMove.to[1] === col)
                : false
              const isCheck = checkKingSquare?.[0] === row && checkKingSquare?.[1] === col
              const isHint = hintSquare?.[0] === row && hintSquare?.[1] === col

              return (
                <Square
                  key={i}
                  row={row} col={col}
                  piece={piece}
                  isSelected={isSelected}
                  isLegalTo={isLegalTo}
                  isLastMove={isLastMoveSquare}
                  isCheck={!!isCheck}
                  isHint={!!isHint}
                  onClick={() => handleSquareClick(row, col)}
                />
              )
            })}
          </div>
          {/* Promotion dialog */}
          {pendingPromotion && (
            <PromotionDialog
              color={gameState.turn}
              onSelect={handlePromotion}
            />
          )}
          {/* Game over overlay */}
          {isGameOver && (
            <GameOverOverlay
              state={gameState}
              playerColor={isPvP ? gameState.winner ?? 'w' : playerColor}
              onRematch={handleRematch}
              onHome={() => navigate('/chess/mode')}
            />
          )}
        </div>

        {/* Move history sidebar */}
        <div style={{
          flex: 1, display: 'flex', flexDirection: 'column',
          background: '#0d0d1a', borderLeft: '1px solid #1a1a30', overflow: 'hidden',
        }}>
          <div style={{
            padding: '6px 10px', borderBottom: '1px solid #1a1a30',
            color: '#6b7280', fontSize: 10, fontWeight: 700, letterSpacing: 1,
          }}>MOVES</div>
          <MoveHistory moves={gameState.moveHistory} />

          {/* Status */}
          <div style={{
            padding: '6px 10px', borderTop: '1px solid #1a1a30',
            color: gameState.inCheck ? '#ef4444' : '#6b7280',
            fontSize: 10, fontWeight: 700, textAlign: 'center',
          }}>
            {gameState.inCheck && gameState.status === 'playing' ? '⚠ CHECK' :
              gameState.status === 'checkmate' ? '♟ CHECKMATE' :
              gameState.status === 'stalemate' ? '🤝 STALEMATE' :
              gameState.status === 'resigned' ? '🏳 RESIGNED' :
              gameState.turn === 'w' ? "White's turn" : "Black's turn"}
          </div>
        </div>
      </div>

      {/* Bottom player */}
      <PlayerPanel
        label={botLabel}
        isActive={gameState.turn === botColor && !isGameOver}
        timerFmt={wTimer.fmt}
        captured={gameState.capturedByB}
        isBottom
      />

      {/* Action bar */}
      <div style={{
        display: 'flex', justifyContent: 'space-around', alignItems: 'center',
        padding: '10px 8px', borderTop: '1px solid #1a1a30',
        background: '#0d0d20',
      }}>
        {[
          { icon: '⚙', label: 'OPTIONS', action: () => {} },
          { icon: '↩', label: 'UNDO', action: handleUndo },
          { icon: '💡', label: 'HINT', action: handleHint },
          { icon: '🏳', label: 'RESIGN', action: handleResign },
        ].map(btn => (
          <button
            key={btn.label}
            onClick={btn.action}
            style={{
              display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 3,
              background: 'none', border: 'none', cursor: 'pointer',
              padding: '4px 10px',
            }}
          >
            <span style={{ fontSize: 18 }}>{btn.icon}</span>
            <span style={{ color: '#6b7280', fontSize: 9, fontWeight: 700, letterSpacing: 1 }}>{btn.label}</span>
          </button>
        ))}
      </div>
    </div>
  )
}
