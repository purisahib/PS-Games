import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'

const ICONS = ['🎮','🎯','🧩','🎲','⭐','🏆','🎪','💎']

export default function SplashScreen() {
  const navigate = useNavigate()
  const [progress, setProgress] = useState(0)

  useEffect(() => {
    const t = setInterval(() => setProgress(p => { if (p >= 100) { clearInterval(t); return 100 } return p + 2 }), 45)
    const nav = setTimeout(() => navigate('/login', { replace: true }), 2600)
    return () => { clearInterval(t); clearTimeout(nav) }
  }, [navigate])

  return (
    <div style={{
      width:'100%', height:'100%', display:'flex', flexDirection:'column',
      alignItems:'center', justifyContent:'center', overflow:'hidden',
      background:'linear-gradient(160deg,#0f0a2e 0%,#1e1b4b 50%,#312e81 100%)',
    }}>
      <style>{`
        @keyframes float { 0%,100%{transform:translateY(0)} 50%{transform:translateY(-12px)} }
        @keyframes pop-in { from{transform:scale(0) rotate(-30deg);opacity:0} to{transform:scale(1) rotate(0deg);opacity:1} }
      `}</style>

      {ICONS.map((ic, i) => (
        <div key={i} style={{
          position:'absolute', fontSize: 20 + (i % 3) * 8,
          left: `${10 + (i * 11) % 80}%`, top: `${8 + (i * 13) % 75}%`,
          opacity:0.12, animation:`float ${2.5 + i * 0.4}s ease-in-out infinite`,
          animationDelay:`${i * 0.3}s`,
        }}>{ic}</div>
      ))}

      <div style={{ textAlign:'center', animation:'pop-in 0.6s cubic-bezier(0.34,1.56,0.64,1) both' }}>
        <div style={{ fontSize:80, marginBottom:4, filter:'drop-shadow(0 0 30px #7c3aed88)' }}>🎮</div>
        <div style={{
          fontWeight:900, fontSize:52, letterSpacing:'-1px',
          background:'linear-gradient(90deg,#f59e0b,#f472b6,#818cf8)',
          WebkitBackgroundClip:'text', WebkitTextFillColor:'transparent',
        }}>PJ Games</div>
        <div style={{ color:'#c4b5fd', fontSize:14, marginTop:6, letterSpacing:2, fontWeight:600 }}>PLAY · ENJOY · WIN</div>
      </div>

      <div style={{ position:'absolute', bottom:60, width:'60%', maxWidth:260 }}>
        <div style={{ height:5, background:'#ffffff18', borderRadius:10, overflow:'hidden' }}>
          <div style={{
            height:'100%', width:`${progress}%`,
            background:'linear-gradient(90deg,#7c3aed,#f472b6,#f59e0b)',
            borderRadius:10, transition:'width 0.04s linear',
          }} />
        </div>
        <div style={{ color:'#6b7280', fontSize:11, textAlign:'center', marginTop:8 }}>Loading games...</div>
      </div>
    </div>
  )
}
