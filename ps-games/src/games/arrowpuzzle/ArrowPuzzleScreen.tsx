import { useState, useRef, useEffect } from 'react'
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

type Dir = 'R' | 'D' | 'L' | 'U'

const DELTA: Record<Dir, [number, number]> = { R:[0,1], D:[1,0], L:[0,-1], U:[-1,0] }
const SYM:   Record<Dir, string>           = { R:'→',  D:'↓',  L:'←',  U:'↑' }
const ROTATE: Record<Dir, Dir>             = { R:'D',  D:'L',  L:'U',  U:'R' }
const ALL_DIRS: Dir[] = ['R','D','L','U']

const STORE_KEY = 'pj_arrowpuzzle_max'

function makeRng(seed: number) {
  let s = (seed ^ 0xdeadbeef) >>> 0
  return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296 }
}

function shuffle<T>(arr: T[], rng: () => number): T[] {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

function getLevelConfig(levelIdx: number): { size: number; mp: number } {
  const info   = getTierInfo(levelIdx)
  const factor = getDifficultyFactor(info)
  return {
    size: Math.min(8, Math.max(4, lerp(4, 8, factor))),
    mp:   +(0.15 + 0.70 * factor).toFixed(3),
  }
}

interface Cell {
  dir: Dir; fixed: boolean; onPath: boolean; solDir: Dir; origDir: Dir
}

function genPath(size: number, rng: () => number): [number,number][] {
  const vis: boolean[][] = Array.from({ length: size }, () => Array(size).fill(false))
  const path: [number,number][] = []
  const steps: [number,number][] = [[1,0],[0,1],[-1,0],[0,-1]]

  function dfs(r: number, c: number): boolean {
    vis[r][c] = true; path.push([r, c])
    if (r === size - 1 && c === size - 1) return true
    for (const [dr, dc] of shuffle(steps, rng)) {
      const nr = r + dr, nc = c + dc
      if (nr >= 0 && nr < size && nc >= 0 && nc < size && !vis[nr][nc])
        if (dfs(nr, nc)) return true
    }
    vis[r][c] = false; path.pop(); return false
  }
  dfs(0, 0)
  return path
}

function dirBetween(r1: number, c1: number, r2: number, c2: number): Dir {
  return r2 > r1 ? 'D' : r2 < r1 ? 'U' : c2 > c1 ? 'R' : 'L'
}

function wrongDir(correct: Dir, rng: () => number): Dir {
  const others = ALL_DIRS.filter(d => d !== correct)
  return others[Math.floor(rng() * 3)]
}

function buildLevel(levelIdx: number): Cell[][] {
  const { size, mp } = getLevelConfig(levelIdx)
  const rng  = makeRng(levelIdx * 73856 + 99991)
  const path = genPath(size, rng)

  const inner   = path.slice(1, -1)
  const numMut  = Math.max(1, Math.floor(inner.length * mp))
  const mutSet  = new Set(shuffle(inner, rng).slice(0, numMut).map(([r,c]) => `${r},${c}`))

  const grid: Cell[][] = Array.from({ length: size }, () =>
    Array.from({ length: size }, () => {
      const d = ALL_DIRS[Math.floor(rng() * 4)]
      return { dir: d, fixed: false, onPath: false, solDir: d, origDir: d }
    }),
  )

  for (let i = 0; i < path.length - 1; i++) {
    const [r, c] = path[i], [nr, nc] = path[i + 1]
    const sol    = dirBetween(r, c, nr, nc)
    const isMut  = i > 0 && mutSet.has(`${r},${c}`)
    const d      = isMut ? wrongDir(sol, rng) : sol
    grid[r][c]   = { dir: d, fixed: !isMut, onPath: true, solDir: sol, origDir: d }
  }

  if (path.length > 1) {
    const sol  = dirBetween(path[0][0], path[0][1], path[1][0], path[1][1])
    grid[0][0] = { dir: sol, fixed: true, onPath: true, solDir: sol, origDir: sol }
  }
  const [er, ec] = path[path.length - 1]
  grid[er][ec]   = { dir: 'R', fixed: true, onPath: true, solDir: 'R', origDir: 'R' }

  return grid
}

function traceGrid(grid: Cell[][]): { path: [number,number][]; ok: boolean } {
  const size = grid.length
  const vis  = new Set<string>()
  const path: [number,number][] = [[0,0]]
  vis.add('0,0')
  let r = 0, c = 0

  for (let step = 0; step < size * size * 2; step++) {
    if (r === size - 1 && c === size - 1) return { path, ok: true }
    const [dr, dc] = DELTA[grid[r][c].dir]
    const nr = r + dr, nc = c + dc
    if (nr < 0 || nr >= size || nc < 0 || nc >= size) return { path, ok: false }
    if (vis.has(`${nr},${nc}`)) { path.push([nr,nc]); return { path, ok: false } }
    r = nr; c = nc; vis.add(`${r},${c}`); path.push([r,c])
  }
  return { path, ok: false }
}

type Phase = 'idle' | 'playing' | 'win' | 'fail'

export default function ArrowPuzzleScreen() {
  const navigate = useNavigate()
  const { deviceId, name, avatar, addCoins, addGems, payEntry } = useUserStore()

  const [levelIdx, setLevelIdx]   = useState(0)
  const [grid, setGrid]           = useState<Cell[][]>(() => buildLevel(0))
  const [phase, setPhase]         = useState<Phase>('idle')
  const [traced, setTraced]       = useState<[number,number][]>([])
  const [animStep, setAnimStep]   = useState(-1)
  const [taps, setTaps]           = useState(0)
  const [hintPos, setHintPos]     = useState<[number,number] | null>(null)
  const [completed, setCompleted] = useState<Set<number>>(new Set())
  const [maxUnlocked, setMaxUnlocked] = useState(() => loadMax(STORE_KEY))
  const [showNoCoins, setShowNoCoins] = useState(false)
  const [showWinAd, setShowWinAd]     = useState(false)
  const [rewardCollected, setRewardCollected] = useState(false)
  const [burstCoins, setBurstCoins] = useState(0)
  const [burstGems, setBurstGems]   = useState(0)
  const [showBurst, setShowBurst]   = useState(false)
  const pendingPlay = useRef(false)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)

  const { size } = getLevelConfig(levelIdx)
  const info = getTierInfo(levelIdx)
  const CELL = Math.min(Math.floor((Math.min(360, window.innerWidth - 32)) / size), 70)

  useEffect(() => { saveMax(STORE_KEY, maxUnlocked) }, [maxUnlocked])

  function loadLevel(idx: number) {
    if (timer.current) clearTimeout(timer.current)
    const i = Math.max(0, idx)
    setLevelIdx(i); setGrid(buildLevel(i))
    setPhase('idle'); setTraced([]); setAnimStep(-1); setTaps(0); setHintPos(null)
    setRewardCollected(false)
  }

  function tapCell(r: number, c: number) {
    if (phase === 'playing' || phase === 'win') return
    if (grid[r][c].fixed) return
    sfx.arrowFlip()
    setGrid(prev => { const g = prev.map(row => [...row]); g[r][c] = { ...g[r][c], dir: ROTATE[g[r][c].dir] }; return g })
    setTaps(t => t + 1); setPhase('idle'); setTraced([]); setAnimStep(-1); setHintPos(null)
  }

  function play() {
    if (phase === 'playing') return
    if (!payEntry()) { pendingPlay.current = true; setShowNoCoins(true); return }
    doPlay()
  }

  function doPlay() {
    if (timer.current) clearTimeout(timer.current)
    const { path, ok } = traceGrid(grid)
    setTraced(path); setPhase('playing'); setAnimStep(0)
    let i = 0
    function step() {
      i++; setAnimStep(i)
      if (i < path.length - 1) { timer.current = setTimeout(step, 150) }
      else {
        timer.current = setTimeout(() => {
          setPhase(ok ? 'win' : 'fail')
          if (ok) {
            sfx.win()
            setCompleted(prev => new Set([...prev, levelIdx]))
            setMaxUnlocked(prev => { const nm = Math.max(prev, levelIdx + 1); saveMax(STORE_KEY, nm); return nm })
            addGems(info.tierId >= 3 ? 5 : 2)
            submitScore('arrowpuzzle', { deviceId, name, avatar, score: levelIdx + 1 })
          }
        }, 150)
      }
    }
    timer.current = setTimeout(step, 150)
  }

  function reset() {
    if (timer.current) clearTimeout(timer.current)
    setGrid(prev => prev.map(row => row.map(c => ({ ...c, dir: c.origDir }))))
    setPhase('idle'); setTraced([]); setAnimStep(-1); setHintPos(null)
  }

  function hint() {
    for (let r = 0; r < size; r++)
      for (let c = 0; c < size; c++) {
        const cell = grid[r][c]
        if (!cell.fixed && cell.onPath && cell.dir !== cell.solDir) {
          setHintPos([r, c])
          setTimeout(() => setHintPos(null), 2200)
          return
        }
      }
  }

  function collectReward(coins: number, gems: number) {
    sfx.coin()
    addCoins(coins); addGems(gems); setRewardCollected(true)
    setBurstCoins(coins); setBurstGems(gems); setShowBurst(true)
  }

  function cellState(r: number, c: number) {
    const traceIdx   = traced.findIndex(([tr, tc]) => tr === r && tc === c)
    const isAnimated = phase === 'playing' && traceIdx >= 0 && traceIdx <= animStep
    const isFail     = phase === 'fail'    && traceIdx === traced.length - 1 && traceIdx === animStep
    const isWin      = phase === 'win'     && traceIdx >= 0
    const isHint     = hintPos?.[0] === r && hintPos?.[1] === c
    return { isAnimated, isFail, isWin, isHint }
  }

  return (
    <div style={{ width:'100%', height:'100%', display:'flex', flexDirection:'column', background:'#080818', overflow:'hidden', position:'relative' }}>

      <GameHeader
        title="Arrows Go!"
        emoji="➡️"
        right={<span style={{ color:info.color, fontSize:10, fontWeight:700, background:`${info.color}22`, padding:'3px 8px', borderRadius:20 }}>{size}×{size}</span>}
      />

      <TierBar
        globalIdx={levelIdx} maxUnlocked={maxUnlocked}
        onPrev={() => loadLevel(levelIdx - 1)}
        onNext={() => loadLevel(levelIdx + 1)}
        extra={`${completed.size} solved · ${taps} taps`}
      />

      {/* Grid */}
      <div style={{ flex:1, display:'flex', alignItems:'center', justifyContent:'center', padding:'8px', overflow:'hidden' }}>
        <div style={{ display:'grid', gridTemplateColumns:`repeat(${size}, ${CELL}px)`, gap:3 }}>
          {grid.map((row, r) =>
            row.map((cell, c) => {
              const { isAnimated, isFail, isWin, isHint } = cellState(r, c)
              const isStart = r === 0 && c === 0
              const isEnd   = r === size - 1 && c === size - 1

              let bg         = cell.fixed ? '#1e1200' : '#0f0f2a'
              let border     = cell.fixed ? '#f59e0b66' : '#2a2a4a'
              let arrowColor = cell.fixed ? '#f59e0b' : '#e2e8f0'
              let shadow     = ''

              if (isStart)              { border = '#22c55e'; shadow = '0 0 10px #22c55e55' }
              if (isEnd)                { border = '#a855f7'; shadow = '0 0 10px #a855f755' }
              if (isAnimated && !isFail){ bg = '#063a3a'; border = '#06b6d4'; arrowColor = '#06b6d4'; shadow = '0 0 12px #06b6d477' }
              if (isWin)                { bg = '#063020'; border = '#22c55e'; arrowColor = '#22c55e'; shadow = '0 0 12px #22c55e77' }
              if (isFail)               { bg = '#3a0606'; border = '#ef4444'; arrowColor = '#ef4444'; shadow = '0 0 14px #ef444499' }
              if (isHint)               { bg = '#0a1a3a'; border = '#3b82f6'; shadow = '0 0 18px #3b82f6' }

              return (
                <button key={`${r}-${c}`} onClick={() => tapCell(r, c)} style={{
                  width:CELL, height:CELL, borderRadius:7,
                  background:bg, border:`2px solid ${border}`,
                  display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center',
                  cursor: cell.fixed ? 'default' : 'pointer',
                  boxShadow:shadow, transition:'all 0.12s', padding:0, position:'relative',
                }}>
                  {isEnd ? (
                    <span style={{ fontSize: CELL * 0.38 }}>🏁</span>
                  ) : (
                    <>
                      <span style={{ fontSize:CELL * 0.44, color:arrowColor, lineHeight:1, fontWeight:900 }}>
                        {isHint ? SYM[cell.solDir] : SYM[cell.dir]}
                      </span>
                      {isHint && <span style={{ position:'absolute', bottom:2, fontSize:7, color:'#3b82f6', fontWeight:800 }}>HINT</span>}
                    </>
                  )}
                  {cell.fixed && !isStart && !isEnd && (
                    <span style={{ position:'absolute', top:1, right:2, fontSize:7, color:'#f59e0b88' }}>🔒</span>
                  )}
                  {isStart && <span style={{ position:'absolute', top:1, left:3, fontSize:7, color:'#22c55e', fontWeight:800 }}>S</span>}
                </button>
              )
            })
          )}
        </div>
      </div>

      {/* Status */}
      <div style={{ textAlign:'center', padding:'4px 14px', flexShrink:0, minHeight:22 }}>
        {phase === 'idle'    && <span style={{ color:'#4b5563', fontSize:12 }}>Tap arrows to rotate · {ENTRY_COST}🪙 to Play Path</span>}
        {phase === 'playing' && <span style={{ color:'#06b6d4', fontSize:12 }}>Following path…</span>}
        {phase === 'win'     && <span style={{ color:info.color, fontSize:13, fontWeight:700 }}>🎉 {info.name} L{info.levelInTier} solved in {taps} taps!</span>}
        {phase === 'fail'    && <span style={{ color:'#ef4444', fontSize:12, fontWeight:700 }}>❌ Path went wrong — fix arrows and try again!</span>}
      </div>

      {/* Action bar */}
      <div style={{ display:'flex', gap:8, padding:'10px 14px', background:'#0a0a1e', borderTop:'1px solid #1a1a30', flexShrink:0 }}>
        <button onClick={reset} style={{
          flex:1, padding:'10px 0', borderRadius:10, fontSize:12, fontWeight:700,
          background:'#1a1a2e', border:'1px solid #2a2a4a', color:'#9ca3af', cursor:'pointer',
        }}>↺ RESET</button>

        <button onClick={hint} style={{
          flex:1, padding:'10px 0', borderRadius:10, fontSize:12, fontWeight:700,
          background:'#0a1a3a', border:'1px solid #3b82f644', color:'#3b82f6', cursor:'pointer',
        }}>💡 HINT</button>

        {phase === 'win' ? (
          <button onClick={() => loadLevel(levelIdx + 1)} style={{
            flex:2, padding:'10px 0', borderRadius:10, fontSize:13, fontWeight:900,
            background:`linear-gradient(135deg,${info.color},#7c3aed)`, border:'none', color:'#fff', cursor:'pointer',
          }}>NEXT LEVEL {levelIdx + 2} →</button>
        ) : (
          <button onClick={play} disabled={phase === 'playing'} style={{
            flex:2, padding:'10px 0', borderRadius:10, fontSize:13, fontWeight:900,
            background: phase === 'playing' ? '#1a1a2e' : 'linear-gradient(135deg,#06b6d4,#0284c7)',
            border:'none', color: phase === 'playing' ? '#4b5563' : '#fff',
            cursor: phase === 'playing' ? 'default' : 'pointer',
          }}>▶ PLAY ({ENTRY_COST}🪙)</button>
        )}
      </div>

      {phase === 'win' && <Confetti />}
      {showBurst && <CoinBurst coins={burstCoins} gems={burstGems} onDone={() => setShowBurst(false)} />}

      {/* Win reward overlay */}
      {phase === 'win' && (
        <div style={{ position:'absolute', inset:0, zIndex:50, background:'#000000aa', display:'flex', alignItems:'center', justifyContent:'center' }}>
          <div style={{ background:'#1e1b4b', borderRadius:24, padding:28, textAlign:'center', border:`1px solid ${info.color}`, width:270 }}>
            <div style={{ fontSize:52 }}>🎉</div>
            <div style={{ color:'#fff', fontWeight:900, fontSize:20, marginTop:6 }}>Solved!</div>
            <div style={{ color:info.color, fontWeight:700, fontSize:13, marginTop:3 }}>{info.name} · Level {info.levelInTier}</div>
            <div style={{ color:'#9ca3af', fontSize:12, marginTop:2, marginBottom:16 }}>{taps} taps used</div>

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
              <button onClick={() => { setPhase('idle'); reset() }} style={{ flex:1, padding:'10px 0', borderRadius:12, background:'#ffffff10', border:'none', color:'#fff', fontWeight:700, fontSize:12, cursor:'pointer' }}>↺ Retry</button>
              <button onClick={() => loadLevel(levelIdx + 1)} style={{ flex:2, padding:'10px 0', borderRadius:12, background:`linear-gradient(135deg,${info.color},#7c3aed)`, border:'none', color:'#fff', fontWeight:900, fontSize:13, cursor:'pointer' }}>Next →</button>
            </div>
            <button onClick={() => navigate('/dashboard')} style={{ width:'100%', marginTop:8, padding:'9px 0', borderRadius:12, background:'#ffffff08', border:'none', color:'#6b7280', fontWeight:600, fontSize:12, cursor:'pointer' }}>🏠 Home</button>
          </div>
        </div>
      )}

      {/* No coins overlay */}
      {showNoCoins && (
        <div style={{ position:'absolute', inset:0, zIndex:60, background:'#000000bb', display:'flex', alignItems:'center', justifyContent:'center' }}>
          <div style={{ background:'#1e1b4b', borderRadius:24, padding:28, textAlign:'center', border:'1px solid #ef4444', width:270 }}>
            <div style={{ fontSize:52 }}>😔</div>
            <div style={{ color:'#ef4444', fontWeight:900, fontSize:18, marginTop:8 }}>Not Enough Coins!</div>
            <div style={{ color:'#9ca3af', fontSize:13, marginTop:6, marginBottom:20 }}>You need {ENTRY_COST}🪙 + {ENTRY_GEMS}💎 to play the path.</div>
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
            if (showNoCoins) { setShowNoCoins(false); if (payEntry()) doPlay() }
          }}
          onClose={() => setShowWinAd(false)}
        />
      )}
    </div>
  )
}
