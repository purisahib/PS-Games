import { useUserStore } from '../store/userStore'

interface Props { onClose: () => void }

const Row = ({ label, icon, value, onToggle }: { label: string; icon: string; value: boolean; onToggle: () => void }) => (
  <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', background:'#ffffff0e', borderRadius:14, padding:'14px 16px' }}>
    <div style={{ display:'flex', alignItems:'center', gap:12 }}>
      <span style={{ fontSize:24 }}>{icon}</span>
      <span style={{ color:'#fff', fontWeight:700, fontSize:15 }}>{label}</span>
    </div>
    <button onClick={onToggle} style={{
      width:52, height:28, borderRadius:14, border:'none', cursor:'pointer', position:'relative',
      background: value ? '#7c3aed' : '#374151', transition:'background 0.25s',
    }}>
      <div style={{
        position:'absolute', top:3, left: value ? 26 : 3,
        width:22, height:22, borderRadius:11, background:'#fff', transition:'left 0.25s',
      }} />
    </button>
  </div>
)

export default function SettingsPanel({ onClose }: Props) {
  const { soundOn, musicOn, toggleSound, toggleMusic } = useUserStore()

  return (
    <div style={{ position:'fixed', inset:0, zIndex:200, background:'#00000088' }} onClick={onClose}>
      <div
        style={{ position:'absolute', right:0, top:0, bottom:0, width:280, background:'linear-gradient(160deg,#1e1b4b,#312e81)', boxShadow:'-4px 0 30px #0008', padding:24, display:'flex', flexDirection:'column', gap:20 }}
        onClick={e => e.stopPropagation()}
      >
        <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between' }}>
          <h2 style={{ color:'#fff', fontWeight:900, fontSize:20, margin:0 }}>Settings</h2>
          <button onClick={onClose} style={{ background:'none', border:'none', color:'#9ca3af', fontSize:22, cursor:'pointer' }}>✕</button>
        </div>

        <div style={{ display:'flex', flexDirection:'column', gap:10 }}>
          <Row label="Sound Effects" icon="🔊" value={soundOn} onToggle={toggleSound} />
          <Row label="Music"         icon="🎵" value={musicOn} onToggle={toggleMusic} />
        </div>

        <div style={{ marginTop:'auto', color:'#4b5563', fontSize:11, textAlign:'center' }}>
          PJ Games v1.0.0
        </div>
      </div>
    </div>
  )
}
