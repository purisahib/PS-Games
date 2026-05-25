import { useState, useEffect, useRef } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'

// ─── Board data ──────────────────────────────────────────────────────────────

const SNAKES: Record<number, number> = {
  99: 2, 94: 31, 87: 24, 62: 19, 54: 34, 17: 7,
}
const LADDERS: Record<number, number> = {
  4: 14, 9: 31, 20: 38, 28: 84, 40: 59, 51: 67, 63: 81, 71: 91,
}

const PLAYER_COLORS = ['#ef4444', '#3b82f6', '#22c55e', '#f59e0b']
const PLAYER_NAMES = ['Red', 'Blue', 'Green', 'Yellow']
const PLAYER_EMOJI = ['🔴', '🔵', '🟢', '🟡']

// Square number → {row, col} in 10x10 board (row 0 = top)
function squareToGrid(sq: number): { r: number; c: number } {
  const row = Math.floor((sq - 1) / 10)           // 0-based from bottom
  const col = row % 2 === 0
    ? (sq - 1) % 10
    : 9 - (sq - 1) % 10
  return { r: 9 - row, c: col }                   // flip: row 9 = bottom
}

// ─── Dice component ──────────────────────────────────────────────────────────

const DOT_POSITIONS: Record<number, [number, number][]> = {
  1: [[50, 50]],
  2: [[25, 25], [75, 75]],
  3: [[25, 25], [50, 50], [75, 75]],
  4: [[25, 25], [75, 25], [25, 75], [75, 75]],
  5: [[25, 25], [75, 25], [50, 50], [25, 75], [75, 75]],
  6: [[25, 20], [75, 20], [25, 50], [75, 50], [25, 80], [75, 80]],
}

function DieFace({ value, rolling }: { value: number; rolling: boolean }) {
  const dots = DOT_POSITIONS[value] ?? DOT_POSITIONS[1]
  return (
    <div style={{
      width: 52, height: 52, borderRadius: 12,
      background: rolling ? '#2a1a4a' : '#fff',
      border: '2px solid #a855f7',
      position: 'relative',
      boxShadow: rolling ? '0 0 20px #a855f7' : '0 2px 8px #00000044',
      transition: 'all 0.1s',
      flexShrink: 0,
    }}>
      {dots.map(([x, y], i) => (
        <div key={i} style={{
          position: 'absolute',
          width: 9, height: 9, borderRadius: '50%',
          background: rolling ? '#a855f7' : '#1a1a2e',
          left: `${x}%`, top: `${y}%`,
          transform: 'translate(-50%,-50%)',
        }} />
      ))}
    </div>
  )
}

// ─── Main screen ─────────────────────────────────────────────────────────────

export default function SnakeLadderScreen() {
  const navigate = useNavigate()
  const location = useLocation()
  const loc = location.state as { numPlayers: number; numBots: number } | null

  const numPlayers = loc?.numPlayers ?? 2
  const numBots = loc?.numBots ?? 1
  const humanCount = numPlayers - numBots

  const [positions, setPositions] = useState(() => Array(numPlayers).fill(0))
  const [current, setCurrent] = useState(0)
  const [dice, setDice] = useState(1)
  const [rolling, setRolling] = useState(false)
  const [message, setMessage] = useState('Tap dice to roll!')
  const [winner, setWinner] = useState<number | null>(null)
  const [moved, setMoved] = useState<number | null>(null)   // highlights moved player
  const rollInterval = useRef<ReturnType<typeof setInterval> | null>(null)

  // Redirect if no state
  useEffect(() => {
    if (!loc) navigate('/snakeladder/mode')
  }, [])

  function rollDice(): number {
    return Math.floor(Math.random() * 6) + 1
  }

  function doMove(playerIdx: number, roll: number, pos: number[]): { newPos: number[]; msg: string } {
    const newPos = [...pos]
    let sq = newPos[playerIdx] + roll

    if (sq > 100) {
      // Bounce back
      sq = 100 - (sq - 100)
    }

    let msg = `${PLAYER_NAMES[playerIdx]} rolled ${roll}`

    if (SNAKES[sq]) {
      msg += ` 🐍 Snake! ${sq} → ${SNAKES[sq]}`
      sq = SNAKES[sq]
    } else if (LADDERS[sq]) {
      msg += ` 🪜 Ladder! ${sq} → ${LADDERS[sq]}`
      sq = LADDERS[sq]
    }

    if (sq === 100) msg += ' 🎉 WIN!'
    newPos[playerIdx] = sq
    return { newPos, msg }
  }

  async function handleRoll() {
    if (rolling || winner !== null) return

    // Animate dice
    setRolling(true)
    let ticks = 0
    rollInterval.current = setInterval(() => {
      setDice(Math.floor(Math.random() * 6) + 1)
      ticks++
      if (ticks >= 10) {
        clearInterval(rollInterval.current!)
        const finalRoll = rollDice()
        setDice(finalRoll)
        setRolling(false)
        afterRoll(finalRoll)
      }
    }, 80)
  }

  function afterRoll(roll: number) {
    setPositions(prev => {
      const { newPos, msg } = doMove(current, roll, prev)
      setMessage(msg)
      setMoved(current)
      setTimeout(() => setMoved(null), 1200)

      if (newPos[current] === 100) {
        setWinner(current)
        return newPos
      }

      // Next player (skip if already won)
      let next = (current + 1) % numPlayers
      setCurrent(next)

      // If next player is a bot, auto-roll after delay
      if (next >= humanCount) {
        setTimeout(() => triggerBotRoll(next, newPos), 1200)
      }

      return newPos
    })
  }

  function triggerBotRoll(botIdx: number, _pos: number[]) {
    setRolling(true)
    let ticks = 0
    const interval = setInterval(() => {
      setDice(Math.floor(Math.random() * 6) + 1)
      ticks++
      if (ticks >= 8) {
        clearInterval(interval)
        const roll = rollDice()
        setDice(roll)
        setRolling(false)

        setPositions(prev2 => {
          const { newPos: np2, msg } = doMove(botIdx, roll, prev2)
          setMessage(msg)
          setMoved(botIdx)
          setTimeout(() => setMoved(null), 1200)

          if (np2[botIdx] === 100) {
            setWinner(botIdx)
            return np2
          }

          const next2 = (botIdx + 1) % numPlayers
          setCurrent(next2)

          if (next2 >= humanCount) {
            setTimeout(() => triggerBotRoll(next2, np2), 1400)
          }

          return np2
        })
      }
    }, 80)
  }

  function restart() {
    setPositions(Array(numPlayers).fill(0))
    setCurrent(0)
    setDice(1)
    setMessage('Tap dice to roll!')
    setWinner(null)
    setMoved(null)
  }

  const isHumanTurn = current < humanCount && winner === null

  // ── Board rendering ──────────────────────────────────────────────────────

  // Build grid: 10x10 array of square numbers
  const grid: number[][] = Array.from({ length: 10 }, (_, ri) => {
    const row = 9 - ri   // row 0 = bottom physically
    return Array.from({ length: 10 }, (_, ci) => {
      const sq = row * 10 + (row % 2 === 0 ? ci + 1 : 10 - ci)
      return sq
    })
  })

  // Player positions on each square
  const sqPlayers: Record<number, number[]> = {}
  positions.forEach((sq, pi) => {
    if (sq > 0) {
      if (!sqPlayers[sq]) sqPlayers[sq] = []
      sqPlayers[sq].push(pi)
    }
  })

  return (
    <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', background: '#0a0a1a', overflow: 'hidden' }}>

      {/* Top bar */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px 14px', borderBottom: '1px solid #1a1a30', background: '#0d0d20', flexShrink: 0 }}>
        <button onClick={() => navigate('/snakeladder/mode')} style={{ background: 'none', border: 'none', color: '#a855f7', fontSize: 20, cursor: 'pointer', padding: 0 }}>‹</button>
        <span style={{ flex: 1, color: '#fff', fontWeight: 800, fontSize: 15 }}>🐍 Snake & Ladder</span>
        <span style={{ color: '#6b7280', fontSize: 11 }}>{numPlayers}P{numBots > 0 ? ` · ${numBots} Bot` : ''}</span>
      </div>

      {/* Player row */}
      <div style={{ display: 'flex', gap: 6, padding: '8px 12px', background: '#0d0d1a', flexShrink: 0 }}>
        {Array.from({ length: numPlayers }).map((_, i) => (
          <div key={i} style={{
            flex: 1, borderRadius: 10, padding: '6px 8px',
            background: current === i && winner === null ? `${PLAYER_COLORS[i]}22` : '#1a1a2a',
            border: `1.5px solid ${current === i && winner === null ? PLAYER_COLORS[i] : '#2a2a3a'}`,
            textAlign: 'center', transition: 'all 0.3s',
          }}>
            <div style={{ fontSize: 16 }}>{PLAYER_EMOJI[i]}</div>
            <div style={{ color: PLAYER_COLORS[i], fontSize: 10, fontWeight: 700 }}>
              {i < humanCount ? PLAYER_NAMES[i] : `Bot${i - humanCount + 1}`}
            </div>
            <div style={{ color: '#9ca3af', fontSize: 9 }}>
              {positions[i] === 0 ? 'Start' : `Sq ${positions[i]}`}
            </div>
          </div>
        ))}
      </div>

      {/* Board */}
      <div style={{ flex: 1, overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '4px 8px' }}>
        <div style={{ position: 'relative', width: '100%', maxWidth: 360, aspectRatio: '1' }}>
          {/* Grid */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(10,1fr)', width: '100%', height: '100%', border: '2px solid #2a2a4a', borderRadius: 8, overflow: 'hidden' }}>
            {grid.map((row, ri) =>
              row.map((sq, ci) => {
                const isSnakeHead = sq in SNAKES
                const isLadderBase = sq in LADDERS
                const isSnakeTail = Object.values(SNAKES).includes(sq)
                const isLadderTop = Object.values(LADDERS).includes(sq)
                const playersHere = sqPlayers[sq] ?? []
                const isLight = (ri + ci) % 2 === 0

                let bg = isLight ? '#1a1a2e' : '#12122a'
                if (isSnakeHead) bg = '#2a1010'
                else if (isLadderBase) bg = '#0a2010'

                return (
                  <div key={`${ri}-${ci}`} style={{
                    background: bg,
                    border: '0.5px solid #2a2a3a',
                    display: 'flex', flexDirection: 'column',
                    alignItems: 'center', justifyContent: 'center',
                    position: 'relative', fontSize: 7,
                    overflow: 'hidden',
                  }}>
                    {/* Square number */}
                    <span style={{ color: '#4b5563', fontSize: 6, position: 'absolute', top: 1, left: 2, lineHeight: 1 }}>{sq}</span>

                    {/* Snake/Ladder icon */}
                    {isSnakeHead && <span style={{ fontSize: 12 }}>🐍</span>}
                    {isLadderBase && <span style={{ fontSize: 12 }}>🪜</span>}
                    {isSnakeTail && !isSnakeHead && <span style={{ fontSize: 8, opacity: 0.5 }}>☠</span>}
                    {isLadderTop && !isLadderBase && <span style={{ fontSize: 8, opacity: 0.5 }}>⭐</span>}

                    {/* Player tokens */}
                    {playersHere.length > 0 && (
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 1, justifyContent: 'center' }}>
                        {playersHere.map(pi => (
                          <div key={pi} style={{
                            width: 10, height: 10, borderRadius: '50%',
                            background: PLAYER_COLORS[pi],
                            border: `1.5px solid #fff`,
                            boxShadow: moved === pi ? `0 0 6px ${PLAYER_COLORS[pi]}` : 'none',
                            transition: 'box-shadow 0.3s',
                          }} />
                        ))}
                      </div>
                    )}
                  </div>
                )
              })
            )}
          </div>

          {/* Snake & Ladder lines overlay (SVG) */}
          <svg style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none' }}>
            {/* Snakes */}
            {Object.entries(SNAKES).map(([from, to]) => {
              const f = squareToGrid(Number(from))
              const t = squareToGrid(Number(to))
              const cellPct = 100 / 10
              const fx = (f.c + 0.5) * cellPct
              const fy = (f.r + 0.5) * cellPct
              const tx = (t.c + 0.5) * cellPct
              const ty = (t.r + 0.5) * cellPct
              return (
                <line key={`s${from}`}
                  x1={`${fx}%`} y1={`${fy}%`} x2={`${tx}%`} y2={`${ty}%`}
                  stroke="#ef4444" strokeWidth="2" strokeDasharray="4 2" opacity="0.6"
                />
              )
            })}
            {/* Ladders */}
            {Object.entries(LADDERS).map(([from, to]) => {
              const f = squareToGrid(Number(from))
              const t = squareToGrid(Number(to))
              const cellPct = 100 / 10
              const fx = (f.c + 0.5) * cellPct
              const fy = (f.r + 0.5) * cellPct
              const tx = (t.c + 0.5) * cellPct
              const ty = (t.r + 0.5) * cellPct
              return (
                <line key={`l${from}`}
                  x1={`${fx}%`} y1={`${fy}%`} x2={`${tx}%`} y2={`${ty}%`}
                  stroke="#22c55e" strokeWidth="2.5" opacity="0.7"
                />
              )
            })}
          </svg>
        </div>
      </div>

      {/* Message */}
      <div style={{ textAlign: 'center', padding: '4px 16px', color: '#9ca3af', fontSize: 12, minHeight: 24, flexShrink: 0 }}>
        {message}
      </div>

      {/* Dice + action area */}
      <div style={{
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        padding: '10px 20px', background: '#0d0d20', borderTop: '1px solid #1a1a30', flexShrink: 0,
      }}>
        <button onClick={() => navigate('/snakeladder/mode')} style={{
          background: '#1a1a30', border: '1px solid #2a2a4a', borderRadius: 10,
          color: '#9ca3af', fontSize: 12, fontWeight: 700, padding: '8px 16px', cursor: 'pointer',
        }}>MENU</button>

        {/* Dice button */}
        <button
          onClick={handleRoll}
          disabled={!isHumanTurn || rolling}
          style={{
            background: 'none', border: 'none', cursor: isHumanTurn && !rolling ? 'pointer' : 'default',
            opacity: isHumanTurn && !rolling ? 1 : 0.5, padding: 0,
          }}
        >
          <DieFace value={dice} rolling={rolling} />
        </button>

        <button onClick={restart} style={{
          background: '#1a1a30', border: '1px solid #2a2a4a', borderRadius: 10,
          color: '#9ca3af', fontSize: 12, fontWeight: 700, padding: '8px 16px', cursor: 'pointer',
        }}>RESTART</button>
      </div>

      {/* Win overlay */}
      {winner !== null && (
        <div style={{
          position: 'absolute', inset: 0, zIndex: 50,
          background: '#00000099', display: 'flex', alignItems: 'center', justifyContent: 'center',
        }}>
          <div style={{
            background: '#0d0d20', borderRadius: 20, padding: 28, textAlign: 'center',
            border: `1px solid ${PLAYER_COLORS[winner]}`,
            boxShadow: `0 0 40px ${PLAYER_COLORS[winner]}44`, width: 240,
          }}>
            <div style={{ fontSize: 56 }}>{PLAYER_EMOJI[winner]}</div>
            <div style={{ color: PLAYER_COLORS[winner], fontWeight: 900, fontSize: 24, marginTop: 8 }}>
              {winner < humanCount ? PLAYER_NAMES[winner] : `Bot ${winner - humanCount + 1}`} Wins!
            </div>
            <div style={{ color: '#9ca3af', fontSize: 13, marginBottom: 20, marginTop: 4 }}>🎉 Reached Square 100!</div>
            <div style={{ display: 'flex', gap: 10 }}>
              <button onClick={() => navigate('/snakeladder/mode')} style={{
                flex: 1, padding: '12px 0', borderRadius: 12,
                background: '#1a1a30', border: '1px solid #2a2a4a',
                color: '#9ca3af', fontWeight: 700, fontSize: 13, cursor: 'pointer',
              }}>Menu</button>
              <button onClick={restart} style={{
                flex: 1, padding: '12px 0', borderRadius: 12,
                background: 'linear-gradient(135deg,#a855f7,#ec4899)',
                border: 'none', color: '#fff', fontWeight: 900, fontSize: 13, cursor: 'pointer',
              }}>Play Again</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
