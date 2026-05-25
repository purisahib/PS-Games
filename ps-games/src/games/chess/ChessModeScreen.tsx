import { useNavigate } from 'react-router-dom'
import type { Difficulty } from './logic/ChessAI'

const MODES: Array<{
  key: string; title: string; subtitle: string; desc: string
  difficulty?: Difficulty; isPvP: boolean; color: string; icon: string
}> = [
  { key: 'pvp', title: 'Player vs Player', subtitle: '2 PLAYER', desc: '2 Human players on the same device', isPvP: true, color: '#06b6d4', icon: '♟' },
  { key: 'easy', title: 'vs Computer', subtitle: 'EASY AI', desc: 'Beginner friendly — AI plays randomly', difficulty: 'easy', isPvP: false, color: '#22c55e', icon: '🤖' },
  { key: 'medium', title: 'vs Computer', subtitle: 'MEDIUM AI', desc: 'Balanced challenge with smart moves', difficulty: 'medium', isPvP: false, color: '#f59e0b', icon: '🤖' },
  { key: 'hard', title: 'vs Computer', subtitle: 'HARD AI', desc: 'Expert level — plays near-optimal chess', difficulty: 'hard', isPvP: false, color: '#ef4444', icon: '🤖' },
]

export default function ChessModeScreen() {
  const navigate = useNavigate()

  function handleSelect(mode: typeof MODES[0]) {
    navigate('/play/chess', {
      state: { isPvP: mode.isPvP, difficulty: mode.difficulty ?? null },
    })
  }

  return (
    <div style={{
      width: '100%', height: '100%', display: 'flex', flexDirection: 'column',
      background: '#0a0a1a', overflow: 'hidden',
    }}>
      {/* Top bar */}
      <div style={{
        display: 'flex', alignItems: 'center', gap: 12,
        padding: '14px 16px', borderBottom: '1px solid #1a1a30',
        background: '#0d0d20',
      }}>
        <button
          onClick={() => navigate(-1)}
          style={{ background: 'none', border: 'none', color: '#a855f7', fontSize: 20, cursor: 'pointer', padding: 0 }}
        >‹</button>
        <span style={{ color: '#fff', fontWeight: 800, fontSize: 16, letterSpacing: 1 }}>Chess — Select Mode</span>
      </div>

      {/* Mode cards */}
      <div style={{ flex: 1, overflowY: 'auto', padding: 16, display: 'flex', flexDirection: 'column', gap: 14 }}>
        {MODES.map(mode => (
          <button
            key={mode.key}
            onClick={() => handleSelect(mode)}
            style={{
              width: '100%', background: '#0d0d20',
              border: `1.5px solid ${mode.color}44`,
              borderRadius: 16, padding: '18px 20px',
              display: 'flex', alignItems: 'center', gap: 16,
              cursor: 'pointer', textAlign: 'left',
              boxShadow: `0 0 20px ${mode.color}18`,
            }}
          >
            <div style={{
              width: 56, height: 56, borderRadius: 14,
              background: `${mode.color}22`, border: `1.5px solid ${mode.color}55`,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: 28, flexShrink: 0,
            }}>
              {mode.icon}
            </div>
            <div style={{ flex: 1 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                <span style={{ color: '#fff', fontWeight: 800, fontSize: 15 }}>{mode.title}</span>
                <span style={{
                  background: `${mode.color}33`, color: mode.color,
                  fontSize: 9, fontWeight: 900, letterSpacing: 1.5,
                  padding: '2px 8px', borderRadius: 20,
                }}>{mode.subtitle}</span>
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
