import { useNavigate, useLocation } from 'react-router-dom'
import { sfx } from '../utils/sounds'

const leftTabs = [
  { path: '/dashboard', label: 'HOME', icon: HomeIcon },
  { path: '/games', label: 'GAMES', icon: GamesIcon },
]
const rightTabs = [
  { path: '/rewards', label: 'REWARDS', icon: RewardsIcon },
  { path: '/profile', label: 'PROFILE', icon: ProfileIcon },
]

export default function BottomNav() {
  const navigate = useNavigate()
  const { pathname } = useLocation()

  return (
    <nav style={{
      position: 'absolute', bottom: 0, left: 0, right: 0,
      height: 64,
      background: '#0a0a1e',
      borderTop: '1px solid #1e1e3a',
      display: 'flex', alignItems: 'center',
      zIndex: 100,
    }}>
      {leftTabs.map((tab) => {
        const active = pathname === tab.path
        return (
          <NavBtn key={tab.path} label={tab.label} active={active}
            onClick={() => { sfx.navClick(); navigate(tab.path) }} Icon={tab.icon} />
        )
      })}

      {/* Center PS button */}
      <button
        onClick={() => { sfx.navClick(); navigate('/dashboard') }}
        style={{
          flex: 1,
          display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
          background: 'none', border: 'none', cursor: 'pointer', padding: 0,
        }}
      >
        <div style={{
          width: 52, height: 52, borderRadius: '50%',
          background: 'linear-gradient(135deg, #a855f7, #ec4899)',
          border: '2px solid #ffffff22',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          boxShadow: '0 0 20px #a855f766',
        }}>
          <span style={{
            fontSize: 17, fontWeight: 900, fontStyle: 'italic',
            background: 'linear-gradient(135deg, #06b6d4, #fff)',
            WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent',
          }}>PS</span>
        </div>
      </button>

      {rightTabs.map((tab) => {
        const active = pathname === tab.path
        return (
          <NavBtn key={tab.path} label={tab.label} active={active}
            onClick={() => { sfx.navClick(); navigate(tab.path) }} Icon={tab.icon} />
        )
      })}
    </nav>
  )
}

function NavBtn({ label, active, onClick, Icon }: {
  label: string; active: boolean; onClick: () => void
  Icon: React.FC<{ color: string }>
}) {
  const color = active ? '#06b6d4' : '#4b5563'
  return (
    <button onClick={onClick} style={{
      flex: 1, display: 'flex', flexDirection: 'column',
      alignItems: 'center', gap: 3,
      background: 'none', border: 'none',
      cursor: 'pointer', padding: '4px 0',
      position: 'relative',
    }}>
      {active && (
        <div style={{
          position: 'absolute', top: -1, left: '50%', transform: 'translateX(-50%)',
          width: 32, height: 2,
          background: 'linear-gradient(90deg, #06b6d4, #3b82f6)',
          borderRadius: 2,
        }} />
      )}
      <Icon color={color} />
      <span style={{ fontSize: 9, fontWeight: active ? 700 : 500, color }}>{label}</span>
    </button>
  )
}

function HomeIcon({ color }: { color: string }) {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" fill="none">
      <path d="M3,10 L12,3 L21,10 L21,21 L15,21 L15,15 L9,15 L9,21 L3,21 Z"
        stroke={color} strokeWidth="1.8" strokeLinejoin="round"
        fill={color === '#06b6d4' ? '#06b6d422' : 'none'} />
    </svg>
  )
}
function GamesIcon({ color }: { color: string }) {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" fill="none">
      <path d="M6,8 Q3,8 2,13 L1,19 Q0.5,22 3,22 Q5,22 7,18 L9,15 L15,15 L17,18 Q19,22 21,22 Q23.5,22 23,19 L22,13 Q21,8 18,8 Z"
        stroke={color} strokeWidth="1.8" />
      <line x1="9" y1="11" x2="9" y2="14" stroke={color} strokeWidth="1.8" strokeLinecap="round" />
      <line x1="7.5" y1="12.5" x2="10.5" y2="12.5" stroke={color} strokeWidth="1.8" strokeLinecap="round" />
      <circle cx="15.5" cy="11.5" r="1" fill={color} />
      <circle cx="17.5" cy="13.5" r="1" fill={color} />
    </svg>
  )
}
function RewardsIcon({ color }: { color: string }) {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" fill="none">
      <rect x="3" y="8" width="18" height="4" rx="2" stroke={color} strokeWidth="1.8" />
      <rect x="5" y="12" width="14" height="9" rx="1" stroke={color} strokeWidth="1.8" />
      <path d="M12,8 L12,21" stroke={color} strokeWidth="1.5" />
      <path d="M12,8 C12,8 8,8 8,5 C8,3 10,2 12,4 C14,2 16,3 16,5 C16,8 12,8 12,8 Z"
        stroke={color} strokeWidth="1.5" fill="none" />
    </svg>
  )
}
function ProfileIcon({ color }: { color: string }) {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" fill="none">
      <circle cx="12" cy="8" r="4" stroke={color} strokeWidth="1.8" />
      <path d="M4,20 C4,16 7.6,13 12,13 C16.4,13 20,16 20,20"
        stroke={color} strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  )
}
