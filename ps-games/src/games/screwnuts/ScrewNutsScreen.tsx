import { useState, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { useUserStore } from '../../store/userStore'
import { sfx } from '../../utils/sounds'
import { submitScore } from '../../firebase/leaderboardService'
import GameHeader from '../../components/GameHeader'
import TierBar from '../../components/TierBar'
import AdModal from '../../components/AdModal'
import Confetti from '../../components/Confetti'
import CoinBurst from '../../components/CoinBurst'
import { getTierInfo, getDifficultyFactor, lerp, loadMax, saveMax } from '../../utils/levelSystem'
import { ENTRY_COST, ENTRY_GEMS, WIN_COINS, WIN_GEMS, WIN_AD_COINS, WIN_AD_GEMS } from '../../utils/economy'

const COLORS = ['#ef4444','#3b82f6','#22c55e','#f59e0b','#a855f7','#ec4899','#14b8a6']
const CAP    = 4
const STORE  = 'pj_screwnuts_max'

type Bolt = string[]

function makeRng(seed: number) {
  let s = (seed ^ 0xdeadbeef) >>> 0
  return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296 }
}

function getConfig(globalIdx: number): { colors: number; bolts: number } {
  const info   = getTierInfo(globalIdx)
  const factor = getDifficultyFactor(info)
  const colors = Math.min(7, Math.max(2, lerp(2, 7, factor)))
  return { colors, bolts: colors + 2 }
}

function generateLevel(globalIdx: number): Bolt[] {
  const { colors, bolts } = getConfig(globalIdx)
  const rng  = makeRng(globalIdx * 91273 + 7)
  const nuts: string[] = []
  for (let i = 0; i < colors; i++) for (let j = 0; j < CAP; j++) nuts.push(COLORS[i])
  for (let i = nuts.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [nuts[i], nuts[j]] = [nuts[j], nuts[i]]
  }
  const arr: Bolt[] = Array.from({ length: bolts }, () => [])
  for (let i = 0; i < nuts.length; i++) arr[i % colors].push(nuts[i])
  return arr
}

function isSolved(bolts: Bolt[]) {
  return bolts.every(b => b.length === 0 || (b.length === CAP && b.every(n => n === b[0])))
}

function canMove(from: Bolt, to: Bolt) {
  if (from.length === 0) return false
  if (to.length === 0) return true
  if (to.length >= CAP) return false
  return to[to.length - 1] === from[from.length - 1]
}

export default function ScrewNutsScreen() {
  const navigate = useNavigate()
  const { deviceId, name, avatar, addCoins, addGems, payEntry } = useUserStore()

  const [globalIdx, setGlobalIdx]         = useState(0)
  const [maxUnlocked, setMaxUnlocked]     = useState(() => loadMax(STORE))
  const [bolts, setBolts]                 = useState<Bolt[]>(() => generateLevel(0))
  const [sel, setSel]                     = useState<number | null>(null)
  const [moves, setMoves]                 = useState(0)
  const [won, setWon]                     = useState(false)
  const [_score, setScore]                = useState(0)
  const [showNoCoins, setShowNoCoins]     = useState(false)
  const [showWinAd, setShowWinAd]         = useState(false)
  const [rewardCollected, setRewardCollected] = useState(false)
  const [burstCoins, setBurstCoins] = useState(0)
  const [burstGems, setBurstGems]   = useState(0)
  const [showBurst, setShowBurst]   = useState(false)
  const pendingIdx = useRef(0)

  function innerLoad(idx: number) {
    setGlobalIdx(idx)
    setBolts(generateLevel(idx))
    setSel(null); setMoves(0); setWon(false); setScore(0)
    setRewardCollected(false)
  }

  function loadLevel(idx: number) {
    pendingIdx.current = idx
    if (!payEntry()) { setShowNoCoins(true); return }
    innerLoad(idx)
  }

  useEffect(() => { loadLevel(0) }, [])

  useEffect(() => {
    if (isSolved(bolts) && moves > 0) {
      const info = getTierInfo(globalIdx)
      const s    = Math.max(100, 1000 - moves * 10 + info.tierId * 150)
      setScore(s)
      sfx.win()
      setWon(true)
      addGems(info.tierId >= 4 ? 8 : info.tierId >= 3 ? 4 : 2)
      submitScore('screwnuts', { deviceId, name, avatar, score: globalIdx + 1 })
      const nm = Math.max(maxUnlocked, globalIdx + 1)
      setMaxUnlocked(nm); saveMax(STORE, nm)
    }
  }, [bolts])

  function tap(idx: number) {
    if (won) return
    if (sel === null) { if (bolts[idx].length > 0) { sfx.screwTurn(); setSel(idx) }; return }
    if (sel === idx)  { setSel(null); return }
    if (canMove(bolts[sel], bolts[idx])) {
      sfx.screwTurn()
      const nb = bolts.map(b => [...b])
      nb[idx].push(nb[sel].pop()!)
      setBolts(nb); setMoves(m => m + 1); setSel(null)
    } else {
      setSel(bolts[idx].length > 0 ? idx : null)
    }
  }

  function collectReward(coins: number, gems: number) {
    sfx.coin()
    addCoins(coins); addGems(gems); setRewardCollected(true)
    setBurstCoins(coins); setBurstGems(gems); setShowBurst(true)
  }

  const { colors } = getConfig(globalIdx)
  const boltW = Math.min(52, Math.floor((Math.min(380, window.innerWidth) - 32) / bolts.length))
  const info  = getTierInfo(globalIdx)

  return (
    <div style={{ width:'100%', height:'100%', display:'flex', flexDirection:'column', background:'linear-gradient(160deg,#0f0a2e,#1a1040)', overflow:'hidden' }}>

      <GameHeader title="Screw Nuts" emoji="🔩" right={<span style={{ color:'#9ca3af', fontSize:12 }}>{moves} moves</span>} />

      <TierBar
        globalIdx={globalIdx} maxUnlocked={maxUnlocked}
        onPrev={() => loadLevel(globalIdx - 1)}
        onNext={() => loadLevel(globalIdx + 1)}
        extra={`${colors} colors · ${bolts.length} bolts`}
      />

      {/* Game area */}
      <div style={{ flex:1, display:'flex', alignItems:'center', justifyContent:'center', padding:16, overflow:'hidden' }}>
        <div style={{ display:'flex', gap: Math.max(5, 14 - bolts.length), alignItems:'flex-end' }}>
          {bolts.map((bolt, i) => {
            const isSel  = sel === i
            const solved = bolt.length === CAP && bolt.every(n => n === bolt[0])
            return (
              <div key={i} onClick={() => tap(i)} style={{ display:'flex', flexDirection:'column', alignItems:'center', gap:2, cursor:'pointer' }}>
                <div style={{
                  width:boltW, minHeight: CAP * (boltW * 0.7 + 4) + 10,
                  display:'flex', flexDirection:'column-reverse', justifyContent:'flex-end',
                  background: isSel ? `${info.color}22` : '#ffffff08',
                  border: isSel ? `2px solid ${info.color}` : solved ? '2px solid #22c55e' : '2px solid #ffffff12',
                  borderRadius:12, padding:5, gap:3, transition:'all 0.15s',
                  boxShadow: isSel ? `0 0 20px ${info.color}44` : solved ? '0 0 16px #22c55e44' : 'none',
                }}>
                  {bolt.map((color, ni) => (
                    <div key={ni} style={{
                      width:'100%', height:boltW * 0.65, borderRadius:8,
                      background:color, border:'2px solid #ffffff22',
                      boxShadow:'inset 0 2px 4px #ffffff33, inset 0 -2px 4px #00000044',
                    }} />
                  ))}
                </div>
                <div style={{ width:8, height:18, background:'#6b7280', borderRadius:4 }} />
                <div style={{ width:boltW*0.5, height:7, background:'#4b5563', borderRadius:4 }} />
                {isSel && <div style={{ color:info.color, fontSize:9, fontWeight:700 }}>SEL</div>}
              </div>
            )
          })}
        </div>
      </div>

      {/* Action bar */}
      <div style={{ display:'flex', gap:8, padding:'10px 14px', borderTop:'1px solid #ffffff10', flexShrink:0 }}>
        <button onClick={() => loadLevel(globalIdx)} style={{ flex:1, padding:'10px 0', borderRadius:12, background:'#ffffff08', border:'1px solid #374151', color:'#9ca3af', fontWeight:700, fontSize:12, cursor:'pointer' }}>↺ Restart (−{ENTRY_COST}🪙)</button>
        <button onClick={() => navigate('/dashboard')} style={{ flex:1, padding:'10px 0', borderRadius:12, background:'#ffffff08', border:'1px solid #374151', color:'#6b7280', fontWeight:700, fontSize:13, cursor:'pointer' }}>🏠 Home</button>
      </div>

      {won && <Confetti />}
      {showBurst && <CoinBurst coins={burstCoins} gems={burstGems} onDone={() => setShowBurst(false)} />}

      {/* Win overlay */}
      {won && (
        <div style={{ position:'absolute', inset:0, zIndex:50, background:'#000000aa', display:'flex', alignItems:'center', justifyContent:'center' }}>
          <div style={{ background:'#1e1b4b', borderRadius:24, padding:28, textAlign:'center', border:`1px solid ${info.color}`, width:270 }}>
            <div style={{ fontSize:52 }}>🎉</div>
            <div style={{ color:'#fff', fontWeight:900, fontSize:20, marginTop:6 }}>Sorted!</div>
            <div style={{ color:info.color, fontWeight:700, fontSize:13, marginTop:3 }}>{info.name} · Level {info.levelInTier}</div>
            <div style={{ color:'#9ca3af', fontSize:12, marginTop:2, marginBottom:16 }}>{moves} moves</div>

            {!rewardCollected ? (
              <div style={{ display:'flex', flexDirection:'column', gap:8, marginBottom:14 }}>
                <button onClick={() => setShowWinAd(true)} style={{
                  padding:'13px 0', borderRadius:14, border:'2px solid #fbbf24',
                  background:'linear-gradient(135deg,#92400e,#78350f)', color:'#fbbf24',
                  fontWeight:900, fontSize:14, cursor:'pointer',
                }}>📺 Watch Ad → +{WIN_AD_COINS}🪙+{WIN_AD_GEMS}💎 (×5)</button>
                <button onClick={() => collectReward(WIN_COINS, WIN_GEMS)} style={{
                  padding:'11px 0', borderRadius:14, background:'#ffffff10', border:'1px solid #ffffff22',
                  color:'#fff', fontWeight:700, fontSize:13, cursor:'pointer',
                }}>💰 Collect +{WIN_COINS}🪙+{WIN_GEMS}💎 (×2)</button>
              </div>
            ) : (
              <div style={{ color:'#22c55e', fontWeight:700, fontSize:13, marginBottom:14 }}>✅ Reward collected!</div>
            )}

            <div style={{ display:'flex', gap:8 }}>
              <button onClick={() => loadLevel(globalIdx)} style={{ flex:1, padding:'10px 0', borderRadius:12, background:'#ffffff10', border:'none', color:'#fff', fontWeight:700, fontSize:12, cursor:'pointer' }}>↺ Retry</button>
              <button onClick={() => loadLevel(globalIdx + 1)} style={{ flex:2, padding:'10px 0', borderRadius:12, background:`linear-gradient(135deg,${info.color},#7c3aed)`, border:'none', color:'#fff', fontWeight:900, fontSize:13, cursor:'pointer' }}>Next →</button>
            </div>
          </div>
        </div>
      )}

      {/* No coins overlay */}
      {showNoCoins && (
        <div style={{ position:'absolute', inset:0, zIndex:50, background:'#000000bb', display:'flex', alignItems:'center', justifyContent:'center' }}>
          <div style={{ background:'#1e1b4b', borderRadius:24, padding:28, textAlign:'center', border:'1px solid #ef4444', width:270 }}>
            <div style={{ fontSize:52 }}>😔</div>
            <div style={{ color:'#ef4444', fontWeight:900, fontSize:18, marginTop:8 }}>Not Enough Coins!</div>
            <div style={{ color:'#9ca3af', fontSize:13, marginTop:6, marginBottom:20 }}>You need {ENTRY_COST}🪙 + {ENTRY_GEMS}💎 to play a level.</div>
            <button onClick={() => { setShowNoCoins(false); setShowWinAd(true) }} style={{
              width:'100%', padding:'13px 0', borderRadius:14, marginBottom:10,
              background:'linear-gradient(135deg,#7c3aed,#db2777)', border:'none',
              color:'#fff', fontWeight:900, fontSize:14, cursor:'pointer',
            }}>🎬 Watch Ad → +{WIN_COINS}🪙+{WIN_GEMS}💎</button>
            <button onClick={() => navigate('/dashboard')} style={{
              width:'100%', padding:'11px 0', borderRadius:14,
              background:'#ffffff10', border:'none', color:'#9ca3af', fontWeight:700, fontSize:13, cursor:'pointer',
            }}>🏠 Go Home</button>
          </div>
        </div>
      )}

      {showWinAd && (
        <AdModal
          reward={(!rewardCollected && !showNoCoins) ? WIN_AD_COINS : WIN_COINS}
          rewardGems={(!rewardCollected && !showNoCoins) ? WIN_AD_GEMS : WIN_GEMS}
          label="Watching Ad…"
          onCollect={() => {
            const isAdWin = !rewardCollected && !showNoCoins
            addCoins(isAdWin ? WIN_AD_COINS : WIN_COINS)
            addGems(isAdWin ? WIN_AD_GEMS : WIN_GEMS)
            setRewardCollected(true)
            if (showNoCoins) { setShowNoCoins(false); if (payEntry()) innerLoad(pendingIdx.current) }
          }}
          onClose={() => setShowWinAd(false)}
        />
      )}
    </div>
  )
}
