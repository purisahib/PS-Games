import { useNavigate } from 'react-router-dom'

const MODES = [
  { key: 'pvp2', title: 'Player vs Player', badge: '2 PLAYER', desc: '2 Human Players · No Bots', numPlayers: 2, numBots: 0, color: '#06b6d4' },
  { key: 'pvp4', title: 'Player vs Player', badge: '4 PLAYER', desc: '4 Human Players · No Bots', numPlayers: 4, numBots: 0, color: '#a855f7' },
  { key: 'pvc2', title: 'Player vs Computer', badge: '2 PLAYER', desc: '1 Human + 1 Computer Bot', numPlayers: 2, numBots: 1, color: '#22c55e' },
  { key: 'pvc4', title: 'Player vs Computer', badge: '4 PLAYER', desc: '1 Human + 3 Computer Bots', numPlayers: 4, numBots: 3, color: '#f59e0b' },
]

export default function SnakeLadderModeScreen() {
  const navigate = useNavigate()

  return (
    <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', background: '#0a0a1a', overflow: 'hidden' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '14px 16px', borderBottom: '1px solid #1a1a30', background: '#0d0d20' }}>
        <button onClick={() => navigate(-1)} style={{ background: 'none', border: 'none', color: '#a855f7', fontSize: 20, cursor: 'pointer', padding: 0 }}>‹</button>
        <span style={{ color: '#fff', fontWeight: 800, fontSize: 16, letterSpacing: 1 }}>🐍 Snake & Ladder</span>
      </div>

      <div style={{ flex: 1, overflowY: 'auto', padding: 16, display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div style={{ textAlign: 'center', marginBottom: 8 }}>
          <div style={{ fontSize: 64 }}>🐍</div>
          <div style={{ color: '#9ca3af', fontSize: 13, marginTop: 6 }}>Select your game mode</div>
        </div>

        {MODES.map(mode => (
          <button
            key={mode.key}
            onClick={() => navigate('/play/snakeladder', { state: { numPlayers: mode.numPlayers, numBots: mode.numBots } })}
            style={{
              width: '100%', background: '#0d0d20',
              border: `1.5px solid ${mode.color}44`, borderRadius: 16,
              padding: '18px 20px', display: 'flex', alignItems: 'center', gap: 16,
              cursor: 'pointer', textAlign: 'left', boxShadow: `0 0 20px ${mode.color}18`,
            }}
          >
            <div style={{
              width: 56, height: 56, borderRadius: 14,
              background: `${mode.color}22`, border: `1.5px solid ${mode.color}55`,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: 28, flexShrink: 0,
            }}>
              {mode.numBots > 0 ? '🤖' : '👥'}
            </div>
            <div style={{ flex: 1 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                <span style={{ color: '#fff', fontWeight: 800, fontSize: 15 }}>{mode.title}</span>
                <span style={{ background: `${mode.color}33`, color: mode.color, fontSize: 9, fontWeight: 900, letterSpacing: 1.5, padding: '2px 8px', borderRadius: 20 }}>{mode.badge}</span>
              </div>
              <div style={{ color: '#6b7280', fontSize: 12 }}>{mode.desc}</div>
            </div>
            <div style={{ color: mode.color, fontSize: 20 }}>›</div>
          </button>
        ))}
      </div>
    </div>
  )
}
