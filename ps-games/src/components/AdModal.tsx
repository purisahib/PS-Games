import { useState, useEffect } from 'react'

interface Props {
  reward: number
  rewardGems?: number
  label?: string
  onCollect: () => void
  onClose: () => void
}

export default function AdModal({ reward, rewardGems = 0, label = 'Watching Ad…', onCollect, onClose }: Props) {
  const [phase, setPhase]       = useState<'loading' | 'done'>('loading')
  const [progress, setProgress] = useState(0)

  useEffect(() => {
    const start    = Date.now()
    const duration = 3000
    const tick = setInterval(() => {
      const pct = Math.min(100, ((Date.now() - start) / duration) * 100)
      setProgress(pct)
      if (pct >= 100) { clearInterval(tick); setTimeout(() => setPhase('done'), 300) }
    }, 50)
    return () => clearInterval(tick)
  }, [])

  function collect() { onCollect(); onClose() }

  return (
    <div style={{ position:'fixed', inset:0, zIndex:300, background:'#000000dd', display:'flex', alignItems:'center', justifyContent:'center' }}>
      <div style={{ background:'#1e1b4b', borderRadius:24, padding:28, textAlign:'center', width:280, border:'1px solid #4f46e5', boxShadow:'0 0 60px #4f46e555' }}>
        {phase === 'loading' ? (
          <>
            <div style={{ fontSize:52 }}>🎬</div>
            <div style={{ color:'#fff', fontWeight:900, fontSize:18, marginTop:10 }}>{label}</div>
            <div style={{ color:'#9ca3af', fontSize:12, marginTop:4, marginBottom:20 }}>Please wait, do not close…</div>
            <div style={{ height:10, background:'#ffffff10', borderRadius:6, overflow:'hidden' }}>
              <div style={{ height:'100%', width:`${progress}%`, background:'linear-gradient(90deg,#7c3aed,#db2777)', borderRadius:6, transition:'width 0.05s linear' }} />
            </div>
            <div style={{ color:'#6b7280', fontSize:11, marginTop:8 }}>{Math.round(progress)}%</div>
          </>
        ) : (
          <>
            <div style={{ fontSize:52 }}>✅</div>
            <div style={{ color:'#22c55e', fontWeight:900, fontSize:20, marginTop:10 }}>Ad Complete!</div>
            <div style={{ color:'#fff', fontSize:13, marginTop:4 }}>You earned</div>
            <div style={{ display:'flex', alignItems:'center', justifyContent:'center', gap:12, marginTop:6 }}>
              <div style={{ color:'#fbbf24', fontWeight:900, fontSize:28 }}>+{reward}🪙</div>
              {rewardGems > 0 && <div style={{ color:'#34d399', fontWeight:900, fontSize:22 }}>+{rewardGems}💎</div>}
            </div>
            <button onClick={collect} style={{
              width:'100%', marginTop:22, padding:'14px 0', borderRadius:14,
              background:'linear-gradient(135deg,#22c55e,#16a34a)', border:'none',
              color:'#fff', fontWeight:900, fontSize:16, cursor:'pointer',
              boxShadow:'0 4px 20px #22c55e44',
            }}>
              Collect!
            </button>
          </>
        )}
      </div>
    </div>
  )
}
