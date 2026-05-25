import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useUserStore } from '../store/userStore'
import SettingsPanel from './SettingsPanel'

interface Props {
  title: string
  emoji?: string
  right?: React.ReactNode   // extra right content (score, timer, etc.)
}

export default function GameHeader({ title, emoji, right }: Props) {
  const navigate = useNavigate()
  const { coins, gems } = useUserStore()
  const [showSettings, setShowSettings] = useState(false)

  return (
    <>
      <div style={{
        display:'flex', alignItems:'center', gap:8, padding:'10px 14px',
        background:'#0a0818', borderBottom:'1px solid #ffffff10', flexShrink:0,
      }}>
        {/* Left: back */}
        <button onClick={() => navigate('/dashboard')} style={{
          background:'none', border:'none', color:'#a78bfa', fontSize:22,
          cursor:'pointer', padding:0, lineHeight:1, flexShrink:0,
        }}>‹</button>

        {/* Title */}
        <div style={{ flex:1, display:'flex', alignItems:'center', gap:6 }}>
          {emoji && <span style={{ fontSize:18 }}>{emoji}</span>}
          <span style={{ color:'#fff', fontWeight:900, fontSize:16 }}>{title}</span>
        </div>

        {/* Right: extra content (timer/score) + coins + gems + settings */}
        {right && <div style={{ color:'#fbbf24', fontWeight:700, fontSize:14 }}>{right}</div>}

        <div style={{ display:'flex', alignItems:'center', gap:6, marginLeft:4 }}>
          <div style={{ display:'flex', alignItems:'center', gap:3, background:'#fbbf2418', borderRadius:14, padding:'3px 8px' }}>
            <span style={{ fontSize:12 }}>🪙</span>
            <span style={{ color:'#fbbf24', fontWeight:800, fontSize:11 }}>{coins.toLocaleString()}</span>
          </div>
          <div style={{ display:'flex', alignItems:'center', gap:3, background:'#34d39918', borderRadius:14, padding:'3px 8px' }}>
            <span style={{ fontSize:12 }}>💎</span>
            <span style={{ color:'#34d399', fontWeight:800, fontSize:11 }}>{gems}</span>
          </div>
          <button onClick={() => setShowSettings(true)} style={{
            background:'#ffffff12', border:'none', borderRadius:8, width:30, height:30,
            fontSize:15, cursor:'pointer',
          }}>⚙️</button>
        </div>
      </div>

      {showSettings && <SettingsPanel onClose={() => setShowSettings(false)} />}
    </>
  )
}
