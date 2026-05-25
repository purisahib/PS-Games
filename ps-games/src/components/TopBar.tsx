import { useNavigate } from 'react-router-dom'
import { usePlayerStore } from '../store/playerStore'

interface TopBarProps {
  title?: string
  showBack?: boolean
  showCoins?: boolean
  showNotif?: boolean
}

export default function TopBar({ title, showBack, showCoins = true, showNotif = true }: TopBarProps) {
  const navigate = useNavigate()
  const { coins, gems } = usePlayerStore()

  return (
    <div style={{
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      padding: '12px 14px',
      background: '#0d0d20',
      borderBottom: '1px solid #1a1a30',
      flexShrink: 0,
      minHeight: 52,
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        {showBack && (
          <button onClick={() => navigate(-1)} style={{
            background: 'none', border: 'none', color: '#a855f7',
            fontSize: 18, cursor: 'pointer', padding: '0 4px',
          }}>‹</button>
        )}
        {title && (
          <span style={{
            fontWeight: 800, fontSize: 15, letterSpacing: 1,
            background: 'linear-gradient(90deg, #06b6d4, #a855f7)',
            WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent',
          }}>{title}</span>
        )}
      </div>

      <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
        {showCoins && (
          <>
            <Pill icon="🪙" value={coins.toLocaleString()} color="#fbbf24" onClick={() => navigate('/store')} />
            <Pill icon="💎" value={gems.toLocaleString()} color="#06b6d4" onClick={() => navigate('/store')} />
          </>
        )}
        {showNotif && (
          <button onClick={() => navigate('/notifications')} style={{
            background: '#ffffff10', border: 'none', borderRadius: '50%',
            width: 32, height: 32, cursor: 'pointer', fontSize: 14,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>🔔</button>
        )}
      </div>
    </div>
  )
}

function Pill({ icon, value, color, onClick }: { icon: string; value: string; color: string; onClick: () => void }) {
  return (
    <button onClick={onClick} style={{
      display: 'flex', alignItems: 'center', gap: 4,
      background: '#ffffff10', border: 'none', borderRadius: 20,
      padding: '4px 10px', cursor: 'pointer',
    }}>
      <span style={{ fontSize: 13 }}>{icon}</span>
      <span style={{ fontSize: 11, fontWeight: 700, color }}>
        {value}
      </span>
      <span style={{ fontSize: 10, color: '#ffffff44' }}>+</span>
    </button>
  )
}
