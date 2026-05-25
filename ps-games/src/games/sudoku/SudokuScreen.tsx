import { useState, useEffect, useRef } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useUserStore } from '../../store/userStore'
import { submitScore } from '../../firebase/leaderboardService'
import GameHeader from '../../components/GameHeader'
import TierBar from '../../components/TierBar'
import AdModal from '../../components/AdModal'
import Confetti from '../../components/Confetti'
import CoinBurst from '../../components/CoinBurst'
import { getTierInfo, getDifficultyFactor, lerp, loadMax, saveMax } from '../../utils/levelSystem'
import { ENTRY_COST, ENTRY_GEMS, WIN_COINS, WIN_GEMS, WIN_AD_COINS, WIN_AD_GEMS } from '../../utils/economy'
import { sfx } from '../../utils/sounds'

// ─── Sudoku generator ─────────────────────────────────────────────────────────

function makeRng(seed: number) {
  let s = (seed ^ 0xdeadbeef) >>> 0
  return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296 }
}

function shuffle<T>(a: T[], rng: () => number) {
  const arr = [...a]
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]]
  }
  return arr
}

function isValid(board: number[][], r: number, c: number, n: number, size: number, boxRows: number, boxCols: number) {
  for (let i = 0; i < size; i++) if (board[r][i] === n || board[i][c] === n) return false
  const br = Math.floor(r / boxRows) * boxRows
  const bc = Math.floor(c / boxCols) * boxCols
  for (let i = 0; i < boxRows; i++) for (let j = 0; j < boxCols; j++) if (board[br+i][bc+j] === n) return false
  return true
}

function solveSudoku(board: number[][], size: number, boxRows: number, boxCols: number): boolean {
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (board[r][c] !== 0) continue
      for (let n = 1; n <= size; n++) {
        if (isValid(board, r, c, n, size, boxRows, boxCols)) {
          board[r][c] = n
          if (solveSudoku(board, size, boxRows, boxCols)) return true
          board[r][c] = 0
        }
      }
      return false
    }
  }
  return true
}

function generatePuzzle(size: number, boxRows: number, boxCols: number, clues: number, seed: number) {
  const rng = makeRng(seed)
  const board: number[][] = Array.from({ length: size }, () => Array(size).fill(0))

  if (boxRows === boxCols) {
    // Square boxes (9×9): fill diagonal boxes independently — they share no rows/cols
    const box = boxRows
    for (let b = 0; b < size; b += box) {
      const nums = shuffle(Array.from({ length: size }, (_, i) => i + 1), rng)
      let k = 0
      for (let r = b; r < b + box; r++) for (let c = b; c < b + box; c++) board[r][c] = nums[k++]
    }
  } else {
    // Non-square boxes (6×6 with 2×3): fill two non-overlapping corner boxes then solve.
    // Top-left and bottom-right boxes share no rows or columns so can be seeded independently.
    const nums0 = shuffle(Array.from({ length: size }, (_, i) => i + 1), rng)
    const nums1 = shuffle(Array.from({ length: size }, (_, i) => i + 1), rng)
    let k = 0
    for (let r = 0; r < boxRows; r++) for (let c = 0; c < boxCols; c++) board[r][c] = nums0[k++]
    k = 0
    for (let r = size - boxRows; r < size; r++) for (let c = size - boxCols; c < size; c++) board[r][c] = nums1[k++]
  }

  solveSudoku(board, size, boxRows, boxCols)
  const solution = board.map(row => [...row])
  const cells: [number, number][] = []
  for (let r = 0; r < size; r++) for (let c = 0; c < size; c++) cells.push([r, c])
  const toRemove = shuffle(cells, rng).slice(0, size * size - clues)
  const puzzle = board.map(row => [...row])
  for (const [r, c] of toRemove) puzzle[r][c] = 0
  return { puzzle, solution }
}

// ─── Config ───────────────────────────────────────────────────────────────────

type Variant = { size: number; boxRows: number; boxCols: number; label: string; gameId: string; minClues: number; maxClues: number }

const VARIANTS: Record<string, Variant> = {
  mini: { size:6, boxRows:2, boxCols:3, label:'Mini Sudoku', gameId:'sudoku-mini', minClues:10, maxClues:24 },
  full: { size:9, boxRows:3, boxCols:3, label:'Full Sudoku', gameId:'sudoku-full', minClues:22, maxClues:55 },
}

// ─── Component ────────────────────────────────────────────────────────────────

export default function SudokuScreen() {
  const navigate = useNavigate()
  const { variant = 'mini' } = useParams<{ variant: string }>()
  const cfg = VARIANTS[variant] ?? VARIANTS.mini
  const STORE_KEY = `pj_sudoku_${variant}_max`

  const { deviceId, name, avatar, addCoins, addGems, payEntry } = useUserStore()

  const [globalIdx, setGlobalIdx]             = useState(0)
  const [maxUnlocked, setMaxUnlocked]         = useState(() => loadMax(STORE_KEY))
  const [puzzle, setPuzzle]                   = useState<number[][]>([])
  const [solution, setSol]                    = useState<number[][]>([])
  const [board, setBoard]                     = useState<number[][]>([])
  const [fixed, setFixed]                     = useState<boolean[][]>([])
  const [sel, setSel]                         = useState<[number,number] | null>(null)
  const [errors, setErrors]                   = useState<Set<string>>(new Set())
  const [won, setWon]                         = useState(false)
  const [startT, setStartT]                   = useState(Date.now())
  const [elapsed, setElapsed]                 = useState(0)
  const [showNoCoins, setShowNoCoins]         = useState(false)
  const [showWinAd, setShowWinAd]             = useState(false)
  const [rewardCollected, setRewardCollected] = useState(false)
  const [burstCoins, setBurstCoins]           = useState(0)
  const [burstGems, setBurstGems]             = useState(0)
  const [showBurst, setShowBurst]             = useState(false)
  const pendingIdx = useRef(0)

  function cluesForIdx(idx: number) {
    const info   = getTierInfo(idx)
    const factor = getDifficultyFactor(info)
    return Math.max(cfg.minClues, lerp(cfg.maxClues, cfg.minClues, factor))
  }

  function innerLoad(idx: number) {
    const clues = cluesForIdx(idx)
    const seed  = idx * 91273 + 7
    const { puzzle: p, solution: s } = generatePuzzle(cfg.size, cfg.boxRows, cfg.boxCols, clues, seed)
    setPuzzle(p); setSol(s)
    setBoard(p.map(r => [...r]))
    setFixed(p.map(r => r.map(v => v !== 0)))
    setSel(null); setErrors(new Set()); setWon(false)
    setRewardCollected(false); setStartT(Date.now()); setElapsed(0)
    setGlobalIdx(idx)
  }

  function loadPuzzle(idx: number) {
    pendingIdx.current = idx
    if (!payEntry()) { setShowNoCoins(true); return }
    innerLoad(idx)
  }

  useEffect(() => { loadPuzzle(globalIdx) }, [variant])

  useEffect(() => {
    if (won) return
    const t = setInterval(() => setElapsed(Math.floor((Date.now() - startT) / 1000)), 1000)
    return () => clearInterval(t)
  }, [startT, won])

  function place(n: number) {
    if (!sel || won) return
    const [r, c] = sel
    if (fixed[r][c]) return
    const nb = board.map(row => [...row])
    nb[r][c] = n
    setBoard(nb)
    const ne = new Set(errors)
    const key = `${r},${c}`
    if (n !== 0 && n !== solution[r][c]) { ne.add(key); sfx.placeError() }
    else { ne.delete(key); if (n !== 0) sfx.place() }
    setErrors(ne)
    if (ne.size === 0 && nb.every((row, ri) => row.every((v, ci) => v === solution[ri][ci]))) {
      setWon(true)
      sfx.win()
      submitScore(cfg.gameId, { deviceId, name, avatar, score: globalIdx + 1 })
      const nm = Math.max(maxUnlocked, globalIdx + 1)
      setMaxUnlocked(nm); saveMax(STORE_KEY, nm)
    }
  }

  function collectReward(coins: number, gems: number) {
    sfx.coin()
    addCoins(coins); addGems(gems); setRewardCollected(true)
    setBurstCoins(coins); setBurstGems(gems); setShowBurst(true)
  }

  const fmt  = (s: number) => `${String(Math.floor(s/60)).padStart(2,'0')}:${String(s%60).padStart(2,'0')}`
  const CELL = cfg.size === 9
    ? Math.min(36, Math.floor((Math.min(380, window.innerWidth) - 32) / cfg.size))
    : Math.min(48, Math.floor((Math.min(380, window.innerWidth) - 32) / cfg.size))
  const info  = getTierInfo(globalIdx)
  const thick = `2px solid ${info.color}55`
  const thin  = '1px solid #ffffff12'

  return (
    <div style={{ width:'100%', height:'100%', display:'flex', flexDirection:'column', background:'linear-gradient(160deg,#0f0a2e,#1a1040)', overflow:'hidden' }}>

      <GameHeader
        title={cfg.label}
        emoji={variant === 'full' ? '🧩' : '🔢'}
        right={<span style={{ color:'#fbbf24', fontWeight:700, fontSize:13 }}>{fmt(elapsed)}</span>}
      />

      <TierBar
        globalIdx={globalIdx}
        maxUnlocked={maxUnlocked}
        onPrev={() => loadPuzzle(globalIdx - 1)}
        onNext={() => loadPuzzle(globalIdx + 1)}
      />

      {/* Grid */}
      <div style={{ flex:1, display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center', gap:14, padding:10, overflow:'hidden' }}>
        <div style={{ border:`2px solid ${info.color}66`, borderRadius:10, overflow:'hidden', boxShadow:`0 0 30px ${info.color}18` }}>
          {puzzle.map((row, r) => (
            <div key={r} style={{ display:'flex', borderBottom: r === cfg.size - 1 ? 'none' : (r+1) % cfg.boxRows === 0 ? thick : thin }}>
              {row.map((_, c) => {
                const val     = board[r]?.[c] ?? 0
                const isFixed = fixed[r]?.[c] ?? false
                const isSel   = sel?.[0] === r && sel?.[1] === c
                const isErr   = errors.has(`${r},${c}`)
                const sameNum = sel && board[sel[0]][sel[1]] !== 0 && board[sel[0]][sel[1]] === val && !(sel[0]===r && sel[1]===c)
                return (
                  <div key={c} onClick={() => !isFixed && setSel([r, c])} style={{
                    width:CELL, height:CELL, boxSizing:'border-box',
                    borderRight: c === cfg.size-1 ? 'none' : (c+1) % cfg.boxCols === 0 ? thick : thin,
                    background: isSel ? `${info.color}33` : isErr ? '#ef444422' : sameNum ? `${info.color}14` : '#ffffff05',
                    display:'flex', alignItems:'center', justifyContent:'center',
                    cursor: isFixed ? 'default' : 'pointer', transition:'background 0.15s',
                    fontSize:CELL*0.42, fontWeight: isFixed ? 900 : 700,
                    color: isFixed ? '#e0e7ff' : isErr ? '#ef4444' : info.color,
                  }}>
                    {val !== 0 ? val : ''}
                  </div>
                )
              })}
            </div>
          ))}
        </div>

        {/* Number pad */}
        <div style={{ display:'flex', gap:7, flexWrap:'wrap', justifyContent:'center' }}>
          {Array.from({ length: cfg.size }, (_, i) => i+1).map(n => (
            <button key={n} onClick={() => place(n)} style={{
              width:42, height:42, borderRadius:10, border:`1px solid ${info.color}66`,
              background:`${info.color}18`, color:'#e0e7ff', fontWeight:900, fontSize:17, cursor:'pointer',
            }}>{n}</button>
          ))}
          <button onClick={() => place(0)} style={{
            width:42, height:42, borderRadius:10, border:'1px solid #374151',
            background:'#ffffff08', color:'#6b7280', fontWeight:700, fontSize:13, cursor:'pointer',
          }}>✕</button>
        </div>

        <button onClick={() => loadPuzzle(globalIdx)} style={{
          padding:'9px 22px', borderRadius:12, border:'1px solid #374151',
          background:'#ffffff08', color:'#9ca3af', fontWeight:700, fontSize:12, cursor:'pointer',
        }}>↺ Restart (−{ENTRY_COST}🪙)</button>
      </div>

      {/* Confetti on win */}
      {won && <Confetti />}

      {/* Coin/gem burst on collect */}
      {showBurst && <CoinBurst coins={burstCoins} gems={burstGems} onDone={() => setShowBurst(false)} />}

      {/* Win overlay */}
      {won && (
        <div style={{ position:'absolute', inset:0, zIndex:50, background:'#000000aa', display:'flex', alignItems:'center', justifyContent:'center' }}>
          <div className="anim-winBurst" style={{ background:'#1e1b4b', borderRadius:24, padding:28, textAlign:'center', border:`1px solid ${info.color}`, width:270 }}>
            <div className="anim-starSpin" style={{ fontSize:52 }}>🎉</div>
            <div style={{ color:'#fff', fontWeight:900, fontSize:20, marginTop:6 }}>Solved!</div>
            <div style={{ color:info.color, fontWeight:700, fontSize:13, marginTop:3 }}>{info.name} · Level {info.levelInTier}</div>
            <div style={{ color:'#9ca3af', fontSize:12, marginTop:2, marginBottom:16 }}>Time: {fmt(elapsed)}</div>

            {!rewardCollected ? (
              <div style={{ display:'flex', flexDirection:'column', gap:8, marginBottom:14 }}>
                <button onClick={() => { setShowWinAd(true) }} style={{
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
              <button onClick={() => loadPuzzle(globalIdx)} style={{ flex:1, padding:'10px 0', borderRadius:12, background:'#ffffff10', border:'none', color:'#fff', fontWeight:700, fontSize:12, cursor:'pointer' }}>↺ Retry</button>
              <button onClick={() => loadPuzzle(globalIdx + 1)} style={{ flex:2, padding:'10px 0', borderRadius:12, background:`linear-gradient(135deg,${info.color},#7c3aed)`, border:'none', color:'#fff', fontWeight:900, fontSize:13, cursor:'pointer' }}>Next →</button>
            </div>
            <button onClick={() => navigate('/dashboard')} style={{ width:'100%', marginTop:8, padding:'9px 0', borderRadius:12, background:'#ffffff08', border:'none', color:'#6b7280', fontWeight:600, fontSize:12, cursor:'pointer' }}>🏠 Home</button>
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

      {/* Ad modal (win 5X or no-coins rescue) */}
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
