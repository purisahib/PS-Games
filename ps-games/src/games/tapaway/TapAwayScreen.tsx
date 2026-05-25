import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'

// ─── Types ────────────────────────────────────────────────────────────────────

type Dir     = 'R' | 'D' | 'L' | 'U'
type WK      = 'N' | 'S' | 'E' | 'W'
type WallSet = { N: boolean; S: boolean; E: boolean; W: boolean }

const DELTA: Record<Dir, [number, number]> = { R:[0,1],  D:[1,0],  L:[0,-1], U:[-1,0] }
const SYM:   Record<Dir, string>           = { R:'→',   D:'↓',   L:'←',   U:'↑' }
const DIRS:  Dir[]                         = ['R','D','L','U']
const CLR:   Record<Dir, string>           = { R:'#06b6d4', L:'#f59e0b', U:'#22c55e', D:'#ec4899' }
const D2W:   Record<Dir, WK>              = { U:'N', D:'S', R:'E', L:'W' }
const OPP:   Record<WK, WK>              = { N:'S', S:'N', E:'W', W:'E' }

// ─── RNG ─────────────────────────────────────────────────────────────────────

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

// ─── Maze generation (DFS recursive backtracker) ──────────────────────────────

function genMaze(size: number, rng: () => number): WallSet[][] {
  const walls: WallSet[][] = Array.from({ length: size }, () =>
    Array.from({ length: size }, () => ({ N: true, S: true, E: true, W: true }))
  )
  const visited = Array.from({ length: size }, () => Array(size).fill(false))
  const steps: [number, number, WK][] = [[-1, 0, 'N'], [1, 0, 'S'], [0, 1, 'E'], [0, -1, 'W']]

  function dfs(r: number, c: number) {
    visited[r][c] = true
    for (const [dr, dc, wk] of shuffle(steps, rng)) {
      const nr = r + dr, nc = c + dc
      if (nr >= 0 && nr < size && nc >= 0 && nc < size && !visited[nr][nc]) {
        walls[r][c][wk] = false
        walls[nr][nc][OPP[wk]] = false
        dfs(nr, nc)
      }
    }
  }
  dfs(Math.floor(rng() * size), Math.floor(rng() * size))
  return walls
}

// ─── Game logic ───────────────────────────────────────────────────────────────

// Arrow can exit if its path (following maze corridors) reaches the grid boundary
function canExit(walls: WallSet[][], arrows: (Dir | null)[][], size: number, r: number, c: number): boolean {
  const d = arrows[r][c]
  if (!d) return false
  const wk = D2W[d]
  const [dr, dc] = DELTA[d]
  let cr = r, cc = c

  while (true) {
    if (walls[cr][cc][wk]) return false                                 // maze wall blocks
    const nr = cr + dr, nc = cc + dc
    if (nr < 0 || nr >= size || nc < 0 || nc >= size) return true      // exits grid ✓
    if (arrows[nr][nc] !== null) return false                           // another arrow blocks
    cr = nr; cc = nc
  }
}

function isSolvable(walls: WallSet[][], arrows: (Dir | null)[][], size: number): boolean {
  const a = arrows.map(row => [...row])
  let changed = true
  while (changed) {
    changed = false
    for (let r = 0; r < size; r++)
      for (let c = 0; c < size; c++)
        if (a[r][c] && canExit(walls, a, size, r, c)) { a[r][c] = null; changed = true }
  }
  return a.every(row => row.every(v => v === null))
}

// Only place arrows in directions that aren't immediately blocked by a wall
function validDirs(walls: WallSet[][], r: number, c: number, size: number): Dir[] {
  return DIRS.filter(d => {
    const [dr, dc] = DELTA[d]
    const nr = r + dr, nc = c + dc
    if (nr < 0 || nr >= size || nc < 0 || nc >= size) return true  // boundary exit always ok
    return !walls[r][c][D2W[d]]                                      // open passage
  })
}

// ─── Level config (unlimited) ─────────────────────────────────────────────────

function getLvlCfg(idx: number): { size: number; count: number } {
  if (idx < 5)  return { size: 5, count: 5  + idx }
  if (idx < 12) return { size: 6, count: 10 + (idx - 5) }
  if (idx < 22) return { size: 7, count: 16 + (idx - 12) }
  return         { size: 8, count: Math.min(26 + (idx - 22), 42) }
}

function genLevel(levelIdx: number): { walls: WallSet[][]; arrows: (Dir | null)[][]; size: number } {
  const { size, count } = getLvlCfg(levelIdx)
  const rng   = makeRng(levelIdx * 73856 + 99991)
  const walls  = genMaze(size, rng)
  const cells: [number, number][] = []
  for (let r = 0; r < size; r++) for (let c = 0; c < size; c++) cells.push([r, c])

  for (let attempt = 0; attempt < 400; attempt++) {
    const rng2   = makeRng(levelIdx * 91273 + attempt * 37591 + 7)
    const arrows: (Dir | null)[][] = Array.from({ length: size }, () => Array(size).fill(null))
    for (const [r, c] of shuffle(cells, rng2).slice(0, count)) {
      const vd = validDirs(walls, r, c, size)
      arrows[r][c] = vd[Math.floor(rng2() * vd.length)]
    }
    if (isSolvable(walls, arrows, size)) return { walls, arrows, size }
  }

  // Fallback: border arrows pointing outward (always solvable)
  const arrows: (Dir | null)[][] = Array.from({ length: size }, () => Array(size).fill(null))
  for (let c = 0; c < size; c++) { arrows[0][c] = 'U'; arrows[size - 1][c] = 'D' }
  for (let r = 1; r < size - 1; r++) { arrows[r][0] = 'L'; arrows[r][size - 1] = 'R' }
  return { walls, arrows, size }
}

// ─── Component ────────────────────────────────────────────────────────────────

type Phase = 'playing' | 'win' | 'fail'
const STORAGE = 'tapaway_done'

// Wall visual constants
const WALL_W = 4   // wall thickness px
const WALL_CLR = '#2a2a50'

export default function TapAwayScreen() {
  const navigate = useNavigate()
  const [levelIdx, setLevelIdx]   = useState(0)
  const [level, setLevel]         = useState(() => genLevel(0))
  const [arrows, setArrows]       = useState<(Dir | null)[][]>(() => genLevel(0).arrows)
  const [flying, setFlying]       = useState<Set<string>>(new Set())
  const [wrong, setWrong]         = useState<Set<string>>(new Set())
  const [lives, setLives]         = useState(3)
  const [phase, setPhase]         = useState<Phase>('playing')
  const [moves, setMoves]         = useState(0)
  const [showHint, setShowHint]   = useState(false)
  const [completed, setCompleted] = useState<Set<number>>(() => {
    try { return new Set(JSON.parse(localStorage.getItem(STORAGE) || '[]')) } catch { return new Set() }
  })

  const { size, walls } = level
  const CELL = Math.min(Math.floor((Math.min(380, window.innerWidth) - 32) / size), 64)
  const { count: initCount } = getLvlCfg(levelIdx)
  const remaining = arrows.flat().filter(Boolean).length

  // Tappable cells for hint
  const tappable = new Set<string>()
  if (phase === 'playing') {
    for (let r = 0; r < size; r++)
      for (let c = 0; c < size; c++)
        if (arrows[r][c] && !flying.has(`${r},${c}`) && canExit(walls, arrows, size, r, c))
          tappable.add(`${r},${c}`)
  }

  // Win detection
  useEffect(() => {
    if (phase !== 'playing') return
    if (remaining === 0 && flying.size === 0) {
      setPhase('win')
      const ns = new Set([...completed, levelIdx])
      setCompleted(ns)
      try { localStorage.setItem(STORAGE, JSON.stringify([...ns])) } catch {}
    }
  }, [arrows, flying])

  function loadLevel(idx: number) {
    const i = Math.max(0, idx)
    const lv = genLevel(i)
    setLevelIdx(i); setLevel(lv); setArrows(lv.arrows.map(row => [...row]))
    setFlying(new Set()); setWrong(new Set())
    setLives(3); setPhase('playing'); setMoves(0); setShowHint(false)
  }

  function tapCell(r: number, c: number) {
    if (phase !== 'playing') return
    const key = `${r},${c}`
    if (!arrows[r][c] || flying.has(key)) return

    if (canExit(walls, arrows, size, r, c)) {
      setFlying(prev => new Set([...prev, key]))
      setMoves(m => m + 1); setShowHint(false)
      setTimeout(() => {
        setArrows(prev => { const a = prev.map(row => [...row]); a[r][c] = null; return a })
        setFlying(prev => { const n = new Set(prev); n.delete(key); return n })
      }, 320)
    } else {
      setWrong(prev => new Set([...prev, key]))
      setMoves(m => m + 1)
      setTimeout(() => setWrong(prev => { const n = new Set(prev); n.delete(key); return n }), 500)
      setLives(prev => { const nl = prev - 1; if (nl <= 0) setTimeout(() => setPhase('fail'), 300); return nl })
    }
  }

  const pct = initCount > 0 ? Math.round(((initCount - remaining) / initCount) * 100) : 0
  const diffLabel = levelIdx < 5 ? 'Easy' : levelIdx < 12 ? 'Normal' : levelIdx < 22 ? 'Hard' : 'Expert'
  const diffColor = levelIdx < 5 ? '#22c55e' : levelIdx < 12 ? '#f59e0b' : levelIdx < 22 ? '#ef4444' : '#a855f7'

  // Border style helpers
  function wb(has: boolean) { return has ? `${WALL_W}px solid ${WALL_CLR}` : `1px solid #16162a` }

  return (
    <div style={{ width:'100%', height:'100%', display:'flex', flexDirection:'column', background:'#080818', overflow:'hidden' }}>

      <style>{`
        @keyframes ta-shake { 0%,100%{transform:translateX(0)} 20%,60%{transform:translateX(-8px)} 40%,80%{transform:translateX(8px)} }
        @keyframes ta-hint  { 0%,100%{opacity:1} 50%{opacity:0.4} }
      `}</style>

      {/* Top bar */}
      <div style={{ display:'flex', alignItems:'center', gap:10, padding:'10px 14px', borderBottom:'1px solid #1a1a30', background:'#0a0a1e', flexShrink:0 }}>
        <button onClick={() => navigate('/dashboard')} style={{ background:'none', border:'none', color:'#a855f7', fontSize:20, cursor:'pointer', padding:0 }}>‹</button>
        <div>
          <div style={{ color:'#fff', fontWeight:800, fontSize:15 }}>↗ Tap Away Arrows</div>
          <div style={{ color:'#6b7280', fontSize:10 }}>Clear path hoga toh arrow exit karega</div>
        </div>
        <div style={{ marginLeft:'auto', display:'flex', flexDirection:'column', alignItems:'flex-end', gap:4 }}>
          <span style={{ color:diffColor, fontSize:10, fontWeight:700, background:`${diffColor}22`, padding:'2px 8px', borderRadius:20, border:`1px solid ${diffColor}44` }}>{diffLabel}</span>
          <span style={{ color:'#6b7280', fontSize:9 }}>{size}×{size} maze</span>
        </div>
      </div>

      {/* Level + lives */}
      <div style={{ display:'flex', alignItems:'center', gap:10, padding:'8px 14px', background:'#0a0a1e', flexShrink:0 }}>
        <button onClick={() => levelIdx > 0 && loadLevel(levelIdx-1)} disabled={levelIdx===0}
          style={{ background:'none', border:'none', color:levelIdx>0?'#9ca3af':'#2a2a4a', fontSize:22, cursor:levelIdx>0?'pointer':'default', padding:0 }}>‹</button>
        <div style={{ flex:1, textAlign:'center' }}>
          <div style={{ color:'#fff', fontWeight:900, fontSize:18 }}>Level {levelIdx+1}</div>
          <div style={{ color:'#4b5563', fontSize:9 }}>{remaining} arrows remaining · {moves} taps</div>
        </div>
        <div style={{ display:'flex', gap:5 }}>
          {[0,1,2].map(i => <span key={i} style={{ fontSize:17, opacity:i<lives?1:0.15, transition:'opacity 0.3s' }}>❤️</span>)}
        </div>
        <button onClick={() => loadLevel(levelIdx+1)}
          style={{ background:'none', border:'none', color:'#9ca3af', fontSize:22, cursor:'pointer', padding:0 }}>›</button>
      </div>

      {/* Progress bar */}
      <div style={{ height:3, background:'#1a1a2e', flexShrink:0 }}>
        <div style={{ height:'100%', width:`${pct}%`, background:`linear-gradient(90deg,#a855f7,#06b6d4)`, transition:'width 0.35s', borderRadius:4 }} />
      </div>

      {/* MAZE GRID */}
      <div style={{ flex:1, display:'flex', alignItems:'center', justifyContent:'center', padding:12, overflow:'hidden' }}>
        <div style={{
          display:'grid', gridTemplateColumns:`repeat(${size}, ${CELL}px)`,
          border:`${WALL_W}px solid ${WALL_CLR}`, borderRadius:10,
          background:'#0d0d22', overflow:'hidden',
          boxShadow:'0 0 30px #a855f722',
        }}>
          {Array.from({ length: size }, (_, r) =>
            Array.from({ length: size }, (_, c) => {
              const key = `${r},${c}`
              const dir = arrows[r][c]
              const isFlying  = flying.has(key)
              const isWrong   = wrong.has(key)
              const isHinted  = showHint && tappable.has(key)
              const color     = dir ? CLR[dir] : 'transparent'
              const w         = walls[r][c]

              // fly transform
              const flyStyle = dir && isFlying ? {
                transform: dir === 'R' ? 'translateX(180px) scale(0.1)' :
                           dir === 'L' ? 'translateX(-180px) scale(0.1)' :
                           dir === 'U' ? 'translateY(-180px) scale(0.1)' :
                                         'translateY(180px) scale(0.1)',
                opacity: 0,
                transition: 'transform 0.30s ease-out, opacity 0.30s',
              } : {
                transform: 'scale(1)', opacity: 1,
                transition: 'transform 0.12s, opacity 0.12s',
              }

              return (
                <div
                  key={key}
                  onClick={() => dir && tapCell(r, c)}
                  style={{
                    width: CELL, height: CELL,
                    boxSizing: 'border-box',
                    background: isWrong ? '#2a0810' : isHinted ? `${color}14` : '#0d0d22',
                    // Only right and bottom borders to avoid double-border
                    borderRight:  c < size-1 ? wb(w.E) : 'none',
                    borderBottom: r < size-1 ? wb(w.S) : 'none',
                    display:'flex', alignItems:'center', justifyContent:'center',
                    cursor: dir ? 'pointer' : 'default',
                    position:'relative', overflow:'hidden',
                    animation: isWrong ? 'ta-shake 0.45s ease' : 'none',
                    transition: 'background 0.2s',
                  }}
                >
                  {dir && (
                    <span style={{
                      fontSize: CELL * 0.44, fontWeight: 900, lineHeight: 1,
                      color: isWrong ? '#ef4444' : color,
                      display: 'block',
                      ...flyStyle,
                    }}>
                      {SYM[dir]}
                    </span>
                  )}
                  {/* Hint glow ring */}
                  {isHinted && (
                    <div style={{
                      position:'absolute', inset: 3, borderRadius: 6,
                      border: `2px solid ${color}`,
                      animation: 'ta-hint 1s ease infinite',
                      pointerEvents: 'none',
                    }} />
                  )}
                </div>
              )
            })
          )}
        </div>
      </div>

      {/* Legend */}
      <div style={{ display:'flex', gap:12, justifyContent:'center', padding:'4px 14px', flexShrink:0 }}>
        {(DIRS).map(d => (
          <div key={d} style={{ display:'flex', alignItems:'center', gap:3 }}>
            <span style={{ fontSize:13, color:CLR[d], fontWeight:900 }}>{SYM[d]}</span>
            <span style={{ color:'#3a3a5a', fontSize:8 }}>{d==='R'?'Right':d==='L'?'Left':d==='U'?'Up':'Down'}</span>
          </div>
        ))}
        <div style={{ display:'flex', alignItems:'center', gap:3 }}>
          <div style={{ width:12, height:3, background:WALL_CLR, borderRadius:2 }} />
          <span style={{ color:'#3a3a5a', fontSize:8 }}>Wall</span>
        </div>
      </div>

      {/* Action bar */}
      <div style={{ display:'flex', gap:8, padding:'10px 14px', background:'#0a0a1e', borderTop:'1px solid #1a1a30', flexShrink:0 }}>
        <button onClick={() => loadLevel(levelIdx)} style={{
          flex:1, padding:'10px 0', borderRadius:10, fontSize:12, fontWeight:700,
          background:'#1a1a2e', border:'1px solid #2a2a4a', color:'#9ca3af', cursor:'pointer',
        }}>↺ RESTART</button>

        <button onClick={() => setShowHint(h => !h)} style={{
          flex:1, padding:'10px 0', borderRadius:10, fontSize:12, fontWeight:700,
          background: showHint ? '#1a0a3a' : '#0a1a3a',
          border: `1px solid ${showHint ? '#a855f7' : '#3b82f644'}`,
          color: showHint ? '#a855f7' : '#3b82f6', cursor:'pointer',
        }}>💡 {showHint ? 'HIDE' : 'HINT'}</button>

        {phase === 'win' ? (
          <button onClick={() => loadLevel(levelIdx+1)} style={{
            flex:2, padding:'10px 0', borderRadius:10, fontSize:13, fontWeight:900,
            background:'linear-gradient(135deg,#22c55e,#16a34a)', border:'none', color:'#fff', cursor:'pointer',
          }}>NEXT {levelIdx+2} →</button>
        ) : (
          <button onClick={() => navigate('/dashboard')} style={{
            flex:1, padding:'10px 0', borderRadius:10, fontSize:12, fontWeight:700,
            background:'#1a1a2e', border:'1px solid #2a2a4a', color:'#6b7280', cursor:'pointer',
          }}>🏠</button>
        )}
      </div>

      {/* Win overlay */}
      {phase === 'win' && (
        <div style={{ position:'absolute', inset:0, zIndex:50, background:'#000000bb', display:'flex', alignItems:'center', justifyContent:'center' }}>
          <div style={{ background:'#0d0d20', borderRadius:20, padding:28, textAlign:'center', border:'1px solid #22c55e', boxShadow:'0 0 50px #22c55e33', width:260 }}>
            <div style={{ fontSize:56 }}>🎉</div>
            <div style={{ color:'#22c55e', fontWeight:900, fontSize:22, margin:'10px 0 4px' }}>Maze Clear!</div>
            <div style={{ color:'#9ca3af', fontSize:12, marginBottom:20 }}>Level {levelIdx+1} · {moves} taps</div>
            <div style={{ display:'flex', gap:10 }}>
              <button onClick={() => loadLevel(levelIdx)} style={{ flex:1, padding:'11px 0', borderRadius:12, background:'#1a1a30', border:'1px solid #2a2a4a', color:'#9ca3af', fontWeight:700, fontSize:13, cursor:'pointer' }}>Again</button>
              <button onClick={() => loadLevel(levelIdx+1)} style={{ flex:2, padding:'11px 0', borderRadius:12, background:'linear-gradient(135deg,#22c55e,#16a34a)', border:'none', color:'#fff', fontWeight:900, fontSize:14, cursor:'pointer' }}>Next Level →</button>
            </div>
          </div>
        </div>
      )}

      {/* Fail overlay */}
      {phase === 'fail' && (
        <div style={{ position:'absolute', inset:0, zIndex:50, background:'#000000bb', display:'flex', alignItems:'center', justifyContent:'center' }}>
          <div style={{ background:'#0d0d20', borderRadius:20, padding:28, textAlign:'center', border:'1px solid #ef4444', boxShadow:'0 0 50px #ef444433', width:260 }}>
            <div style={{ fontSize:56 }}>💔</div>
            <div style={{ color:'#ef4444', fontWeight:900, fontSize:22, margin:'10px 0 4px' }}>No Lives Left!</div>
            <div style={{ color:'#9ca3af', fontSize:12, marginBottom:20 }}>Hint se blocked arrows identify karo</div>
            <div style={{ display:'flex', gap:10 }}>
              <button onClick={() => navigate('/dashboard')} style={{ flex:1, padding:'11px 0', borderRadius:12, background:'#1a1a30', border:'1px solid #2a2a4a', color:'#9ca3af', fontWeight:700, fontSize:13, cursor:'pointer' }}>Home</button>
              <button onClick={() => loadLevel(levelIdx)} style={{ flex:2, padding:'11px 0', borderRadius:12, background:'linear-gradient(135deg,#ef4444,#dc2626)', border:'none', color:'#fff', fontWeight:900, fontSize:14, cursor:'pointer' }}>Try Again</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
