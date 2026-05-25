import { useNavigate, useParams } from 'react-router-dom'
import TopBar from '../components/TopBar'

const modes = [
  {
    key: 'ai',
    icon: '🤖',
    title: 'OFFLINE AI',
    sub: 'Play with Computer',
    color: '#06b6d4',
    glow: '#06b6d444',
  },
  {
    key: 'pass',
    icon: '👥',
    title: 'PASS & PLAY',
    sub: 'Play with Friends',
    color: '#a855f7',
    glow: '#a855f744',
  },
  {
    key: 'online',
    icon: '🌐',
    title: 'ONLINE MATCH',
    sub: 'Play Online',
    color: '#22c55e',
    glow: '#22c55e44',
    disabled: true,
  },
  {
    key: 'tournament',
    icon: '🏆',
    title: 'TOURNAMENT',
    sub: 'Compete & Win',
    color: '#f59e0b',
    glow: '#f59e0b44',
    disabled: true,
  },
]

export default function SelectModeScreen() {
  const navigate = useNavigate()
  const { id = 'ludo' } = useParams()

  const handleMode = (key: string, disabled?: boolean) => {
    if (disabled) return
    const gameRoute = `/play/${id}`
    if (key === 'ai') navigate(`/game/${id}/difficulty`)
    else navigate(gameRoute, { state: { mode: key } })
  }

  return (
    <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', background: '#0a0a1a', overflow: 'hidden' }}>
      <TopBar showBack title="SELECT MODE" />

      <div style={{ flex: 1, overflowY: 'auto', padding: '20px 14px' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {modes.map((m) => (
            <button
              key={m.key}
              onClick={() => handleMode(m.key, m.disabled)}
              style={{
                width: '100%',
                background: m.disabled ? '#12121e' : `linear-gradient(135deg, ${m.glow}, #1a1a30)`,
                border: `1px solid ${m.disabled ? '#2a2a4a' : m.color + '66'}`,
                borderRadius: 14,
                padding: '18px 20px',
                display: 'flex',
                alignItems: 'center',
                gap: 16,
                cursor: m.disabled ? 'not-allowed' : 'pointer',
                opacity: m.disabled ? 0.5 : 1,
                position: 'relative',
              }}
            >
              <div style={{
                width: 52, height: 52, borderRadius: '50%',
                background: m.disabled ? '#1a1a30' : `${m.color}22`,
                border: `2px solid ${m.disabled ? '#2a2a4a' : m.color + '66'}`,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: 24, flexShrink: 0,
              }}>{m.icon}</div>
              <div style={{ textAlign: 'left' }}>
                <div style={{ fontWeight: 800, fontSize: 15, color: m.disabled ? '#4b5563' : '#fff' }}>{m.title}</div>
                <div style={{ fontSize: 12, color: '#6b7280', marginTop: 2 }}>{m.sub}</div>
              </div>
              {!m.disabled && (
                <span style={{ marginLeft: 'auto', color: m.color, fontSize: 20 }}>›</span>
              )}
              {m.disabled && (
                <span style={{
                  position: 'absolute', top: 10, right: 12,
                  fontSize: 9, background: '#ffffff15', color: '#6b7280',
                  padding: '2px 6px', borderRadius: 4, fontWeight: 700,
                }}>SOON</span>
              )}
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
