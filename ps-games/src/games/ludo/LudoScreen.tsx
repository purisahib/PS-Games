import { useEffect, useRef, useState } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { usePlayerStore } from '../../store/playerStore'
import { createLudoGame } from './LudoGame'
import type { LudoConfig } from './LudoGame'
import type { LudoStateUpdate } from './scenes/GameScene'
import type Phaser from 'phaser'
import type { PlayerColor } from './logic/LudoRules'

// ─── Helpers ────────────────────────────────────────────────────────────────

const COLOR_CSS: Record<PlayerColor, string> = {
  red:    '#ef4444',
  blue:   '#3b82f6',
  yellow: '#f59e0b',
  green:  '#22c55e',
}
const COLOR_GLOW: Record<PlayerColor, string> = {
  red:    '#ef444444',
  blue:   '#3b82f644',
  yellow: '#f59e0b44',
  green:  '#22c55e44',
}
const PLAYER_LABELS: Record<PlayerColor, string> = {
  red: 'P3', blue: 'P4', yellow: 'P2', green: 'P1',
}
const PLAYER_NAMES: Record<PlayerColor, string> = {
  red: 'RED', blue: 'BLUE', yellow: 'YELLOW', green: 'GREEN',
}

function DieFace({ value, size = 40 }: { value: number; size?: number }) {
  const dotPos: Record<number, Array<[number, number]>> = {
    1: [[50, 50]],
    2: [[25, 25], [75, 75]],
    3: [[25, 25], [50, 50], [75, 75]],
    4: [[25, 25], [75, 25], [25, 75], [75, 75]],
    5: [[25, 25], [75, 25], [50, 50], [25, 75], [75, 75]],
    6: [[25, 20], [75, 20], [25, 50], [75, 50], [25, 80], [75, 80]],
  }
  const dots = dotPos[value] ?? dotPos[1]
  return (
    <svg width={size} height={size} viewBox="0 0 100 100">
      <rect x="4" y="4" width="92" height="92" rx="18" fill="#fff"
        stroke="#e2e8f0" strokeWidth="2" />
      {dots.map(([cx, cy], i) => (
        <circle key={i} cx={cx} cy={cy} r="9" fill="#1e1b4b" />
      ))}
    </svg>
  )
}

// ─── Player Panel ────────────────────────────────────────────────────────────

function PlayerPanel({
  color, label, name, isBot, isActive, finished, tokenPositions,
}: {
  color: PlayerColor
  label: string
  name: string
  isBot: boolean
  isActive: boolean
  finished: boolean
  tokenPositions: number[]
}) {
  const c = COLOR_CSS[color]
  const glow = COLOR_GLOW[color]
  return (
    <div style={{
      flex: 1,
      background: isActive
        ? `linear-gradient(135deg, ${glow}, #1a1a30)`
        : '#0f0f1e',
      border: `1.5px solid ${isActive ? c : '#1e1e3a'}`,
      borderRadius: 10,
      padding: '6px 8px',
      display: 'flex',
      flexDirection: 'column',
      gap: 4,
      position: 'relative',
      transition: 'all 0.3s',
      boxShadow: isActive ? `0 0 12px ${glow}` : 'none',
    }}>
      {/* Crown when active */}
      {isActive && (
        <div style={{
          position: 'absolute', top: -8, left: '50%', transform: 'translateX(-50%)',
          fontSize: 12, lineHeight: 1,
        }}>👑</div>
      )}

      {/* Header row */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
        <div style={{
          width: 22, height: 22, borderRadius: '50%',
          background: c, boxShadow: `0 0 6px ${c}88`,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontSize: 8, fontWeight: 800, color: '#fff', flexShrink: 0,
        }}>{label}</div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{
            fontSize: 9, fontWeight: 700, color: isActive ? c : '#9ca3af',
            letterSpacing: 0.5, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
          }}>{name}{isBot ? ' 🤖' : ''}</div>
          {finished && (
            <div style={{ fontSize: 8, color: '#fbbf24' }}>✓ DONE</div>
          )}
        </div>
      </div>

      {/* Token dots */}
      <div style={{ display: 'flex', gap: 3, justifyContent: 'center' }}>
        {tokenPositions.map((pos, i) => {
          const done = pos === 57
          const onBoard = pos >= 0 && pos !== 57
          return (
            <div key={i} style={{
              width: 10, height: 10, borderRadius: '50%',
              background: done ? c : onBoard ? `${c}88` : '#1e1e3a',
              border: `1px solid ${done ? c : '#2a2a4a'}`,
              boxShadow: done ? `0 0 4px ${c}` : 'none',
            }} />
          )
        })}
      </div>
    </div>
  )
}

// ─── Main Screen ─────────────────────────────────────────────────────────────

export default function LudoScreen() {
  const navigate = useNavigate()
  const location = useLocation()
  const setLastPlayed = usePlayerStore((s) => s.setLastPlayed)
  const coins = usePlayerStore((s) => s.coins)
  const gems = usePlayerStore((s) => s.gems)

  const containerRef = useRef<HTMLDivElement>(null)
  const gameRef = useRef<Phaser.Game | null>(null)
  const [gameState, setGameState] = useState<LudoStateUpdate | null>(null)
  const [config, setConfig] = useState<LudoConfig | null>(null)
  const [rolling, setRolling] = useState(false)
  const [rollCount, setRollCount] = useState(0)

  // Derive config from route state — redirect back if missing
  useEffect(() => {
    const state = location.state as { numPlayers?: number; numBots?: number } | null
    if (state?.numPlayers !== undefined && state?.numBots !== undefined) {
      setConfig({ numPlayers: state.numPlayers, numBots: state.numBots })
    } else {
      navigate('/ludo/mode', { replace: true })
    }
  }, [location.state, navigate])


  // Mount Phaser once config is ready
  useEffect(() => {
    if (!config) return
    setLastPlayed('ludo')
    const el = containerRef.current
    if (!el || gameRef.current) return

    const game = createLudoGame(
      el,
      config,
      (winner: string) => {
        gameRef.current?.destroy(true)
        gameRef.current = null
        navigate('/result', { state: { winner, coinsEarned: 500, gemsEarned: 120 } })
      }
    )

    game.events.on('ludo:state-update', (state: LudoStateUpdate) => {
      setGameState(state)
      if (state.phase === 'roll') {
        setRolling(false)
        setRollCount((n) => n + 1)
      }
      if (state.phase === 'bot') setRolling(true)
    })

    gameRef.current = game

    return () => {
      game.events.off('ludo:state-update')
      game.destroy(true)
      gameRef.current = null
    }
  }, [config, navigate, setLastPlayed])

  const handleRoll = () => {
    if (!gameRef.current) return
    if (gameState?.phase !== 'roll') return
    setRolling(true)
    gameRef.current.events.emit('ludo:roll')
  }

  // Config not ready yet (redirect in progress)
  if (!config) return null

  const phase = gameState?.phase ?? 'roll'
  const currentColor = gameState?.currentColor ?? 'red'
  const lastRoll = gameState?.lastRoll ?? 0
  const players = gameState?.players ?? []

  // Identify player panels by position
  // green = top-left (P1), yellow = top-right (P2), red = bottom-left (P3), blue = bottom-right (P4)
  const topLeft  = players.find((p) => p.color === 'green')
  const topRight = players.find((p) => p.color === 'yellow')
  const botLeft  = players.find((p) => p.color === 'red')
  const botRight = players.find((p) => p.color === 'blue')

  const canRoll = phase === 'roll' &&
    players.find((p) => p.color === currentColor)?.isBot === false

  const rollsLeft = Math.max(0, 15 - rollCount)

  return (
    <div style={{
      width: '100%', height: '100%',
      background: '#09090f',
      display: 'flex', flexDirection: 'column',
      overflow: 'hidden',
    }}>

      {/* ── Top Bar ───────────────────────────────────────────── */}
      <div style={{
        height: 44, flexShrink: 0,
        background: '#0d0d1e',
        borderBottom: '1px solid #1e1e3a',
        display: 'flex', alignItems: 'center',
        padding: '0 10px', gap: 8,
      }}>
        <button onClick={() => navigate(-1)} style={{
          width: 32, height: 32, borderRadius: 8,
          background: '#ffffff0c', border: '1px solid #ffffff18',
          color: '#fff', fontSize: 16, cursor: 'pointer',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
        }}>
          <span style={{ lineHeight: 1 }}>☰</span>
        </button>

        <div style={{ flex: 1, display: 'flex', alignItems: 'center', gap: 6 }}>
          <span style={{
            fontSize: 14, fontWeight: 900, letterSpacing: 2,
            background: 'linear-gradient(90deg, #06b6d4, #a855f7)',
            WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent',
          }}>LUDO</span>
          <div style={{
            fontSize: 8, fontWeight: 700, letterSpacing: 1,
            background: '#a855f722', border: '1px solid #a855f755',
            borderRadius: 20, padding: '2px 7px', color: '#c084fc',
          }}>CLASSIC</div>
        </div>

        {/* Currency pills */}
        <div style={{
          display: 'flex', alignItems: 'center', gap: 2,
          background: '#1a1a30', borderRadius: 20,
          padding: '3px 8px', border: '1px solid #06b6d433',
        }}>
          <span style={{ fontSize: 10 }}>🪙</span>
          <span style={{ fontSize: 10, fontWeight: 700, color: '#fbbf24' }}>
            {coins.toLocaleString()}
          </span>
        </div>
        <div style={{
          display: 'flex', alignItems: 'center', gap: 2,
          background: '#1a1a30', borderRadius: 20,
          padding: '3px 8px', border: '1px solid #a855f733',
        }}>
          <span style={{ fontSize: 10 }}>💎</span>
          <span style={{ fontSize: 10, fontWeight: 700, color: '#c084fc' }}>{gems}</span>
        </div>
      </div>

      {/* ── Top Player Row ─────────────────────────────────────── */}
      <div style={{
        flexShrink: 0, height: 72,
        display: 'flex', alignItems: 'center',
        padding: '6px 8px', gap: 6,
        background: '#0b0b1a',
      }}>
        {topLeft ? (
          <PlayerPanel
            color={topLeft.color}
            label={PLAYER_LABELS[topLeft.color]}
            name={PLAYER_NAMES[topLeft.color]}
            isBot={topLeft.isBot}
            isActive={currentColor === topLeft.color}
            finished={topLeft.finished}
            tokenPositions={topLeft.tokenPositions}
          />
        ) : <div style={{ flex: 1 }} />}

        {/* Center timer */}
        <div style={{
          flexShrink: 0, display: 'flex', flexDirection: 'column',
          alignItems: 'center', justifyContent: 'center', gap: 2,
          width: 52,
        }}>
          <div style={{
            fontSize: 14, fontWeight: 800, color: '#fff',
            fontVariantNumeric: 'tabular-nums', letterSpacing: 1,
          }}>
            {phase === 'bot' ? '⏳' : phase === 'win' ? '🏆' : '◉'}
          </div>
          <div style={{ fontSize: 8, color: '#6b7280', letterSpacing: 1, textTransform: 'uppercase' }}>
            {phase === 'bot' ? 'BOT' : phase === 'move' ? 'PICK' : phase === 'win' ? 'WIN' : 'ROLL'}
          </div>
        </div>

        {topRight ? (
          <PlayerPanel
            color={topRight.color}
            label={PLAYER_LABELS[topRight.color]}
            name={PLAYER_NAMES[topRight.color]}
            isBot={topRight.isBot}
            isActive={currentColor === topRight.color}
            finished={topRight.finished}
            tokenPositions={topRight.tokenPositions}
          />
        ) : <div style={{ flex: 1 }} />}
      </div>

      {/* ── Phaser Board ──────────────────────────────────────── */}
      <div style={{ flex: 1, position: 'relative', overflow: 'hidden', background: '#09090f' }}>
        <div ref={containerRef} style={{ width: '100%', height: '100%' }} />

        {/* Win overlay */}
        {phase === 'win' && gameState?.winner && (
          <div style={{
            position: 'absolute', inset: 0,
            background: '#000000cc',
            display: 'flex', flexDirection: 'column',
            alignItems: 'center', justifyContent: 'center',
            gap: 12, zIndex: 50,
          }}>
            <div style={{ fontSize: 48 }}>🏆</div>
            <div style={{
              fontSize: 22, fontWeight: 900, letterSpacing: 2,
              color: COLOR_CSS[gameState.winner],
              textShadow: `0 0 20px ${COLOR_CSS[gameState.winner]}`,
            }}>
              {PLAYER_NAMES[gameState.winner]} WINS!
            </div>
          </div>
        )}
      </div>

      {/* ── Bottom Player Row + Dice ───────────────────────────── */}
      <div style={{
        flexShrink: 0, height: 72,
        display: 'flex', alignItems: 'center',
        padding: '6px 8px', gap: 6,
        background: '#0b0b1a',
      }}>
        {botLeft ? (
          <PlayerPanel
            color={botLeft.color}
            label={PLAYER_LABELS[botLeft.color]}
            name={PLAYER_NAMES[botLeft.color]}
            isBot={botLeft.isBot}
            isActive={currentColor === botLeft.color}
            finished={botLeft.finished}
            tokenPositions={botLeft.tokenPositions}
          />
        ) : <div style={{ flex: 1 }} />}

        {/* Center Dice Area */}
        <div style={{
          flexShrink: 0, width: 90,
          display: 'flex', flexDirection: 'column',
          alignItems: 'center', gap: 3,
        }}>
          <div style={{ fontSize: 8, color: '#6b7280', letterSpacing: 1 }}>
            {rollsLeft} ROLLS LEFT
          </div>
          <button
            onClick={handleRoll}
            disabled={!canRoll || rolling}
            style={{
              width: 60, height: 60,
              background: canRoll && !rolling
                ? 'linear-gradient(135deg, #a855f7, #6366f1)'
                : '#1a1a30',
              border: `2px solid ${canRoll && !rolling ? '#a855f788' : '#2a2a4a'}`,
              borderRadius: 14,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              cursor: canRoll && !rolling ? 'pointer' : 'not-allowed',
              boxShadow: canRoll && !rolling ? '0 0 16px #a855f766' : 'none',
              transition: 'all 0.2s',
            }}
          >
            {lastRoll > 0
              ? <DieFace value={lastRoll} size={36} />
              : <span style={{ fontSize: 28 }}>🎲</span>}
          </button>
          <div style={{
            fontSize: 9, fontWeight: 700, letterSpacing: 1,
            background: canRoll && !rolling
              ? 'linear-gradient(90deg, #06b6d4, #a855f7)'
              : 'none',
            WebkitBackgroundClip: canRoll && !rolling ? 'text' : 'unset',
            WebkitTextFillColor: canRoll && !rolling ? 'transparent' : '#4b5563',
            color: canRoll && !rolling ? 'transparent' : '#4b5563',
          }}>
            {rolling ? 'ROLLING...' : canRoll ? 'ROLL DICE' : phase === 'move' ? 'TAP TOKEN' : 'WAIT...'}
          </div>
        </div>

        {botRight ? (
          <PlayerPanel
            color={botRight.color}
            label={PLAYER_LABELS[botRight.color]}
            name={PLAYER_NAMES[botRight.color]}
            isBot={botRight.isBot}
            isActive={currentColor === botRight.color}
            finished={botRight.finished}
            tokenPositions={botRight.tokenPositions}
          />
        ) : <div style={{ flex: 1 }} />}
      </div>

      {/* ── Action Bar ────────────────────────────────────────── */}
      <div style={{
        flexShrink: 0, height: 52,
        background: '#0d0d1e',
        borderTop: '1px solid #1e1e3a',
        display: 'flex', alignItems: 'center',
        padding: '0 8px', gap: 4,
      }}>
        {[
          { icon: '😀', label: 'EMOJI' },
          { icon: '💬', label: 'CHAT' },
          { icon: '↩', label: 'UNDO', badge: 2 },
          { icon: '💡', label: 'HINT', badge: 3 },
        ].map((btn) => (
          <button key={btn.label} style={{
            flex: 1, height: 38,
            background: '#ffffff08', border: '1px solid #ffffff0e',
            borderRadius: 8, cursor: 'pointer',
            display: 'flex', flexDirection: 'column',
            alignItems: 'center', justifyContent: 'center', gap: 1,
            position: 'relative',
          }}>
            <span style={{ fontSize: 14 }}>{btn.icon}</span>
            <span style={{ fontSize: 7, color: '#6b7280', fontWeight: 600 }}>{btn.label}</span>
            {btn.badge && (
              <div style={{
                position: 'absolute', top: 4, right: 6,
                width: 12, height: 12, borderRadius: '50%',
                background: '#a855f7', fontSize: 7, color: '#fff',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontWeight: 700,
              }}>{btn.badge}</div>
            )}
          </button>
        ))}
      </div>

    </div>
  )
}
