import { useState, useEffect, useCallback, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { useUserStore } from '../../store/userStore'
import { sfx } from '../../utils/sounds'
import { submitScore } from '../../firebase/leaderboardService'
import GameHeader from '../../components/GameHeader'
import TierBar from '../../components/TierBar'
import AdModal from '../../components/AdModal'
import Confetti from '../../components/Confetti'
import CoinBurst from '../../components/CoinBurst'
import { loadMax, saveMax } from '../../utils/levelSystem'
import { ENTRY_COST, ENTRY_GEMS, WIN_COINS, WIN_GEMS, WIN_AD_COINS, WIN_AD_GEMS } from '../../utils/economy'

// ─── Constants ───────────────────────────────────────────────────────────────

const TILE_W = 40
const TILE_H = 52
const HALF_W = 20   // half-unit = TILE_W/2
const HALF_H = 26   // half-unit = TILE_H/2
const LAYER_RISE = 7  // px shift up per layer
const DEPTH_X = 5     // px rightward offset for tile depth
const DEPTH_Y = 7     // px downward offset for tile depth

// ─── Tile Definitions ────────────────────────────────────────────────────────

const MAN_NUMS = ['一', '二', '三', '四', '五', '六', '七', '八', '九']
const WIND_CH = ['東', '南', '西', '北']
const DRAGON_CH = ['中', '發', '白']
const DRAGON_COLOR = ['#c0392b', '#27ae60', '#4a4a6a']

interface TileDef {
  id: number
  type: 'man' | 'wind' | 'dragon' | 'circle' | 'bamboo'
  value: number
  color: string
}

function buildTileDefs(): TileDef[] {
  const defs: TileDef[] = []
  // Man 1-9
  for (let i = 0; i < 9; i++)
    defs.push({ id: i, type: 'man', value: i + 1, color: '#a01010' })
  // Winds
  for (let i = 0; i < 4; i++)
    defs.push({ id: 9 + i, type: 'wind', value: i, color: '#1a4a7a' })
  // Dragons
  for (let i = 0; i < 3; i++)
    defs.push({ id: 13 + i, type: 'dragon', value: i, color: DRAGON_COLOR[i] })
  // Circles 1-4
  for (let i = 1; i <= 4; i++)
    defs.push({ id: 16 + i - 1, type: 'circle', value: i, color: '#1a5276' })
  return defs  // 20 types
}
const TILE_DEFS = buildTileDefs()

// ─── Layout ──────────────────────────────────────────────────────────────────

// [col, row, z] in half-unit coords. Each tile occupies 2×2 half-units.
function buildLayout(): [number, number, number][] {
  const pos: [number, number, number][] = []
  // Layer 0 — 8×6=48
  for (let r = 0; r < 6; r++)
    for (let c = 0; c < 8; c++)
      pos.push([c * 2, r * 2, 0])
  // Layer 1 — 6×4=24 (offset +1,+1 for half-tile stagger)
  for (let r = 0; r < 4; r++)
    for (let c = 0; c < 6; c++)
      pos.push([c * 2 + 1, r * 2 + 1, 1])
  // Layer 2 — 4×2=8 (offset +2,+2)
  for (let r = 0; r < 2; r++)
    for (let c = 0; c < 4; c++)
      pos.push([c * 2 + 2, r * 2 + 2, 2])
  return pos  // 80 total
}
const LAYOUT = buildLayout()

// ─── Game State ──────────────────────────────────────────────────────────────

interface GameTile {
  uid: number
  defId: number   // index into TILE_DEFS
  col: number
  row: number
  z: number
  matched: boolean
  hinted: boolean
}

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

function generateGame(level: number): GameTile[] {
  // 80 tiles → 20 types × 4 each
  const ids: number[] = []
  for (let i = 0; i < 4; i++)
    for (let d = 0; d < TILE_DEFS.length; d++)
      ids.push(d)
  const shuffled = shuffle(ids)

  return LAYOUT.map(([col, row, z], idx) => ({
    uid: level * 1000 + idx,
    defId: shuffled[idx],
    col, row, z,
    matched: false,
    hinted: false,
  }))
}

function isFreeT(tile: GameTile, tiles: GameTile[]): boolean {
  if (tile.matched) return false
  const active = tiles.filter(t => !t.matched && t.uid !== tile.uid)

  // Covered from above?
  const above = active.some(t =>
    t.z === tile.z + 1 &&
    Math.abs(t.col - tile.col) < 2 &&
    Math.abs(t.row - tile.row) < 2
  )
  if (above) return false

  const leftBlocked = active.some(t =>
    t.z === tile.z &&
    t.col === tile.col - 2 &&
    Math.abs(t.row - tile.row) < 2
  )
  const rightBlocked = active.some(t =>
    t.z === tile.z &&
    t.col === tile.col + 2 &&
    Math.abs(t.row - tile.row) < 2
  )
  return !leftBlocked || !rightBlocked
}

function hasValidMoves(tiles: GameTile[]): boolean {
  const free = tiles.filter(t => !t.matched && isFreeT(t, tiles))
  for (let i = 0; i < free.length; i++)
    for (let j = i + 1; j < free.length; j++)
      if (free[i].defId === free[j].defId) return true
  return false
}

// ─── Tile Face SVG ───────────────────────────────────────────────────────────

const DOT_POS: Record<number, [number, number][]> = {
  1: [[50, 50]],
  2: [[32, 32], [68, 68]],
  3: [[28, 26], [50, 50], [72, 74]],
  4: [[28, 28], [72, 28], [28, 72], [72, 72]],
}

function TileFaceContent({ def }: { def: TileDef }) {
  const W = TILE_W - 4
  const H = TILE_H - 4
  if (def.type === 'man') {
    return (
      <svg width={W} height={H} viewBox="0 0 100 130" style={{ overflow: 'visible' }}>
        <text x="50" y="72" textAnchor="middle" fontSize="70" fontWeight="900"
          fontFamily="serif" fill={def.color}>{MAN_NUMS[def.value - 1]}</text>
        <text x="50" y="108" textAnchor="middle" fontSize="30" fontWeight="700"
          fontFamily="serif" fill={def.color}>萬</text>
      </svg>
    )
  }
  if (def.type === 'wind') {
    return (
      <svg width={W} height={H} viewBox="0 0 100 130">
        <text x="50" y="95" textAnchor="middle" fontSize="82" fontWeight="900"
          fontFamily="serif" fill={def.color}>{WIND_CH[def.value]}</text>
      </svg>
    )
  }
  if (def.type === 'dragon') {
    const ch = DRAGON_CH[def.value]
    if (ch === '白') {
      return (
        <svg width={W} height={H} viewBox="0 0 100 130">
          <rect x="14" y="20" width="72" height="90" rx="6" fill="none"
            stroke="#4a4a6a" strokeWidth="5" />
        </svg>
      )
    }
    return (
      <svg width={W} height={H} viewBox="0 0 100 130">
        <text x="50" y="95" textAnchor="middle" fontSize="80" fontWeight="900"
          fontFamily="serif" fill={def.color}>{ch}</text>
      </svg>
    )
  }
  if (def.type === 'circle') {
    const dots = DOT_POS[def.value] ?? DOT_POS[1]
    return (
      <svg width={W} height={H} viewBox="0 0 100 100">
        {dots.map(([cx, cy], i) => (
          <g key={i}>
            <circle cx={cx} cy={cy} r="18" fill="#e8f4f8" stroke="#1a5276" strokeWidth="3" />
            <circle cx={cx - 4} cy={cy - 4} r="8" fill="#2980b9" />
            <circle cx={cx + 5} cy={cy + 5} r="6" fill="#5dade2" opacity="0.8" />
          </g>
        ))}
      </svg>
    )
  }
  return null
}

// ─── Tile Component ───────────────────────────────────────────────────────────

function TileComp({
  tile, def, free, selected, hinted,
  onClick,
}: {
  tile: GameTile; def: TileDef; free: boolean; selected: boolean; hinted: boolean
  onClick: () => void
}) {
  const x = tile.col * HALF_W
  const y = tile.row * HALF_H - tile.z * LAYER_RISE
  const zIndex = tile.z * 200 + tile.row * 10 + (selected ? 999 : 0)

  const borderColor = selected ? '#f59e0b'
    : hinted ? '#22c55e'
    : free ? '#d4b483' : '#b09060'

  const faceGlow = selected
    ? '0 0 14px #f59e0b, 0 0 4px #f59e0b88'
    : hinted
    ? '0 0 14px #22c55e'
    : 'none'

  return (
    <div
      onClick={free ? onClick : undefined}
      style={{
        position: 'absolute',
        left: x,
        top: y,
        width: TILE_W + DEPTH_X,
        height: TILE_H + DEPTH_Y,
        zIndex,
        cursor: free ? 'pointer' : 'default',
        userSelect: 'none',
      }}
    >
      {/* Depth shadow block */}
      <div style={{
        position: 'absolute',
        left: DEPTH_X, top: DEPTH_Y,
        width: TILE_W, height: TILE_H,
        background: selected ? '#a0600a' : '#5a3818',
        borderRadius: 5,
      }} />
      {/* Main tile face */}
      <div style={{
        position: 'absolute',
        left: 0, top: 0,
        width: TILE_W, height: TILE_H,
        background: free
          ? 'linear-gradient(150deg, #fef9ea 0%, #f5e8c0 60%, #ead5a0 100%)'
          : 'linear-gradient(150deg, #ddd0a8 0%, #c8b888 100%)',
        borderRadius: 5,
        border: `1.5px solid ${borderColor}`,
        boxShadow: faceGlow,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        overflow: 'hidden',
        transition: 'box-shadow 0.15s, border-color 0.15s',
      }}>
        {/* Top-left corner mark (small) */}
        <div style={{
          position: 'absolute', top: 1, left: 2,
          fontSize: 7, color: '#a08040', fontFamily: 'serif', lineHeight: 1,
        }}>
          {def.type === 'man' ? MAN_NUMS[def.value - 1]
            : def.type === 'wind' ? WIND_CH[def.value]
            : def.type === 'dragon' ? DRAGON_CH[def.value]
            : `${def.value}`}
        </div>
        {/* Face content */}
        <TileFaceContent def={def} />
        {/* Blocked overlay */}
        {!free && (
          <div style={{
            position: 'absolute', inset: 0, background: 'rgba(0,0,0,0.28)', borderRadius: 5,
          }} />
        )}
      </div>
    </div>
  )
}

// ─── Main Screen ─────────────────────────────────────────────────────────────

const LEVEL_TIME = 5 * 60  // 5 minutes
const STAR_1 = 300
const STAR_2 = 600

export default function MahjongScreen() {
  const navigate = useNavigate()
  const { deviceId, name, avatar, addCoins, addGems, payEntry } = useUserStore()

  const [globalIdx, setGlobalIdx]         = useState(0)
  const [maxUnlocked, setMaxUnlocked]     = useState(() => loadMax('pj_mahjong_max'))
  const [showNoCoins, setShowNoCoins]     = useState(false)
  const [showWinAd, setShowWinAd]         = useState(false)
  const [rewardCollected, setRewardCollected] = useState(false)
  const [burstCoins, setBurstCoins] = useState(0)
  const [burstGems, setBurstGems]   = useState(0)
  const [showBurst, setShowBurst]   = useState(false)
  const [tiles, setTiles] = useState<GameTile[]>(() => generateGame(globalIdx))
  const [selectedUid, setSelectedUid] = useState<number | null>(null)
  const [matches, setMatches] = useState(0)
  const [score, setScore] = useState(0)
  const [timeLeft, setTimeLeft] = useState(LEVEL_TIME)
  const [hints, setHints] = useState(3)
  const [shuffles, setShuffles] = useState(3)
  const [undos, setUndos] = useState(3)
  const [lastMatch, setLastMatch] = useState<[number, number] | null>(null)
  const [gameOver, setGameOver] = useState(false)
  const [won, setWon] = useState(false)
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null)

  // Charge entry fee on first load
  useEffect(() => {
    if (!payEntry()) setShowNoCoins(true)
  }, [])

  // Timer
  useEffect(() => {
    if (gameOver || won) return
    timerRef.current = setInterval(() => {
      setTimeLeft(t => {
        if (t <= 1) { clearInterval(timerRef.current!); setGameOver(true); return 0 }
        return t - 1
      })
    }, 1000)
    return () => clearInterval(timerRef.current!)
  }, [gameOver, won])

  const formatTime = (s: number) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`

  const handleTileClick = useCallback((uid: number) => {
    setTiles(prev => {
      const tile = prev.find(t => t.uid === uid)
      if (!tile || !isFreeT(tile, prev)) return prev

      if (selectedUid === null) {
        sfx.tileClick()
        setSelectedUid(uid)
        return prev
      }

      if (selectedUid === uid) {
        setSelectedUid(null)
        return prev
      }

      const selTile = prev.find(t => t.uid === selectedUid)
      if (!selTile) { setSelectedUid(uid); return prev }

      // Check match
      if (selTile.defId === tile.defId) {
        sfx.tileMatch()
        const newTiles = prev.map(t =>
          t.uid === uid || t.uid === selectedUid
            ? { ...t, matched: true, hinted: false }
            : t
        )
        const newMatches = matches + 1
        const pts = 100 + tile.z * 50
        setMatches(newMatches)
        setScore(s => s + pts)
        setLastMatch([selectedUid, uid])
        setSelectedUid(null)

        const remaining = newTiles.filter(t => !t.matched).length
        if (remaining === 0) {
          sfx.win()
          setWon(true)
          clearInterval(timerRef.current!)
          addGems(3)
          submitScore('mahjong', { deviceId, name, avatar, score: globalIdx + 1 })
          setMaxUnlocked(prev => { const nm = Math.max(prev, globalIdx + 1); saveMax('pj_mahjong_max', nm); return nm })
        } else if (!hasValidMoves(newTiles)) {
          // Auto-shuffle if stuck
          setShuffles(sh => sh) // can notify user, but let's just continue
        }
        return newTiles
      }

      // No match — swap selection
      setSelectedUid(uid)
      return prev
    })
  }, [selectedUid, matches, addCoins])

  const handleHint = () => {
    if (hints <= 0) return
    const active = tiles.filter(t => !t.matched)
    const free = active.filter(t => isFreeT(t, tiles))
    for (let i = 0; i < free.length; i++) {
      for (let j = i + 1; j < free.length; j++) {
        if (free[i].defId === free[j].defId) {
          const uid1 = free[i].uid, uid2 = free[j].uid
          setTiles(prev => prev.map(t =>
            t.uid === uid1 || t.uid === uid2 ? { ...t, hinted: true } : { ...t, hinted: false }
          ))
          setHints(h => h - 1)
          setTimeout(() => {
            setTiles(prev => prev.map(t => ({ ...t, hinted: false })))
          }, 2200)
          return
        }
      }
    }
  }

  const handleShuffle = () => {
    if (shuffles <= 0) return
    setTiles(prev => {
      const active = prev.filter(t => !t.matched)
      const ids = shuffle(active.map(t => t.defId))
      let i = 0
      return prev.map(t => t.matched ? t : { ...t, defId: ids[i++], hinted: false })
    })
    setSelectedUid(null)
    setShuffles(s => s - 1)
  }

  const handleUndo = () => {
    if (undos <= 0 || !lastMatch) return
    const [uid1, uid2] = lastMatch
    setTiles(prev => prev.map(t =>
      t.uid === uid1 || t.uid === uid2 ? { ...t, matched: false } : t
    ))
    setMatches(m => Math.max(0, m - 1))
    setScore(s => Math.max(0, s - 100))
    setLastMatch(null)
    setUndos(u => u - 1)
  }

  function resetBoard(idx: number) {
    setTiles(generateGame(idx))
    setSelectedUid(null); setMatches(0); setScore(0); setTimeLeft(LEVEL_TIME)
    setHints(3); setShuffles(3); setUndos(3); setLastMatch(null)
    setGameOver(false); setWon(false); setRewardCollected(false)
  }

  const handleRestart = () => {
    if (!payEntry()) { setShowNoCoins(true); return }
    resetBoard(globalIdx)
  }

  function handleNav(idx: number) {
    if (!payEntry()) { setShowNoCoins(true); return }
    setGlobalIdx(idx); resetBoard(idx)
  }

  function collectReward(coins: number, gems: number) {
    sfx.coin()
    addCoins(coins); addGems(gems); setRewardCollected(true)
    setBurstCoins(coins); setBurstGems(gems); setShowBurst(true)
  }

  // Board pixel dimensions
  const boardW = 14 * HALF_W + TILE_W + DEPTH_X + 4
  const boardH = 10 * HALF_H + TILE_H + DEPTH_Y + 4

  const stars = score >= STAR_2 ? 3 : score >= STAR_1 ? 2 : score > 0 ? 1 : 0
  const timePct = (timeLeft / LEVEL_TIME) * 100
  const timeColor = timePct < 25 ? '#ef4444' : timePct < 50 ? '#f59e0b' : '#22c55e'

  return (
    <div style={{
      width: '100%', height: '100%',
      background: '#0d1b0d',
      display: 'flex', flexDirection: 'column',
      overflow: 'hidden',
    }}>

      <GameHeader title="Mahjong" emoji="🀄" />

      <TierBar
        globalIdx={globalIdx} maxUnlocked={maxUnlocked}
        onPrev={() => handleNav(Math.max(0, globalIdx - 1))}
        onNext={() => handleNav(globalIdx + 1)}
      />

      {/* ── Stats Row ─────────────────────────────────────────── */}
      <div style={{
        flexShrink: 0, height: 38,
        background: '#1a0e00',
        display: 'flex', alignItems: 'center',
        padding: '0 10px', gap: 4,
      }}>
        <StatBox label="LEVEL" value={String(globalIdx + 1)} color="#f5d078" />
        <div style={{ flex: 1 }} />
        <StatBox label="MATCHES" value={String(matches)} color="#f5d078" />
        <div style={{
          width: 1, height: 24, background: '#8b691444', marginLeft: 8, marginRight: 4,
        }} />
        <StatBox label="TIME" value={formatTime(timeLeft)} color={timeColor} />
      </div>

      {/* ── Board Area with Sidebar ───────────────────────────── */}
      <div style={{
        flex: 1, display: 'flex', overflow: 'hidden',
        background: 'radial-gradient(ellipse at 50% 40%, #1a3a1a 0%, #0d1b0d 70%)',
      }}>

        {/* Left Sidebar */}
        <div style={{
          width: 60, flexShrink: 0,
          display: 'flex', flexDirection: 'column',
          alignItems: 'center', justifyContent: 'center',
          gap: 10, padding: '8px 0',
        }}>
          <SideBtn icon="💡" label="Hint" count={hints} onClick={handleHint} />
          <SideBtn icon="🔀" label="Shuffle" count={shuffles} onClick={handleShuffle} />
          <SideBtn icon="↩" label="Undo" count={undos} onClick={handleUndo} disabled={!lastMatch} />
        </div>

        {/* Board scroll area */}
        <div style={{ flex: 1, overflow: 'auto', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div style={{ position: 'relative', width: boardW, height: boardH, flexShrink: 0 }}>
            {tiles.filter(t => !t.matched).map(tile => {
              const def = TILE_DEFS[tile.defId]
              const free = isFreeT(tile, tiles)
              return (
                <TileComp
                  key={tile.uid}
                  tile={tile}
                  def={def}
                  free={free}
                  selected={tile.uid === selectedUid}
                  hinted={tile.hinted}
                  onClick={() => handleTileClick(tile.uid)}
                />
              )
            })}
          </div>
        </div>
      </div>

      {/* ── Bottom Progress Bar ───────────────────────────────── */}
      <div style={{
        flexShrink: 0, height: 54,
        background: '#1a0e00', borderTop: '2px solid #8b6914',
        display: 'flex', alignItems: 'center',
        padding: '0 12px', gap: 10,
      }}>
        <span style={{ fontSize: 18 }}>⭐</span>
        <span style={{ fontSize: 13, fontWeight: 700, color: '#f5d078', minWidth: 36 }}>{score}</span>
        <div style={{ flex: 1, position: 'relative', height: 12, background: '#3a2200', borderRadius: 6, border: '1px solid #8b6914' }}>
          {/* Progress fill */}
          <div style={{
            position: 'absolute', left: 0, top: 0, bottom: 0,
            width: `${Math.min(100, (score / STAR_2) * 100)}%`,
            background: 'linear-gradient(90deg, #f59e0b, #f5d078)',
            borderRadius: 6, transition: 'width 0.4s',
          }} />
          {/* Star markers */}
          {[STAR_1, STAR_2].map((threshold, i) => (
            <div key={i} style={{
              position: 'absolute',
              left: `${(threshold / STAR_2) * 100}%`,
              top: '50%', transform: 'translate(-50%, -50%)',
              fontSize: 14, lineHeight: 1,
              filter: score >= threshold ? 'none' : 'grayscale(1)',
            }}>⭐</div>
          ))}
        </div>
        <div style={{
          display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2,
          background: '#2a1a00', border: '1px solid #8b6914',
          borderRadius: 8, padding: '3px 8px',
        }}>
          <span style={{ fontSize: 14 }}>💰</span>
          <span style={{ fontSize: 9, color: '#f5d078', fontWeight: 700 }}>x2</span>
        </div>
      </div>

      {/* ── Instruction Text ─────────────────────────────────── */}
      <div style={{
        flexShrink: 0, height: 28,
        background: '#100900',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
      }}>
        <span style={{ fontSize: 11, color: '#a08040', letterSpacing: 0.5 }}>
          Match identical free tiles to clear the board.
        </span>
      </div>

      {won && <Confetti />}
      {showBurst && <CoinBurst coins={burstCoins} gems={burstGems} onDone={() => setShowBurst(false)} />}

      {/* ── Overlays ────────────────────────────────────────── */}
      {/* Win overlay */}
      {won && (
        <div style={{ position:'absolute', inset:0, background:'#00000099', display:'flex', alignItems:'center', justifyContent:'center', zIndex:500 }}>
          <div style={{ background:'#1e1b4b', borderRadius:24, padding:28, textAlign:'center', border:'1px solid #f5d078', width:270 }}>
            <div style={{ fontSize:52 }}>🏆</div>
            <div style={{ color:'#f5d078', fontWeight:900, fontSize:20, marginTop:6, fontFamily:'serif' }}>YOU WIN!</div>
            <div style={{ display:'flex', gap:4, justifyContent:'center', margin:'8px 0' }}>
              {'⭐⭐⭐'.split('').slice(0, stars).map((_, i) => <span key={i} style={{ fontSize:24 }}>⭐</span>)}
              {'⭐⭐⭐'.split('').slice(stars).map((_, i) => <span key={i} style={{ fontSize:24, filter:'grayscale(1)' }}>⭐</span>)}
            </div>
            <div style={{ color:'#d4a640', fontSize:13, marginBottom:16 }}>Score: {score}</div>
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
              <button onClick={handleRestart} style={{ flex:1, padding:'10px 0', borderRadius:12, background:'linear-gradient(135deg,#b8860b,#daa520)', border:'2px solid #f5d078', color:'#fff', fontWeight:700, fontSize:12, cursor:'pointer' }}>PLAY AGAIN</button>
              <button onClick={() => navigate('/dashboard')} style={{ flex:1, padding:'10px 0', borderRadius:12, background:'#2a1a00', border:'2px solid #8b6914', color:'#d4a640', fontWeight:700, fontSize:12, cursor:'pointer' }}>🏠 MENU</button>
            </div>
          </div>
        </div>
      )}

      {/* Time up overlay */}
      {gameOver && !won && (
        <div style={{ position:'absolute', inset:0, background:'#00000099', display:'flex', alignItems:'center', justifyContent:'center', zIndex:500 }}>
          <div style={{ background:'#1e1b4b', borderRadius:24, padding:28, textAlign:'center', border:'1px solid #ef4444', width:270 }}>
            <div style={{ fontSize:52 }}>⏰</div>
            <div style={{ color:'#ef4444', fontWeight:900, fontSize:20, marginTop:6 }}>TIME UP!</div>
            <div style={{ color:'#9ca3af', fontSize:13, marginTop:4, marginBottom:18 }}>Score: {score}</div>
            <div style={{ display:'flex', gap:8 }}>
              <button onClick={handleRestart} style={{ flex:1, padding:'11px 0', borderRadius:12, background:'linear-gradient(135deg,#b8860b,#daa520)', border:'2px solid #f5d078', color:'#fff', fontWeight:700, fontSize:13, cursor:'pointer' }}>RETRY</button>
              <button onClick={() => navigate('/dashboard')} style={{ flex:1, padding:'11px 0', borderRadius:12, background:'#2a1a00', border:'2px solid #8b6914', color:'#d4a640', fontWeight:700, fontSize:13, cursor:'pointer' }}>🏠 MENU</button>
            </div>
          </div>
        </div>
      )}

      {/* No coins overlay */}
      {showNoCoins && (
        <div style={{ position:'absolute', inset:0, zIndex:600, background:'#000000cc', display:'flex', alignItems:'center', justifyContent:'center' }}>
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
            if (showNoCoins) { setShowNoCoins(false); if (payEntry()) resetBoard(globalIdx) }
          }}
          onClose={() => setShowWinAd(false)}
        />
      )}
    </div>
  )
}

// ─── Helper Components ───────────────────────────────────────────────────────

function StatBox({ label, value, color }: { label: string; value: string; color: string }) {
  return (
    <div style={{
      background: '#2a1a00', border: '1px solid #8b6914',
      borderRadius: 8, padding: '3px 10px', textAlign: 'center',
    }}>
      <div style={{ fontSize: 8, color: '#a08040', letterSpacing: 1, fontWeight: 600 }}>{label}</div>
      <div style={{ fontSize: 14, fontWeight: 800, color, lineHeight: 1.1, fontVariantNumeric: 'tabular-nums' }}>{value}</div>
    </div>
  )
}

function SideBtn({
  icon, label, count, onClick, disabled = false,
}: {
  icon: string; label: string; count: number; onClick: () => void; disabled?: boolean
}) {
  const active = count > 0 && !disabled
  return (
    <button onClick={active ? onClick : undefined} style={{
      width: 50, display: 'flex', flexDirection: 'column',
      alignItems: 'center', gap: 2,
      background: active ? '#2a1a00' : '#181008',
      border: `1.5px solid ${active ? '#8b6914' : '#3a2800'}`,
      borderRadius: 10, padding: '6px 4px',
      cursor: active ? 'pointer' : 'not-allowed',
      opacity: active ? 1 : 0.45,
      position: 'relative',
    }}>
      <span style={{ fontSize: 20 }}>{icon}</span>
      <span style={{ fontSize: 8, fontWeight: 700, color: '#a08040', letterSpacing: 0.5 }}>{label}</span>
      {count > 0 && (
        <div style={{
          position: 'absolute', top: 2, right: 4,
          width: 14, height: 14, borderRadius: '50%',
          background: '#22c55e', color: '#fff',
          fontSize: 9, fontWeight: 700,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
        }}>{count}</div>
      )}
    </button>
  )
}
