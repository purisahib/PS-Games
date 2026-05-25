import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { getTopScores, type LeaderboardEntry } from '../firebase/leaderboardService'
import { useUserStore, AVATARS } from '../store/userStore'

const GAMES = [
  { id:'sudoku-mini',   label:'Mini Sudoku',    emoji:'🔢' },
  { id:'sudoku-full',   label:'Full Sudoku',    emoji:'🧩' },
  { id:'bubbleshooter', label:'Bubble Shooter', emoji:'🫧' },
  { id:'arrowpuzzle',   label:'Arrows Go!',     emoji:'➡️' },
  { id:'screwnuts',     label:'Screw Nuts',     emoji:'🔩' },
]

const MEDALS = ['🥇','🥈','🥉']

export default function LeaderboardScreen() {
  const navigate = useNavigate()
  const { deviceId } = useUserStore()
  const [tab, setTab]       = useState(0)
  const [scores, setScores] = useState<LeaderboardEntry[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    setLoading(true)
    getTopScores(GAMES[tab].id, 20).then(s => { setScores(s); setLoading(false) })
  }, [tab])

  const myRank = scores.findIndex(s => s.deviceId === deviceId) + 1

  return (
    <div style={{ width:'100%', height:'100%', display:'flex', flexDirection:'column', background:'linear-gradient(160deg,#0f0a2e,#1a1040)', overflow:'hidden' }}>

      {/* Header */}
      <div style={{ display:'flex', alignItems:'center', gap:10, padding:'14px 16px', borderBottom:'1px solid #ffffff10', flexShrink:0 }}>
        <button onClick={() => navigate('/dashboard')} style={{ background:'none', border:'none', color:'#a78bfa', fontSize:22, cursor:'pointer' }}>‹</button>
        <span style={{ fontSize:24 }}>🏆</span>
        <span style={{ color:'#fff', fontWeight:900, fontSize:20 }}>Leaderboard</span>
      </div>

      {/* Game tabs */}
      <div style={{ display:'flex', gap:6, padding:'10px 14px', overflowX:'auto', flexShrink:0, borderBottom:'1px solid #ffffff10' }}>
        {GAMES.map((g, i) => (
          <button key={g.id} onClick={() => setTab(i)} style={{
            background: i === tab ? 'linear-gradient(135deg,#7c3aed,#db2777)' : '#ffffff10',
            border:'none', borderRadius:20, padding:'7px 14px', cursor:'pointer',
            color: i === tab ? '#fff' : '#9ca3af', fontSize:12, fontWeight:700, whiteSpace:'nowrap',
          }}>{g.emoji} {g.label}</button>
        ))}
      </div>

      {/* My rank banner */}
      {myRank > 0 && (
        <div style={{ margin:'10px 14px 0', background:'#7c3aed22', border:'1px solid #7c3aed44', borderRadius:12, padding:'8px 14px', display:'flex', alignItems:'center', gap:8, flexShrink:0 }}>
          <span style={{ color:'#a78bfa', fontSize:12, fontWeight:700 }}>Your rank:</span>
          <span style={{ color:'#fff', fontWeight:900, fontSize:16 }}>#{myRank}</span>
        </div>
      )}

      {/* Scores list */}
      <div style={{ flex:1, overflowY:'auto', padding:'10px 14px' }}>
        {loading ? (
          <div style={{ textAlign:'center', color:'#6b7280', marginTop:40 }}>Loading scores...</div>
        ) : scores.length === 0 ? (
          <div style={{ textAlign:'center', color:'#6b7280', marginTop:60 }}>
            <div style={{ fontSize:48, marginBottom:10 }}>🎮</div>
            <div>No scores yet — be the first to play!</div>
          </div>
        ) : (
          scores.map((s, i) => (
            <div key={s.deviceId} style={{
              display:'flex', alignItems:'center', gap:12, padding:'12px 14px', marginBottom:6,
              background: s.deviceId === deviceId ? '#7c3aed22' : '#ffffff08',
              border: s.deviceId === deviceId ? '1px solid #7c3aed55' : '1px solid #ffffff0a',
              borderRadius:14,
            }}>
              <div style={{ width:32, textAlign:'center', fontWeight:900, fontSize: i < 3 ? 22 : 15, color: i < 3 ? '#fff' : '#6b7280' }}>
                {i < 3 ? MEDALS[i] : `#${i+1}`}
              </div>
              <div style={{ width:36, height:36, borderRadius:18, background:'linear-gradient(135deg,#7c3aed,#db2777)', display:'flex', alignItems:'center', justifyContent:'center', fontSize:18 }}>
                {AVATARS[s.avatar ?? 0]}
              </div>
              <div style={{ flex:1 }}>
                <div style={{ color:'#fff', fontWeight:700, fontSize:14 }}>{s.name}</div>
              </div>
              <div style={{ color:'#fbbf24', fontWeight:900, fontSize:16 }}>{s.score.toLocaleString()}</div>
            </div>
          ))
        )}
      </div>
    </div>
  )
}
