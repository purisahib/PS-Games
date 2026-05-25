import { useEffect, useRef, useState, useCallback } from 'react'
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

const COLS   = 8
const ALL_COLORS = ['#ef4444','#3b82f6','#22c55e','#f59e0b','#a855f7','#ec4899']
const STORE  = 'pj_bubble_max'

type Bubble = { color: string } | null
type Shot   = { x: number; y: number; vx: number; vy: number; color: string }

function getBubbleConfig(globalIdx: number) {
  const info   = getTierInfo(globalIdx)
  const factor = getDifficultyFactor(info)
  return {
    numColors: Math.min(6, Math.max(3, lerp(3, 6, factor))),
    initRows:  Math.min(10, Math.max(3, lerp(3, 9, factor))),
    totalRows: Math.min(14, Math.max(8, lerp(8, 14, factor))),
  }
}

function makeGrid(globalIdx: number): Bubble[][] {
  const { numColors, initRows, totalRows } = getBubbleConfig(globalIdx)
  const colors = ALL_COLORS.slice(0, numColors)
  const rndC   = () => colors[Math.floor(Math.random() * colors.length)]
  const filled = Array.from({ length: initRows  }, () => Array.from({ length: COLS }, () => ({ color: rndC() } as Bubble)))
  const empty  = Array.from({ length: totalRows - initRows }, () => Array(COLS).fill(null) as Bubble[])
  return [...filled, ...empty]
}

function rndColorFor(globalIdx: number) {
  const { numColors } = getBubbleConfig(globalIdx)
  return ALL_COLORS[Math.floor(Math.random() * numColors)]
}

export default function BubbleShooterScreen() {
  const navigate = useNavigate()
  const { deviceId, name, avatar, addCoins, addGems, payEntry } = useUserStore()

  const [globalIdx, setGlobalIdx]         = useState(0)
  const [maxUnlocked, setMaxUnlocked]     = useState(() => loadMax(STORE))
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [showNoCoins, setShowNoCoins]     = useState(false)
  const [showWinAd, setShowWinAd]         = useState(false)
  const [rewardCollected, setRewardCollected] = useState(false)
  const [burstCoins, setBurstCoins] = useState(0)
  const [burstGems, setBurstGems]   = useState(0)
  const [showBurst, setShowBurst]   = useState(false)
  const pendingIdx = useRef(0)

  const stateRef = useRef({
    grid:    makeGrid(0) as Bubble[][],
    shot:    null as Shot | null,
    next:    rndColorFor(0),
    current: rndColorFor(0),
    score:   0,
    gIdx:    0,
    animId:  0,
  })

  const [score,    setScore]    = useState(0)
  const [current,  setCurrent]  = useState(stateRef.current.current)
  const [next,     setNext]     = useState(stateRef.current.next)
  const [gameOver, setGameOver] = useState(false)
  const [won,      setWon]      = useState(false)

  const cfg     = getBubbleConfig(globalIdx)
  const ROWS    = cfg.totalRows
  const R       = 20
  const W       = COLS * R * 2
  const H       = ROWS * R * 2 + 60
  const info    = getTierInfo(globalIdx)

  const gxy = useCallback((row: number, col: number) => ({
    x: col * R * 2 + R + (row % 2 === 1 ? R : 0),
    y: row * R * 2 + R,
  }), [])

  const findCluster = useCallback((grid: Bubble[][], sr: number, sc: number) => {
    const color   = grid[sr][sc]?.color; if (!color) return []
    const visited = new Set<string>()
    const cluster: [number, number][] = []
    const queue: [number, number][]   = [[sr, sc]]
    while (queue.length) {
      const [r, c] = queue.shift()!
      const k = `${r},${c}`; if (visited.has(k)) continue; visited.add(k)
      if (!grid[r]?.[c] || grid[r][c]?.color !== color) continue
      cluster.push([r, c])
      const nbrs: [number, number][] = r % 2 === 0
        ? [[r-1,c-1],[r-1,c],[r,c-1],[r,c+1],[r+1,c-1],[r+1,c]]
        : [[r-1,c],[r-1,c+1],[r,c-1],[r,c+1],[r+1,c],[r+1,c+1]]
      for (const [nr, nc] of nbrs) if (nr >= 0 && nc >= 0 && nc < COLS) queue.push([nr, nc])
    }
    return cluster
  }, [])

  const findFloating = useCallback((grid: Bubble[][]) => {
    const rows = grid.length
    const anchored = new Set<string>()
    const q: [number, number][] = []
    for (let c = 0; c < COLS; c++) if (grid[0][c]) { anchored.add(`0,${c}`); q.push([0, c]) }
    while (q.length) {
      const [r, c] = q.shift()!
      const nbrs: [number, number][] = r % 2 === 0
        ? [[r-1,c-1],[r-1,c],[r,c-1],[r,c+1],[r+1,c-1],[r+1,c]]
        : [[r-1,c],[r-1,c+1],[r,c-1],[r,c+1],[r+1,c],[r+1,c+1]]
      for (const [nr, nc] of nbrs) {
        const k = `${nr},${nc}`
        if (!anchored.has(k) && nr >= 0 && nr < rows && nc >= 0 && nc < COLS && grid[nr]?.[nc]) {
          anchored.add(k); q.push([nr, nc])
        }
      }
    }
    const floating: [number, number][] = []
    for (let r = 0; r < rows; r++)
      for (let c = 0; c < COLS; c++)
        if (grid[r][c] && !anchored.has(`${r},${c}`)) floating.push([r, c])
    return floating
  }, [])

  const draw = useCallback(() => {
    const canvas = canvasRef.current; if (!canvas) return
    const ctx = canvas.getContext('2d')!
    const st  = stateRef.current
    const rows = st.grid.length
    ctx.clearRect(0, 0, W, H)
    ctx.fillStyle = '#0f0a2e'; ctx.fillRect(0, 0, W, H)
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < COLS; c++) {
        if (!st.grid[r][c]) continue
        const { x, y } = gxy(r, c)
        ctx.beginPath(); ctx.arc(x, y, R - 1, 0, Math.PI * 2)
        ctx.fillStyle = st.grid[r][c]!.color; ctx.fill()
        ctx.strokeStyle = '#ffffff22'; ctx.lineWidth = 1; ctx.stroke()
      }
    }
    if (st.shot) {
      ctx.beginPath(); ctx.arc(st.shot.x, st.shot.y, R - 1, 0, Math.PI * 2)
      ctx.fillStyle = st.shot.color; ctx.fill()
      ctx.strokeStyle = '#ffffff44'; ctx.lineWidth = 2; ctx.stroke()
    }
    const bx = W/2, by = H - 30
    ctx.beginPath(); ctx.arc(bx, by, R + 3, 0, Math.PI * 2)
    ctx.fillStyle = st.current; ctx.fill()
    ctx.strokeStyle = '#ffffff55'; ctx.lineWidth = 2; ctx.stroke()
    ctx.beginPath(); ctx.arc(bx + 48, by, R - 4, 0, Math.PI * 2)
    ctx.fillStyle = st.next; ctx.fill()
    ctx.strokeStyle = '#ffffff44'; ctx.lineWidth = 1; ctx.stroke()
    ctx.fillStyle = '#9ca3af'; ctx.font = '9px sans-serif'; ctx.textAlign = 'center'
    ctx.fillText('NEXT', bx + 48, by + R + 9)
  }, [W, H, gxy])

  const snapShot = useCallback((sx: number, sy: number) => {
    const st   = stateRef.current
    const rows = st.grid.length
    let best: [number, number] = [0, 0], bestD = Infinity
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < COLS; c++) {
        if (st.grid[r][c]) continue
        const { x, y } = gxy(r, c)
        const d = Math.hypot(sx - x, sy - y)
        if (d < bestD) { bestD = d; best = [r, c] }
      }
    }
    const [br, bc] = best
    if (!st.grid[br]) st.grid[br] = Array(COLS).fill(null)
    st.grid[br][bc] = { color: st.shot!.color }
    st.shot = null
    const cluster  = findCluster(st.grid, br, bc)
    if (cluster.length >= 3) { sfx.pop(); for (const [r, c] of cluster) st.grid[r][c] = null; st.score += cluster.length * 10 }
    const floating = findFloating(st.grid)
    for (const [r, c] of floating) { st.grid[r][c] = null; st.score += 5 }
    setScore(st.score)
    if (st.grid.slice(0, 3).every(row => row.every(b => !b))) {
      sfx.win()
      setWon(true)
      const nm = Math.max(loadMax(STORE), st.gIdx + 1)
      saveMax(STORE, nm)
      setMaxUnlocked(nm)
      addGems(getTierInfo(st.gIdx).tierId >= 3 ? 8 : 3)
      submitScore('bubbleshooter', { deviceId, name, avatar, score: st.gIdx + 1 })
      return
    }
    if (st.grid[rows - 2]?.some(b => b)) { setGameOver(true); return }
    st.current = st.next; st.next = rndColorFor(st.gIdx)
    setCurrent(st.current); setNext(st.next)
  }, [findCluster, findFloating, deviceId, name, avatar, addGems, gxy])

  const loop = useCallback(() => {
    const st = stateRef.current
    if (st.shot) {
      st.shot.x += st.shot.vx; st.shot.y += st.shot.vy
      if (st.shot.x < R) { st.shot.x = R; st.shot.vx *= -1 }
      if (st.shot.x > W - R) { st.shot.x = W - R; st.shot.vx *= -1 }
      if (st.shot.y < R) { snapShot(st.shot.x, st.shot.y) }
      else {
        let hit = false
        for (let r = 0; r < st.grid.length && !hit; r++) {
          for (let c = 0; c < COLS && !hit; c++) {
            if (!st.grid[r][c]) continue
            const { x, y } = gxy(r, c)
            if (Math.hypot(st.shot.x - x, st.shot.y - y) < R * 1.8) { hit = true; snapShot(st.shot.x, st.shot.y) }
          }
        }
      }
    }
    draw()
    st.animId = requestAnimationFrame(loop)
  }, [W, R, draw, snapShot, gxy])

  useEffect(() => {
    const st = stateRef.current; st.animId = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(st.animId)
  }, [loop])

  function innerLoad(idx: number) {
    setGlobalIdx(idx)
    const st   = stateRef.current
    st.grid    = makeGrid(idx)
    st.shot    = null
    st.current = rndColorFor(idx)
    st.next    = rndColorFor(idx)
    st.score   = 0
    st.gIdx    = idx
    setCurrent(st.current); setNext(st.next); setScore(0)
    setGameOver(false); setWon(false); setRewardCollected(false)
  }

  function loadLevel(idx: number) {
    pendingIdx.current = idx
    if (!payEntry()) { setShowNoCoins(true); return }
    innerLoad(idx)
  }

  // Charge entry fee on mount
  useEffect(() => { loadLevel(0) }, [])

  function collectReward(coins: number, gems: number) {
    sfx.coin()
    addCoins(coins); addGems(gems); setRewardCollected(true)
    setBurstCoins(coins); setBurstGems(gems); setShowBurst(true)
  }

  function shoot(e: React.MouseEvent<HTMLCanvasElement>) {
    const st = stateRef.current; if (st.shot || gameOver || won) return
    const rect = canvasRef.current!.getBoundingClientRect()
    const mx = (e.clientX - rect.left) * (W / rect.width)
    const my = (e.clientY - rect.top)  * (H / rect.height)
    const bx = W/2, by = H - 30
    const angle = Math.atan2(my - by, mx - bx)
    const speed = 10
    st.shot = { x:bx, y:by, vx:Math.cos(angle)*speed, vy:Math.sin(angle)*speed, color:st.current }
  }

  return (
    <div style={{ width:'100%', height:'100%', display:'flex', flexDirection:'column', background:'#0f0a2e', overflow:'hidden', alignItems:'center' }}>

      <GameHeader title="Bubble Shooter" emoji="🫧" right={<span>🪙 {score}</span>} />

      <TierBar
        globalIdx={globalIdx} maxUnlocked={maxUnlocked}
        onPrev={() => loadLevel(globalIdx - 1)}
        onNext={() => loadLevel(globalIdx + 1)}
        extra={`${cfg.numColors} colors · ${cfg.initRows} rows`}
      />

      <div style={{ flex:1, display:'flex', alignItems:'center', justifyContent:'center', overflow:'hidden' }}>
        <canvas
          ref={canvasRef} width={W} height={H}
          style={{ maxWidth:'100%', maxHeight:'100%', objectFit:'contain', cursor:'crosshair', borderRadius:10, border:`1px solid ${info.color}33` }}
          onClick={shoot}
        />
      </div>

      <div style={{ width:'100%', padding:'6px 16px', display:'flex', justifyContent:'center', gap:16, borderTop:'1px solid #ffffff10', flexShrink:0 }}>
        <div style={{ display:'flex', alignItems:'center', gap:5 }}>
          <div style={{ width:18, height:18, borderRadius:9, background:current, border:'2px solid #fff' }} />
          <span style={{ color:'#9ca3af', fontSize:11 }}>Current</span>
        </div>
        <div style={{ display:'flex', alignItems:'center', gap:5 }}>
          <div style={{ width:13, height:13, borderRadius:7, background:next, border:'1px solid #fff8' }} />
          <span style={{ color:'#9ca3af', fontSize:11 }}>Next</span>
        </div>
        <span style={{ color:'#4b5563', fontSize:10, alignSelf:'center' }}>Tap to aim & shoot</span>
      </div>

      {won && <Confetti />}
      {showBurst && <CoinBurst coins={burstCoins} gems={burstGems} onDone={() => setShowBurst(false)} />}

      {/* Win overlay */}
      {won && (
        <div style={{ position:'absolute', inset:0, zIndex:50, background:'#000000aa', display:'flex', alignItems:'center', justifyContent:'center' }}>
          <div style={{ background:'#1e1b4b', borderRadius:24, padding:28, textAlign:'center', border:`1px solid ${info.color}`, width:270 }}>
            <div style={{ fontSize:52 }}>🎉</div>
            <div style={{ color:'#fff', fontWeight:900, fontSize:20, marginTop:6 }}>Cleared!</div>
            <div style={{ color:info.color, fontWeight:700, fontSize:13, marginTop:3 }}>{info.name} · Level {info.levelInTier}</div>
            <div style={{ color:'#9ca3af', fontSize:12, marginTop:2, marginBottom:16 }}>Score: {score}</div>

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

      {/* Game over overlay */}
      {gameOver && !won && (
        <div style={{ position:'absolute', inset:0, zIndex:50, background:'#000000aa', display:'flex', alignItems:'center', justifyContent:'center' }}>
          <div style={{ background:'#1e1b4b', borderRadius:24, padding:28, textAlign:'center', border:'1px solid #ef4444', width:270 }}>
            <div style={{ fontSize:52 }}>💔</div>
            <div style={{ color:'#fff', fontWeight:900, fontSize:20, marginTop:6 }}>Game Over</div>
            <div style={{ color:'#9ca3af', fontSize:12, marginTop:4, marginBottom:18 }}>Score: {score}</div>
            <div style={{ display:'flex', gap:8 }}>
              <button onClick={() => loadLevel(globalIdx)} style={{ flex:1, padding:'11px 0', borderRadius:14, background:'#ffffff10', border:'none', color:'#fff', fontWeight:700, fontSize:13, cursor:'pointer' }}>Retry</button>
              <button onClick={() => navigate('/dashboard')} style={{ flex:2, padding:'11px 0', borderRadius:14, background:'#ffffff10', border:'none', color:'#9ca3af', fontWeight:700, fontSize:13, cursor:'pointer' }}>🏠 Home</button>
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
