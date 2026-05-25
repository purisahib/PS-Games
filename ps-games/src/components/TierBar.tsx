import { getTierInfo, TIER_DEFS } from '../utils/levelSystem'

interface Props {
  globalIdx:   number
  maxUnlocked: number
  onPrev:      () => void
  onNext:      () => void
  extra?:      React.ReactNode   // optional right slot (taps, moves, score)
}

export default function TierBar({ globalIdx, maxUnlocked, onPrev, onNext, extra }: Props) {
  const info   = getTierInfo(globalIdx)
  const prevOk = globalIdx > 0
  const nextOk = globalIdx <= maxUnlocked   // next unlocked when current already passed

  const pct = info.tierId < 5
    ? ((info.levelInTier - 1) / 25) * 100
    : Math.min(((info.levelInTier - 1) / 50) * 100, 95)

  return (
    <div style={{ background:'#0a0818', flexShrink:0 }}>

      {/* Tier chips */}
      <div style={{ display:'flex', justifyContent:'center', gap:4, padding:'6px 12px 0' }}>
        {TIER_DEFS.map(t => {
          // compute tier start for future use (unused for now)
          const active = info.tierId === t.id
          const done   = info.tierId > t.id
          return (
            <div key={t.id} style={{
              fontSize:9, fontWeight:800, padding:'2px 7px', borderRadius:20,
              background: active ? t.color : done ? `${t.color}44` : '#ffffff10',
              color: active ? '#fff' : done ? t.color : '#4b5563',
              border: active ? `1px solid ${t.color}` : '1px solid transparent',
              transition:'all 0.2s',
            }}>
              {active ? t.emoji : done ? '✓' : '·'} {t.name}
            </div>
          )
        })}
      </div>

      {/* Level nav row */}
      <div style={{ display:'flex', alignItems:'center', padding:'6px 12px' }}>
        <button onClick={prevOk ? onPrev : undefined} disabled={!prevOk} style={{
          background:'none', border:'none', padding:'0 4px',
          color: prevOk ? '#9ca3af' : '#2a2a4a', fontSize:22, cursor: prevOk ? 'pointer' : 'default',
        }}>‹</button>

        <div style={{ flex:1, textAlign:'center' }}>
          <div style={{ display:'flex', alignItems:'baseline', justifyContent:'center', gap:5 }}>
            <span style={{ color: info.color, fontWeight:900, fontSize:14 }}>{info.name}</span>
            <span style={{ color:'#6b7280', fontSize:10 }}>· {info.hindi}</span>
          </div>
          <div style={{ color:'#fff', fontWeight:900, fontSize:18, lineHeight:1.1 }}>
            Level {info.levelInTier}
            {info.tierId < 5 && <span style={{ color:'#6b7280', fontWeight:400, fontSize:11 }}>/25</span>}
          </div>
          {extra && <div style={{ color:'#9ca3af', fontSize:10, marginTop:1 }}>{extra}</div>}
        </div>

        <button onClick={nextOk ? onNext : undefined} disabled={!nextOk} style={{
          background:'none', border:'none', padding:'0 4px',
          color: nextOk ? '#9ca3af' : '#2a2a4a', fontSize: nextOk ? 22 : 16,
          cursor: nextOk ? 'pointer' : 'default',
        }}>{nextOk ? '›' : '🔒'}</button>
      </div>

      {/* Progress bar within tier */}
      <div style={{ height:3, background:'#ffffff0a', margin:'0 12px 6px', borderRadius:4, overflow:'hidden' }}>
        <div style={{ height:'100%', width:`${pct}%`, background: info.color, borderRadius:4, transition:'width 0.4s' }} />
      </div>
    </div>
  )
}
