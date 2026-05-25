import { useState } from 'react'
import { useUserStore } from '../store/userStore'
import AdModal from './AdModal'
import { DASH_AD_COINS, DASH_AD_GEMS } from '../utils/economy'

export default function AdBanner() {
  const { addCoins, addGems } = useUserStore()
  const [show, setShow] = useState(false)

  return (
    <>
      <div style={{
        display:'flex', alignItems:'center', gap:10, padding:'8px 14px', flexShrink:0,
        background:'linear-gradient(90deg,#1e1b4b,#2d1b69)',
        borderBottom:'1px solid #4f46e533',
      }}>
        <span style={{ fontSize:22 }}>🎬</span>
        <div style={{ flex:1 }}>
          <div style={{ color:'#c4b5fd', fontWeight:700, fontSize:12, lineHeight:1.3 }}>Watch a short ad</div>
          <div style={{ color:'#6b7280', fontSize:10 }}>Earn {DASH_AD_COINS}🪙 + {DASH_AD_GEMS}💎 — enough for 1 game!</div>
        </div>
        <button onClick={() => setShow(true)} style={{
          background:'linear-gradient(135deg,#7c3aed,#db2777)', border:'none',
          borderRadius:20, color:'#fff', fontWeight:800, fontSize:12,
          padding:'7px 16px', cursor:'pointer', flexShrink:0,
          boxShadow:'0 2px 12px #7c3aed55',
        }}>
          WATCH
        </button>
      </div>

      {show && (
        <AdModal
          reward={DASH_AD_COINS}
          rewardGems={DASH_AD_GEMS}
          label="Watching Ad…"
          onCollect={() => { addCoins(DASH_AD_COINS); addGems(DASH_AD_GEMS) }}
          onClose={() => setShow(false)}
        />
      )}
    </>
  )
}
