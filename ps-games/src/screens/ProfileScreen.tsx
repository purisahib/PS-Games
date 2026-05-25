import { useNavigate } from 'react-router-dom'
import BottomNav from '../components/BottomNav'
import TopBar from '../components/TopBar'
import { usePlayerStore } from '../store/playerStore'

export default function ProfileScreen() {
  const navigate = useNavigate()
  const { name, level, xp, xpMax, matches, wins, coins, gems } = usePlayerStore()
  const winRate = matches > 0 ? Math.round((wins / matches) * 100) : 0

  return (
    <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', background: '#0a0a1a', overflow: 'hidden' }}>
      <TopBar title="PROFILE" showNotif />

      <div style={{ flex: 1, overflowY: 'auto', paddingBottom: 68 }}>
        {/* Avatar card */}
        <div style={{
          margin: 14,
          background: 'linear-gradient(135deg, #1a0a3e, #0d1a3a)',
          border: '1px solid #a855f733', borderRadius: 16, padding: '20px 16px',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 14 }}>
            <div style={{
              width: 64, height: 64, borderRadius: '50%',
              background: 'linear-gradient(135deg, #a855f7, #ec4899)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: 28, fontWeight: 900,
              border: '3px solid #ffffff22',
            }}>{(name || 'P').charAt(0).toUpperCase()}</div>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 16, fontWeight: 800 }}>{name || 'Player_01'}</div>
              <div style={{ fontSize: 11, color: '#6b7280' }}>Level {level} &nbsp;•&nbsp; {xp.toLocaleString()}/{xpMax.toLocaleString()} XP</div>
              <div style={{ marginTop: 6, height: 4, background: '#ffffff10', borderRadius: 2 }}>
                <div style={{ height: '100%', width: `${(xp / xpMax) * 100}%`, background: 'linear-gradient(90deg, #a855f7, #ec4899)', borderRadius: 2 }} />
              </div>
            </div>
            <button onClick={() => navigate('/settings')} style={{
              background: 'none', border: 'none', fontSize: 18, cursor: 'pointer',
            }}>⚙️</button>
          </div>

          {/* Stats */}
          <div style={{ display: 'flex', gap: 10 }}>
            {[
              { label: 'Matches', value: matches },
              { label: 'Wins', value: wins },
              { label: 'Win Rate', value: `${winRate}%` },
            ].map((s) => (
              <div key={s.label} style={{
                flex: 1, background: '#0d0d20',
                border: '1px solid #1a1a30', borderRadius: 10,
                padding: '10px 4px', textAlign: 'center',
              }}>
                <div style={{ fontSize: 16, fontWeight: 800 }}>{s.value}</div>
                <div style={{ fontSize: 10, color: '#6b7280', marginTop: 2 }}>{s.label}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Wallet */}
        <div style={{ display: 'flex', gap: 10, margin: '0 14px 14px' }}>
          <WalletCard icon="🪙" label="Coins" value={coins.toLocaleString()} color="#fbbf24" />
          <WalletCard icon="💎" label="Gems" value={gems.toLocaleString()} color="#06b6d4" />
        </div>

        {/* Menu items */}
        <div style={{ margin: '0 14px', display: 'flex', flexDirection: 'column', gap: 8 }}>
          {[
            { icon: '📜', label: 'Match History' },
            { icon: '🏆', label: 'Achievements' },
            { icon: '🖼️', label: 'Avatars & Frames' },
            { icon: '📊', label: 'Stats' },
          ].map((item) => (
            <button key={item.label} style={{
              width: '100%', display: 'flex', alignItems: 'center', gap: 12,
              background: '#0d0d20', border: '1px solid #1a1a30',
              borderRadius: 12, padding: '14px 16px',
              color: '#fff', cursor: 'pointer',
            }}>
              <span style={{ fontSize: 20 }}>{item.icon}</span>
              <span style={{ flex: 1, textAlign: 'left', fontSize: 13, fontWeight: 600 }}>{item.label}</span>
              <span style={{ color: '#4b5563', fontSize: 16 }}>›</span>
            </button>
          ))}

          <button onClick={() => navigate('/login')} style={{
            width: '100%', display: 'flex', alignItems: 'center', gap: 12,
            background: '#0d0d20', border: '1px solid #2a1a1a',
            borderRadius: 12, padding: '14px 16px',
            color: '#ef4444', cursor: 'pointer', marginTop: 8,
          }}>
            <span style={{ fontSize: 20 }}>🚪</span>
            <span style={{ flex: 1, textAlign: 'left', fontSize: 13, fontWeight: 700 }}>Logout</span>
          </button>
        </div>
      </div>

      <BottomNav />
    </div>
  )
}

function WalletCard({ icon, label, value, color }: { icon: string; label: string; value: string; color: string }) {
  return (
    <div style={{
      flex: 1, background: '#0d0d20', border: '1px solid #1a1a30',
      borderRadius: 12, padding: '12px 14px',
      display: 'flex', alignItems: 'center', gap: 10,
    }}>
      <span style={{ fontSize: 24 }}>{icon}</span>
      <div>
        <div style={{ fontSize: 14, fontWeight: 800, color }}>{value}</div>
        <div style={{ fontSize: 10, color: '#6b7280' }}>{label}</div>
      </div>
    </div>
  )
}
