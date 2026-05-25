import { useState } from 'react'
import BottomNav from '../components/BottomNav'
import TopBar from '../components/TopBar'
import { usePlayerStore } from '../store/playerStore'

const DAILY_REWARDS = [
  { day: 1, icon: '🎁', value: '500', label: 'Coins' },
  { day: 2, icon: '🪙', value: '1K', label: 'Coins' },
  { day: 3, icon: '🪙', value: '1.5K', label: 'Coins' },
  { day: 4, icon: '💎', value: '5K', label: 'Coins' },
  { day: 5, icon: '🪙', value: '0.8K', label: 'Coins' },
  { day: 6, icon: '🪙', value: '2K', label: 'Coins' },
  { day: 7, icon: '🏆', value: '5K', label: 'Gems' },
]

const SPIN_PRIZES = ['9K', '2K', '2K', '2K', '9K', '2K', '2K', '2K']

export default function RewardsScreen() {
  const { dailyDay, claimDaily, lastDailyClaim } = usePlayerStore()
  const [spinning, setSpinning] = useState(false)
  const [rotation, setRotation] = useState(0)

  const today = new Date().toDateString()
  const alreadyClaimed = lastDailyClaim === today

  const handleSpin = () => {
    if (spinning) return
    setSpinning(true)
    const extra = 360 * 5 + Math.random() * 360
    setRotation((r) => r + extra)
    setTimeout(() => setSpinning(false), 3000)
  }

  return (
    <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', background: '#0a0a1a', overflow: 'hidden' }}>
      <TopBar title="DAILY REWARDS" />

      <div style={{ flex: 1, overflowY: 'auto', paddingBottom: 68 }}>
        {/* Daily streak */}
        <div style={{ margin: 14, background: '#0d0d20', border: '1px solid #1a1a30', borderRadius: 14, padding: 14 }}>
          <div style={{ fontSize: 14, fontWeight: 700, marginBottom: 4 }}>Daily Rewards</div>
          <div style={{ fontSize: 11, color: '#6b7280', marginBottom: 14 }}>Come back everyday and win big!</div>

          <div style={{ display: 'flex', gap: 6, overflowX: 'auto', paddingBottom: 4 }}>
            {DAILY_REWARDS.map((r) => {
              const isCurrent = r.day === dailyDay
              const isPast = r.day < dailyDay
              return (
                <div key={r.day} style={{
                  minWidth: 44, textAlign: 'center',
                  background: isPast ? '#1a3a1a' : isCurrent ? '#2a1a4a' : '#1a1a30',
                  border: `1px solid ${isCurrent ? '#a855f7' : isPast ? '#22c55e44' : '#2a2a4a'}`,
                  borderRadius: 10, padding: '8px 4px',
                  flexShrink: 0,
                }}>
                  <div style={{ fontSize: 8, color: '#6b7280', marginBottom: 4 }}>Day {r.day}</div>
                  <div style={{ fontSize: 18 }}>{r.icon}</div>
                  <div style={{ fontSize: 9, fontWeight: 700, color: isPast ? '#22c55e' : isCurrent ? '#a855f7' : '#fff', marginTop: 4 }}>
                    {r.value}
                  </div>
                  {isPast && <div style={{ fontSize: 10, color: '#22c55e', marginTop: 2 }}>✓</div>}
                </div>
              )
            })}
          </div>

          <button
            onClick={claimDaily}
            disabled={alreadyClaimed}
            style={{
              width: '100%', marginTop: 14,
              background: alreadyClaimed
                ? '#1a1a30'
                : 'linear-gradient(135deg, #a855f7, #ec4899)',
              border: 'none', borderRadius: 10,
              padding: '12px', color: alreadyClaimed ? '#4b5563' : '#fff',
              fontWeight: 800, fontSize: 13, cursor: alreadyClaimed ? 'not-allowed' : 'pointer',
            }}
          >
            {alreadyClaimed ? '✓ Claimed Today' : 'CLAIM REWARD'}
          </button>
        </div>

        {/* Lucky Spin */}
        <div style={{ margin: '0 14px 14px', background: '#0d0d20', border: '1px solid #1a1a30', borderRadius: 14, padding: 14 }}>
          <div style={{ fontSize: 14, fontWeight: 700, marginBottom: 2 }}>🎡 LUCKY SPIN</div>
          <div style={{ fontSize: 11, color: '#6b7280', marginBottom: 16 }}>Spin the wheel and win coins!</div>

          {/* Wheel */}
          <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 16 }}>
            <div style={{
              width: 180, height: 180, borderRadius: '50%',
              background: `conic-gradient(
                #7c3aed 0deg 45deg, #db2777 45deg 90deg,
                #7c3aed 90deg 135deg, #db2777 135deg 180deg,
                #7c3aed 180deg 225deg, #db2777 225deg 270deg,
                #7c3aed 270deg 315deg, #db2777 315deg 360deg
              )`,
              border: '4px solid #a855f7',
              boxShadow: '0 0 20px #a855f744',
              transform: `rotate(${rotation}deg)`,
              transition: spinning ? 'transform 3s cubic-bezier(0.17,0.67,0.12,0.99)' : 'none',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              position: 'relative',
            }}>
              {SPIN_PRIZES.map((prize, i) => (
                <div key={i} style={{
                  position: 'absolute',
                  transform: `rotate(${i * 45 + 22.5}deg) translateY(-55px)`,
                  fontSize: 10, fontWeight: 900, color: '#fff',
                  textShadow: '0 1px 2px #0008',
                }}>{prize}</div>
              ))}
              <div style={{
                width: 36, height: 36, borderRadius: '50%',
                background: '#fff', position: 'relative', zIndex: 1,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: 16,
              }}>PS</div>
            </div>
          </div>

          <button
            onClick={handleSpin}
            disabled={spinning}
            style={{
              width: '100%',
              background: spinning ? '#1a1a30' : 'linear-gradient(135deg, #a855f7, #ec4899)',
              border: 'none', borderRadius: 10, padding: '12px',
              color: spinning ? '#4b5563' : '#fff',
              fontWeight: 800, fontSize: 14, cursor: spinning ? 'not-allowed' : 'pointer',
            }}
          >{spinning ? 'Spinning...' : 'SPIN NOW'}</button>

          <button style={{
            width: '100%', marginTop: 8,
            background: '#1a1a30', border: '1px solid #2a2a4a',
            borderRadius: 10, padding: '10px',
            color: '#6b7280', fontSize: 12, cursor: 'pointer',
            display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
          }}>
            <span>📺</span> WATCH AD
          </button>
        </div>
      </div>

      <BottomNav />
    </div>
  )
}
