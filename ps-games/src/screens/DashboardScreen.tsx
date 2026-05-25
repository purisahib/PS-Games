import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useUserStore, AVATARS } from '../store/userStore'
import ProfilePanel from '../components/ProfilePanel'
import SettingsPanel from '../components/SettingsPanel'
import AdBanner from '../components/AdBanner'
import { ENTRY_COST, ENTRY_GEMS } from '../utils/economy'
import { sfx } from '../utils/sounds'

const GAMES = [
  { id:'sudoku-mini',    label:'Mini Sudoku',    emoji:'🔢', color:'linear-gradient(135deg,#f59e0b,#ef4444)', route:'/play/sudoku/mini' },
  { id:'sudoku-full',    label:'Full Sudoku',    emoji:'🧩', color:'linear-gradient(135deg,#ec4899,#8b5cf6)', route:'/play/sudoku/full' },
  { id:'mahjong',        label:'Mahjong',        emoji:'🀄', color:'linear-gradient(135deg,#06b6d4,#3b82f6)', route:'/play/mahjong' },
  { id:'bubbleshooter',  label:'Bubble Shooter', emoji:'🫧', color:'linear-gradient(135deg,#22c55e,#10b981)', route:'/play/bubbleshooter' },
  { id:'arrowpuzzle',    label:'Arrows Go!',     emoji:'➡️', color:'linear-gradient(135deg,#fbbf24,#f97316)', route:'/play/arrowpuzzle' },
  { id:'screwnuts',      label:'Screw Nuts',     emoji:'🔩', color:'linear-gradient(135deg,#a855f7,#6366f1)', route:'/play/screwnuts' },
]

export default function DashboardScreen() {
  const navigate = useNavigate()
  const { name, avatar, coins, gems } = useUserStore()
  const [showProfile,  setShowProfile]  = useState(false)
  const [showSettings, setShowSettings] = useState(false)
  const [toastGame,    setToastGame]    = useState('')

  const canPlay = coins >= ENTRY_COST && gems >= ENTRY_GEMS

  function handleGameClick(route: string, label: string) {
    if (!canPlay) { sfx.error(); setToastGame(label); setTimeout(() => setToastGame(''), 2500); return }
    sfx.click(); navigate(route)
  }

  return (
    <div style={{ width:'100%', height:'100%', display:'flex', flexDirection:'column', background:'linear-gradient(160deg,#0f0a2e,#1a1040)', overflow:'hidden' }}>

      {/* ── Header ── */}
      <div style={{
        display:'flex', alignItems:'center', justifyContent:'space-between',
        padding:'14px 16px', background:'#ffffff08', borderBottom:'1px solid #ffffff10', flexShrink:0,
      }}>
        <button onClick={() => setShowProfile(true)} style={{ display:'flex', alignItems:'center', gap:10, background:'none', border:'none', cursor:'pointer', padding:0 }}>
          <div style={{ width:42, height:42, borderRadius:21, background:'linear-gradient(135deg,#7c3aed,#db2777)', display:'flex', alignItems:'center', justifyContent:'center', fontSize:22, flexShrink:0, border:'2px solid #a78bfa' }}>
            {AVATARS[avatar]}
          </div>
          <div style={{ textAlign:'left' }}>
            <div style={{ color:'#fff', fontWeight:800, fontSize:14, lineHeight:1.2 }}>{name}</div>
            <div style={{ color:'#7c3aed', fontSize:10, fontWeight:600 }}>Tap to edit profile</div>
          </div>
        </button>

        <div style={{ display:'flex', alignItems:'center', gap:8 }}>
          <div style={{ display:'flex', alignItems:'center', gap:4, background:'#fbbf2422', borderRadius:20, padding:'5px 10px', border:'1px solid #fbbf2444' }}>
            <span style={{ fontSize:14 }}>🪙</span>
            <span style={{ color:'#fbbf24', fontWeight:800, fontSize:13 }}>{coins.toLocaleString()}</span>
          </div>
          <div style={{ display:'flex', alignItems:'center', gap:4, background:'#34d39922', borderRadius:20, padding:'5px 10px', border:'1px solid #34d39944' }}>
            <span style={{ fontSize:14 }}>💎</span>
            <span style={{ color:'#34d399', fontWeight:800, fontSize:13 }}>{gems}</span>
          </div>
          <button onClick={() => setShowSettings(true)} style={{ background:'#ffffff15', border:'none', borderRadius:10, width:36, height:36, fontSize:18, cursor:'pointer' }}>⚙️</button>
        </div>
      </div>

      {/* ── Ad Banner ── */}
      <AdBanner />

      {/* ── Scrollable content ── */}
      <div style={{ flex:1, overflowY:'auto', padding:'14px 14px' }}>

        {/* Not-enough-coins toast */}
        {toastGame && (
          <div style={{
            background:'#ef444422', border:'1px solid #ef4444', borderRadius:12,
            padding:'10px 14px', marginBottom:12, display:'flex', alignItems:'center', gap:8,
          }}>
            <span style={{ fontSize:18 }}>🪙</span>
            <div>
              <div style={{ color:'#ef4444', fontWeight:700, fontSize:13 }}>Not enough coins!</div>
              <div style={{ color:'#9ca3af', fontSize:11 }}>Need {ENTRY_COST}🪙 to play {toastGame}. Watch an ad above to earn coins.</div>
            </div>
          </div>
        )}

        {/* Leaderboard button */}
        <button onClick={() => navigate('/leaderboard')} style={{
          width:'100%', background:'linear-gradient(135deg,#7c3aed22,#db277722)', border:'1px solid #7c3aed44',
          borderRadius:16, padding:'12px 16px', marginBottom:16,
          display:'flex', alignItems:'center', justifyContent:'space-between', cursor:'pointer',
        }}>
          <div style={{ display:'flex', alignItems:'center', gap:10 }}>
            <span style={{ fontSize:28 }}>🏆</span>
            <div style={{ textAlign:'left' }}>
              <div style={{ color:'#fff', fontWeight:800, fontSize:15 }}>Leaderboard</div>
              <div style={{ color:'#a78bfa', fontSize:11 }}>See top players worldwide</div>
            </div>
          </div>
          <span style={{ color:'#a78bfa', fontSize:20 }}>›</span>
        </button>

        {/* Games grid */}
        <div style={{ color:'#c4b5fd', fontSize:12, fontWeight:700, marginBottom:10, letterSpacing:1 }}>🎮 GAMES</div>
        <div style={{ color:'#6b7280', fontSize:10, marginBottom:12 }}>Entry: {ENTRY_COST}🪙+{ENTRY_GEMS}💎 · Win: ×2 coins+gems · Watch Ad: ×5</div>

        <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:12 }}>
          {GAMES.map((g, i) => {
            const locked = !canPlay
            return (
              <button key={g.id} onClick={() => handleGameClick(g.route, g.label)} style={{
                background: locked ? '#ffffff08' : g.color,
                borderRadius:20, border: locked ? '1px solid #ffffff12' : 'none',
                padding:'0 0 14px', cursor:'pointer', textAlign:'center',
                boxShadow: locked ? 'none' : '0 6px 20px #0006', overflow:'hidden',
                display:'flex', flexDirection:'column', alignItems:'center',
                transition:'transform 0.15s', opacity: locked ? 0.6 : 1,
                animation: `fadeInUp 0.4s ease ${0.05 + i * 0.07}s both`,
              }}
                onMouseDown={e => !locked && (e.currentTarget.style.transform='scale(0.96)')}
                onMouseUp={e => (e.currentTarget.style.transform='scale(1)')}
                onMouseLeave={e => (e.currentTarget.style.transform='scale(1)')}
              >
                <div style={{ padding:'16px 0 8px', fontSize:44 }}>{g.emoji}</div>
                <div style={{ color: locked ? '#6b7280' : '#fff', fontWeight:900, fontSize:13, paddingInline:8 }}>{g.label}</div>
                <div style={{ marginTop:8, background:'#ffffff22', borderRadius:20, padding:'3px 14px', fontSize:11, fontWeight:700, color: locked ? '#9ca3af' : '#fff' }}>
                  {locked ? `🔒 ${ENTRY_COST}🪙+${ENTRY_GEMS}💎` : `▶ ${ENTRY_COST}🪙+${ENTRY_GEMS}💎`}
                </div>
              </button>
            )
          })}
        </div>

        <div style={{ height:16 }} />
      </div>

      {showProfile  && <ProfilePanel  onClose={() => setShowProfile(false)}  />}
      {showSettings && <SettingsPanel onClose={() => setShowSettings(false)} />}
    </div>
  )
}
