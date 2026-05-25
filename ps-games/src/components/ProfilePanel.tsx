import { useState } from 'react'
import { useUserStore, AVATARS } from '../store/userStore'

interface Props { onClose: () => void }

export default function ProfilePanel({ onClose }: Props) {
  const { name, avatar, coins, gems, setName, setAvatar } = useUserStore()
  const [editName, setEditName] = useState(name)

  return (
    <div style={{ position:'fixed', inset:0, zIndex:200, background:'#00000088' }} onClick={onClose}>
      <div
        style={{ position:'absolute', left:0, top:0, bottom:0, width:300, background:'linear-gradient(160deg,#1e1b4b,#312e81)', boxShadow:'4px 0 30px #0008', padding:24, overflowY:'auto', display:'flex', flexDirection:'column', gap:20 }}
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between' }}>
          <h2 style={{ color:'#fff', fontWeight:900, fontSize:20, margin:0 }}>My Profile</h2>
          <button onClick={onClose} style={{ background:'none', border:'none', color:'#9ca3af', fontSize:22, cursor:'pointer' }}>✕</button>
        </div>

        {/* Avatar picker */}
        <div>
          <div style={{ color:'#c4b5fd', fontSize:12, fontWeight:700, marginBottom:10 }}>CHOOSE AVATAR</div>
          <div style={{ display:'grid', gridTemplateColumns:'repeat(4,1fr)', gap:8 }}>
            {AVATARS.map((a, i) => (
              <button key={i} onClick={() => setAvatar(i)} style={{
                fontSize:30, background: i === avatar ? '#7c3aed' : '#ffffff12',
                border: i === avatar ? '2px solid #a78bfa' : '2px solid transparent',
                borderRadius:12, padding:'6px 0', cursor:'pointer', transition:'all 0.2s',
              }}>{a}</button>
            ))}
          </div>
        </div>

        {/* Name */}
        <div>
          <div style={{ color:'#c4b5fd', fontSize:12, fontWeight:700, marginBottom:8 }}>YOUR NAME</div>
          <div style={{ display:'flex', gap:8 }}>
            <input
              value={editName}
              onChange={e => setEditName(e.target.value)}
              maxLength={16}
              style={{ flex:1, background:'#ffffff12', border:'1px solid #4f46e5', borderRadius:10, color:'#fff', padding:'10px 12px', fontSize:14, outline:'none' }}
            />
            <button onClick={() => { if (editName.trim()) setName(editName.trim()) }} style={{
              background:'#7c3aed', border:'none', borderRadius:10, color:'#fff', padding:'0 14px', fontWeight:700, fontSize:13, cursor:'pointer',
            }}>Save</button>
          </div>
        </div>

        {/* Stats */}
        <div>
          <div style={{ color:'#c4b5fd', fontSize:12, fontWeight:700, marginBottom:10 }}>STATS</div>
          <div style={{ display:'flex', gap:10 }}>
            <div style={{ flex:1, background:'#ffffff10', borderRadius:12, padding:'14px 10px', textAlign:'center' }}>
              <div style={{ fontSize:22 }}>🪙</div>
              <div style={{ color:'#fbbf24', fontWeight:900, fontSize:18 }}>{coins.toLocaleString()}</div>
              <div style={{ color:'#9ca3af', fontSize:10, marginTop:2 }}>Coins</div>
            </div>
            <div style={{ flex:1, background:'#ffffff10', borderRadius:12, padding:'14px 10px', textAlign:'center' }}>
              <div style={{ fontSize:22 }}>💎</div>
              <div style={{ color:'#34d399', fontWeight:900, fontSize:18 }}>{gems.toLocaleString()}</div>
              <div style={{ color:'#9ca3af', fontSize:10, marginTop:2 }}>Gems</div>
            </div>
          </div>
        </div>

        {/* Current avatar large */}
        <div style={{ textAlign:'center', padding:'10px 0', background:'#ffffff08', borderRadius:16 }}>
          <div style={{ fontSize:64 }}>{AVATARS[avatar]}</div>
          <div style={{ color:'#fff', fontWeight:800, fontSize:18, marginTop:4 }}>{name}</div>
          <div style={{ color:'#6b7280', fontSize:11, marginTop:2 }}>PJ Games Player</div>
        </div>
      </div>
    </div>
  )
}
