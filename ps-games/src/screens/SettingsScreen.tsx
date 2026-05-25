import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import TopBar from '../components/TopBar'

export default function SettingsScreen() {
  const navigate = useNavigate()
  const [music, setMusic] = useState(true)
  const [sfx, setSfx] = useState(true)
  const [vibration, setVibration] = useState(false)
  const [language] = useState('English')
  const [theme] = useState('Neon Purple')

  return (
    <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', background: '#0a0a1a', overflow: 'hidden' }}>
      <TopBar showBack title="SETTINGS" showCoins={false} showNotif={false} />

      <div style={{ flex: 1, overflowY: 'auto', padding: '14px' }}>
        {/* Toggles */}
        <div style={{ background: '#0d0d20', border: '1px solid #1a1a30', borderRadius: 14, overflow: 'hidden', marginBottom: 14 }}>
          <ToggleRow icon="🎵" label="Music" value={music} onChange={setMusic} />
          <ToggleRow icon="🔊" label="Sound Effects" value={sfx} onChange={setSfx} border />
          <ToggleRow icon="📳" label="Vibration" value={vibration} onChange={setVibration} border />
        </div>

        {/* Select rows */}
        <div style={{ background: '#0d0d20', border: '1px solid #1a1a30', borderRadius: 14, overflow: 'hidden', marginBottom: 14 }}>
          <SelectRow icon="🌐" label="Language" value={language} />
          <SelectRow icon="🎨" label="Theme" value={theme} border />
        </div>

        {/* Links */}
        <div style={{ background: '#0d0d20', border: '1px solid #1a1a30', borderRadius: 14, overflow: 'hidden', marginBottom: 24 }}>
          {[
            { icon: '🔒', label: 'Privacy Policy' },
            { icon: '📄', label: 'Terms of Service' },
            { icon: '❓', label: 'Help & Support' },
          ].map((item, i) => (
            <button key={item.label} style={{
              width: '100%', display: 'flex', alignItems: 'center', gap: 14,
              background: 'none', border: 'none',
              borderTop: i > 0 ? '1px solid #1a1a30' : 'none',
              padding: '14px 16px', color: '#fff', cursor: 'pointer',
            }}>
              <span style={{ fontSize: 18 }}>{item.icon}</span>
              <span style={{ flex: 1, textAlign: 'left', fontSize: 13 }}>{item.label}</span>
              <span style={{ color: '#4b5563' }}>›</span>
            </button>
          ))}
        </div>

        <button
          onClick={() => navigate('/login')}
          style={{
            width: '100%',
            background: '#1a0a0a', border: '1px solid #ef444433',
            borderRadius: 12, padding: '14px',
            color: '#ef4444', fontWeight: 700, fontSize: 13, cursor: 'pointer',
            display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
          }}
        >🚪 Logout</button>
      </div>
    </div>
  )
}

function ToggleRow({ icon, label, value, onChange, border }: {
  icon: string; label: string; value: boolean; onChange: (v: boolean) => void; border?: boolean
}) {
  return (
    <div style={{
      display: 'flex', alignItems: 'center', padding: '14px 16px', gap: 14,
      borderTop: border ? '1px solid #1a1a30' : 'none',
    }}>
      <span style={{ fontSize: 18 }}>{icon}</span>
      <span style={{ flex: 1, fontSize: 13 }}>{label}</span>
      <button
        onClick={() => onChange(!value)}
        style={{
          width: 44, height: 24, borderRadius: 12,
          background: value ? 'linear-gradient(90deg, #a855f7, #ec4899)' : '#2a2a4a',
          border: 'none', cursor: 'pointer', position: 'relative', transition: 'all 0.2s',
        }}
      >
        <div style={{
          position: 'absolute', top: 3, left: value ? 22 : 3,
          width: 18, height: 18, borderRadius: '50%',
          background: '#fff', transition: 'left 0.2s',
        }} />
      </button>
    </div>
  )
}

function SelectRow({ icon, label, value, border }: { icon: string; label: string; value: string; border?: boolean }) {
  return (
    <div style={{
      display: 'flex', alignItems: 'center', padding: '14px 16px', gap: 14,
      borderTop: border ? '1px solid #1a1a30' : 'none',
    }}>
      <span style={{ fontSize: 18 }}>{icon}</span>
      <span style={{ flex: 1, fontSize: 13 }}>{label}</span>
      <span style={{ fontSize: 12, color: '#6b7280', marginRight: 6 }}>{value}</span>
      <span style={{ color: '#4b5563' }}>›</span>
    </div>
  )
}
