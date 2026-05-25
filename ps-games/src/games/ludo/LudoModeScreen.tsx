import { useNavigate } from 'react-router-dom'

const PLAYER_COLORS = ['#22c55e', '#f59e0b', '#ef4444', '#3b82f6']

const MODES = [
  {
    key: 'pvp2',
    title: 'Player vs Player',
    badge: '2 PLAYER',
    desc: '2 Human Players · No Bots',
    players: [true, true],
    numPlayers: 2, numBots: 0,
    color: '#06b6d4',
    glow: '#06b6d422',
    icon: '👥',
  },
  {
    key: 'pvp4',
    title: 'Player vs Player',
    badge: '4 PLAYER',
    desc: '4 Human Players · No Bots',
    players: [true, true, true, true],
    numPlayers: 4, numBots: 0,
    color: '#a855f7',
    glow: '#a855f722',
    icon: '👨‍👩‍👧‍👦',
  },
  {
    key: 'pvc2',
    title: 'Player vs Computer',
    badge: '2 PLAYER',
    desc: '1 Human + 1 Computer Bot',
    players: [true, false],
    numPlayers: 2, numBots: 1,
    color: '#22c55e',
    glow: '#22c55e22',
    icon: '🤖',
  },
  {
    key: 'pvc4',
    title: 'Player vs Computer',
    badge: '4 PLAYER',
    desc: '1 Human + 3 Computer Bots',
    players: [true, false, false, false],
    numPlayers: 4, numBots: 3,
    color: '#f59e0b',
    glow: '#f59e0b22',
    icon: '🎮',
  },
]

export default function LudoModeScreen() {
  const navigate = useNavigate()

  const startGame = (numPlayers: number, numBots: number) => {
    navigate('/play/ludo', { state: { numPlayers, numBots } })
  }

  return (
    <div style={{
      width: '100%', height: '100%',
      background: '#060614',
      display: 'flex', flexDirection: 'column',
      overflow: 'hidden',
    }}>

      {/* ── Header ─────────────────────────────────────────── */}
      <div style={{
        flexShrink: 0,
        background: '#08081a',
        borderBottom: '1px solid #1e1e3a',
        padding: '12px 16px',
        display: 'flex', alignItems: 'center', gap: 12,
      }}>
        <button onClick={() => navigate(-1)} style={{
          width: 36, height: 36, borderRadius: 10,
          background: '#12123a', border: '1px solid #2a2a4a',
          color: '#9ca3af', fontSize: 18, cursor: 'pointer',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
        }}>←</button>

        {/* Dice icon */}
        <div style={{
          width: 48, height: 48, borderRadius: 12,
          background: 'linear-gradient(135deg, #a855f7, #6366f1)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontSize: 28, boxShadow: '0 0 16px #a855f766',
        }}>🎲</div>

        <div>
          <div style={{
            fontSize: 20, fontWeight: 900, letterSpacing: 3,
            background: 'linear-gradient(90deg, #06b6d4, #a855f7)',
            WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent',
          }}>LUDO</div>
          <div style={{ fontSize: 10, color: '#6b7280', letterSpacing: 2, marginTop: -2 }}>SELECT GAME MODE</div>
        </div>
      </div>

      {/* ── Hero decoration ────────────────────────────────── */}
      <div style={{
        flexShrink: 0,
        padding: '20px 16px 8px',
        textAlign: 'center',
        position: 'relative',
      }}>
        {/* Background glow orbs */}
        <div style={{ position: 'absolute', top: 0, left: '20%', width: 120, height: 120, borderRadius: '50%', background: '#06b6d408', filter: 'blur(30px)', pointerEvents: 'none' }} />
        <div style={{ position: 'absolute', top: 0, right: '20%', width: 120, height: 120, borderRadius: '50%', background: '#a855f708', filter: 'blur(30px)', pointerEvents: 'none' }} />

        <div style={{ fontSize: 13, color: '#4b5563', fontWeight: 600, letterSpacing: 2 }}>
          CHOOSE HOW YOU WANT TO PLAY
        </div>
      </div>

      {/* ── Mode Cards ─────────────────────────────────────── */}
      <div style={{ flex: 1, overflowY: 'auto', padding: '8px 16px 24px', display: 'flex', flexDirection: 'column', gap: 12 }}>
        {MODES.map((mode) => (
          <button
            key={mode.key}
            onClick={() => startGame(mode.numPlayers, mode.numBots)}
            style={{
              width: '100%',
              background: `linear-gradient(135deg, ${mode.glow}, #0d0d1e)`,
              border: `1.5px solid ${mode.color}55`,
              borderRadius: 16,
              padding: '16px 18px',
              cursor: 'pointer',
              display: 'flex', alignItems: 'center', gap: 14,
              textAlign: 'left',
              transition: 'all 0.2s',
              position: 'relative',
              overflow: 'hidden',
            }}
          >
            {/* Background shimmer */}
            <div style={{
              position: 'absolute', inset: 0,
              background: `linear-gradient(135deg, ${mode.color}08 0%, transparent 60%)`,
              pointerEvents: 'none',
            }} />

            {/* Mode icon circle */}
            <div style={{
              width: 56, height: 56, borderRadius: 14, flexShrink: 0,
              background: `${mode.color}18`,
              border: `1.5px solid ${mode.color}55`,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: 26,
              boxShadow: `0 0 12px ${mode.color}33`,
            }}>{mode.icon}</div>

            {/* Text content */}
            <div style={{ flex: 1, minWidth: 0 }}>
              {/* Badge */}
              <div style={{
                display: 'inline-flex', alignItems: 'center',
                background: `${mode.color}22`, border: `1px solid ${mode.color}55`,
                borderRadius: 20, padding: '2px 8px', marginBottom: 5,
              }}>
                <span style={{ fontSize: 9, fontWeight: 800, color: mode.color, letterSpacing: 1 }}>
                  {mode.badge}
                </span>
              </div>
              <div style={{ fontSize: 15, fontWeight: 800, color: '#fff', lineHeight: 1.2, marginBottom: 3 }}>
                {mode.title}
              </div>
              <div style={{ fontSize: 11, color: '#6b7280', marginBottom: 8 }}>
                {mode.desc}
              </div>

              {/* Player avatar dots */}
              <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                {mode.players.map((isHuman, i) => (
                  <div key={i} style={{
                    width: 26, height: 26, borderRadius: '50%',
                    background: isHuman ? PLAYER_COLORS[i] : '#1e1e3a',
                    border: `2px solid ${isHuman ? PLAYER_COLORS[i] : '#2a2a4a'}`,
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontSize: 12,
                    boxShadow: isHuman ? `0 0 6px ${PLAYER_COLORS[i]}66` : 'none',
                  }}>
                    {isHuman ? '👤' : '🤖'}
                  </div>
                ))}
                {mode.numBots === 0 && (
                  <span style={{ fontSize: 9, color: '#4b5563', marginLeft: 4, fontWeight: 600 }}>
                    PASS & PLAY
                  </span>
                )}
                {mode.numBots > 0 && (
                  <span style={{ fontSize: 9, color: '#4b5563', marginLeft: 4, fontWeight: 600 }}>
                    VS AI
                  </span>
                )}
              </div>
            </div>

            {/* Arrow */}
            <div style={{
              flexShrink: 0, width: 32, height: 32, borderRadius: 8,
              background: `${mode.color}22`,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              color: mode.color, fontSize: 18, fontWeight: 700,
            }}>›</div>
          </button>
        ))}
      </div>

      {/* ── Bottom note ────────────────────────────────────── */}
      <div style={{
        flexShrink: 0,
        padding: '10px 16px',
        background: '#08081a',
        borderTop: '1px solid #1e1e3a',
        textAlign: 'center',
        fontSize: 11, color: '#4b5563',
      }}>
        🔒 100% Offline · No Internet Required
      </div>
    </div>
  )
}
