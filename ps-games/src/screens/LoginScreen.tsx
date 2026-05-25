import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useUserStore, AVATARS } from '../store/userStore'
import { syncUser } from '../firebase/userService'
import { sfx } from '../utils/sounds'

export default function LoginScreen() {
  const navigate = useNavigate()
  const { deviceId, name, avatar, coins, gems, setName, setAvatar } = useUserStore()
  const [editName, setEditName] = useState(name)
  const [step] = useState<'pick' | 'done'>('pick')

  function handleStart() {
    const n = editName.trim() || 'Player'
    setName(n)
    syncUser({ deviceId, name: n, avatar, coins, gems })
    sfx.startMusic()
    navigate('/dashboard', { replace: true })
  }

  if (step === 'done') {
    handleStart()
    return null
  }

  return (
    <div style={{
      width:'100%', height:'100%', display:'flex', flexDirection:'column',
      alignItems:'center', justifyContent:'center', padding:24, gap:24,
      background:'linear-gradient(160deg,#0f0a2e,#1e1b4b,#312e81)',
      overflow:'auto',
    }}>
      <style>{`@keyframes bounce-in{from{transform:scale(0.5);opacity:0}to{transform:scale(1);opacity:1}}`}</style>

      <div style={{ textAlign:'center', animation:'bounce-in 0.5s cubic-bezier(0.34,1.56,0.64,1)' }}>
        <div style={{ fontSize:60 }}>👋</div>
        <div style={{ color:'#fff', fontWeight:900, fontSize:26, marginTop:8 }}>Welcome!</div>
        <div style={{ color:'#a78bfa', fontSize:14, marginTop:4 }}>Choose your look & name to start</div>
      </div>

      {/* Avatar grid */}
      <div style={{ background:'#ffffff0a', borderRadius:20, padding:16, width:'100%', maxWidth:320 }}>
        <div style={{ color:'#c4b5fd', fontSize:11, fontWeight:700, marginBottom:12, textAlign:'center' }}>CHOOSE YOUR AVATAR</div>
        <div style={{ display:'grid', gridTemplateColumns:'repeat(4,1fr)', gap:10 }}>
          {AVATARS.map((a, i) => (
            <button key={i} onClick={() => setAvatar(i)} style={{
              fontSize:36, background: i === avatar ? '#7c3aed' : '#ffffff10',
              border: i === avatar ? '2px solid #a78bfa' : '2px solid transparent',
              borderRadius:14, padding:'8px 0', cursor:'pointer', transition:'all 0.18s',
              transform: i === avatar ? 'scale(1.1)' : 'scale(1)',
            }}>{a}</button>
          ))}
        </div>
      </div>

      {/* Name input */}
      <div style={{ width:'100%', maxWidth:320 }}>
        <div style={{ color:'#c4b5fd', fontSize:11, fontWeight:700, marginBottom:8 }}>YOUR NAME</div>
        <input
          value={editName}
          onChange={e => setEditName(e.target.value)}
          placeholder="Enter your name..."
          maxLength={16}
          style={{
            width:'100%', boxSizing:'border-box',
            background:'#ffffff12', border:'2px solid #4f46e5', borderRadius:14,
            color:'#fff', padding:'14px 16px', fontSize:16, outline:'none',
          }}
        />
      </div>

      {/* Start button */}
      <button onClick={handleStart} style={{
        width:'100%', maxWidth:320, padding:'18px 0', borderRadius:20, border:'none',
        background:'linear-gradient(135deg,#7c3aed,#db2777)',
        color:'#fff', fontWeight:900, fontSize:20, cursor:'pointer',
        boxShadow:'0 8px 30px #7c3aed55',
      }}>
        {AVATARS[avatar]} Let's Play!
      </button>

      <div style={{ color:'#4b5563', fontSize:10, textAlign:'center' }}>
        No account needed · Offline play supported
      </div>
    </div>
  )
}
