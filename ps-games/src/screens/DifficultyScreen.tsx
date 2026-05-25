import { useNavigate, useParams } from 'react-router-dom'
import TopBar from '../components/TopBar'

const difficulties = [
  {
    key: 'easy',
    label: 'EASY',
    sub: 'For Beginners',
    icon: '😊',
    color: '#22c55e',
    border: '#22c55e66',
    bg: '#22c55e11',
  },
  {
    key: 'medium',
    label: 'MEDIUM',
    sub: 'Challenging',
    icon: '😐',
    color: '#f59e0b',
    border: '#f59e0b66',
    bg: '#f59e0b11',
  },
  {
    key: 'hard',
    label: 'HARD',
    sub: 'For Experts',
    icon: '😤',
    color: '#ef4444',
    border: '#ef444466',
    bg: '#ef444411',
  },
]

export default function DifficultyScreen() {
  const navigate = useNavigate()
  useParams()

  return (
    <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', background: '#0a0a1a', overflow: 'hidden' }}>
      <TopBar showBack title="CHOOSE DIFFICULTY" />

      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', padding: '24px 14px', gap: 14 }}>
        {difficulties.map((d) => (
          <button
            key={d.key}
            onClick={() => navigate('/play/ludo', { state: { mode: 'ai', difficulty: d.key } })}
            style={{
              width: '100%',
              background: d.bg,
              border: `2px solid ${d.border}`,
              borderRadius: 14,
              padding: '20px 24px',
              display: 'flex', alignItems: 'center', gap: 16,
              cursor: 'pointer',
            }}
          >
            <div style={{
              width: 52, height: 52, borderRadius: '50%',
              background: `${d.color}22`, border: `2px solid ${d.border}`,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: 26, flexShrink: 0,
            }}>{d.icon}</div>
            <div style={{ textAlign: 'left' }}>
              <div style={{ fontSize: 18, fontWeight: 900, color: d.color }}>{d.label}</div>
              <div style={{ fontSize: 12, color: '#6b7280', marginTop: 2 }}>{d.sub}</div>
            </div>
            <span style={{ marginLeft: 'auto', color: d.color, fontSize: 20 }}>›</span>
          </button>
        ))}

        {/* Start Game button */}
        <button
          onClick={() => navigate('/play/ludo', { state: { mode: 'ai', difficulty: 'medium' } })}
          style={{
            width: '100%', marginTop: 'auto',
            background: 'linear-gradient(135deg, #a855f7, #ec4899)',
            border: 'none', borderRadius: 12,
            padding: '16px', color: '#fff',
            fontSize: 16, fontWeight: 900, cursor: 'pointer',
            letterSpacing: 2,
          }}
        >START GAME</button>
      </div>
    </div>
  )
}
