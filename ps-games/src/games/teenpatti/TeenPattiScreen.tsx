import { useState, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'

// ─── Types ───────────────────────────────────────────────────────────────────

type Suit = '♠' | '♥' | '♦' | '♣'
type Rank = 'A' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9' | '10' | 'J' | 'Q' | 'K'
interface Card { suit: Suit; rank: Rank; value: number }
type HandRank = 'Trail' | 'Pure Sequence' | 'Sequence' | 'Color' | 'Pair' | 'High Card'

const SUITS: Suit[] = ['♠', '♥', '♦', '♣']
const RANKS: Rank[] = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K']
const RANK_VALUES: Record<Rank, number> = {
  A: 14, K: 13, Q: 12, J: 11, '10': 10, '9': 9, '8': 8, '7': 7,
  '6': 6, '5': 5, '4': 4, '3': 3, '2': 2,
}
const RED_SUITS: Set<Suit> = new Set(['♥', '♦'])

function createDeck(): Card[] {
  const deck: Card[] = []
  for (const suit of SUITS)
    for (const rank of RANKS)
      deck.push({ suit, rank, value: RANK_VALUES[rank] })
  return deck
}

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

// ─── Hand evaluation ─────────────────────────────────────────────────────────

function evalHand(cards: Card[]): { rank: HandRank; score: number } {
  const [a, b, c] = cards.map(x => x.value).sort((x, y) => y - x)
  const sameSuit = cards.every(x => x.suit === cards[0].suit)
  const isSeq = (a - b === 1 && b - c === 1) || (a === 14 && b === 3 && c === 2)

  if (a === b && b === c) return { rank: 'Trail', score: 6000 + a }
  if (sameSuit && isSeq) return { rank: 'Pure Sequence', score: 5000 + a }
  if (isSeq) return { rank: 'Sequence', score: 4000 + a }
  if (sameSuit) return { rank: 'Color', score: 3000 + a * 100 + b * 10 + c }
  if (a === b || b === c) return { rank: 'Pair', score: 2000 + (a === b ? a : b) * 10 }
  return { rank: 'High Card', score: a * 100 + b * 10 + c }
}

// ─── Card rendering ──────────────────────────────────────────────────────────

function CardFace({ card, faceDown = false, small = false }: { card?: Card; faceDown?: boolean; small?: boolean }) {
  const w = small ? 32 : 46
  const h = small ? 44 : 64
  const fs = small ? 10 : 14

  if (faceDown || !card) {
    return (
      <div style={{
        width: w, height: h, borderRadius: small ? 5 : 7,
        background: 'linear-gradient(135deg, #1e1b4b, #3730a3)',
        border: '1px solid #4f46e5',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        fontSize: small ? 14 : 20, flexShrink: 0,
      }}>♠</div>
    )
  }

  const isRed = RED_SUITS.has(card.suit)
  return (
    <div style={{
      width: w, height: h, borderRadius: small ? 5 : 7,
      background: '#fff', border: '1px solid #ddd',
      display: 'flex', flexDirection: 'column',
      alignItems: 'center', justifyContent: 'center',
      position: 'relative', flexShrink: 0,
    }}>
      <span style={{
        position: 'absolute', top: 2, left: 4,
        fontSize: fs, fontWeight: 900, lineHeight: 1,
        color: isRed ? '#dc2626' : '#1a1a2e',
      }}>{card.rank}</span>
      <span style={{ fontSize: small ? 16 : 22, color: isRed ? '#dc2626' : '#1a1a2e' }}>{card.suit}</span>
      <span style={{
        position: 'absolute', bottom: 2, right: 4,
        fontSize: fs, fontWeight: 900, lineHeight: 1,
        color: isRed ? '#dc2626' : '#1a1a2e',
        transform: 'rotate(180deg)',
      }}>{card.rank}</span>
    </div>
  )
}

// ─── Game state ───────────────────────────────────────────────────────────────

const NUM_PLAYERS = 4
const BOT_NAMES = ['Player', 'Bot Alpha', 'Bot Beta', 'Bot Gamma']
const BOT_COLORS = ['#a855f7', '#ef4444', '#22c55e', '#f59e0b']

interface Player {
  name: string; coins: number; cards: Card[]; folded: boolean
  bet: number; seen: boolean; isBot: boolean
}

function createPlayers(): Player[] {
  return BOT_NAMES.map((name, i) => ({
    name, coins: 1000, cards: [], folded: false,
    bet: 0, seen: false, isBot: i !== 0,
  }))
}

// ─── Main component ───────────────────────────────────────────────────────────

type Phase = 'deal' | 'betting' | 'showdown' | 'result'

export default function TeenPattiScreen() {
  const navigate = useNavigate()
  const [players, setPlayers] = useState<Player[]>(createPlayers())
  const [, setDeck] = useState<Card[]>([])
  const [pot, setPot] = useState(0)
  const [current, setCurrent] = useState(0)
  const [phase, setPhase] = useState<Phase>('deal')
  const [ante] = useState(10)
  const [round, setRound] = useState(0)
  const [winner, setWinner] = useState<number | null>(null)
  const [showResult, setShowResult] = useState(false)
  const [resultMsg, setResultMsg] = useState('')
  const [log, setLog] = useState<string[]>([])
  const logRef = useRef<HTMLDivElement>(null)

  useEffect(() => { startGame() }, [])
  useEffect(() => {
    if (logRef.current) logRef.current.scrollTop = logRef.current.scrollHeight
  }, [log])

  function addLog(msg: string) {
    setLog(prev => [...prev.slice(-20), msg])
  }

  function startGame() {
    const freshDeck = shuffle(createDeck())
    const newPlayers = createPlayers()

    // Deal 3 cards each
    newPlayers.forEach(p => {
      p.cards = freshDeck.splice(0, 3)
      p.bet = ante
      p.coins -= ante
    })

    const potTotal = ante * NUM_PLAYERS
    setDeck(freshDeck)
    setPlayers(newPlayers)
    setPot(potTotal)
    setCurrent(0)
    setPhase('betting')
    setRound(0)
    setWinner(null)
    setShowResult(false)
    setLog(['🃏 New game started! Ante: ' + ante])
  }

  function nextPlayer(ps: Player[], from: number): number {
    let next = (from + 1) % NUM_PLAYERS
    while (ps[next].folded && next !== from) next = (next + 1) % NUM_PLAYERS
    return next
  }

  function checkWin(ps: Player[]): number | null {
    const active = ps.filter(p => !p.folded)
    if (active.length === 1) return ps.indexOf(active[0])
    return null
  }

  function doShowdown(ps: Player[]) {
    const active = ps.map((p, i) => ({ p, i })).filter(x => !x.p.folded)
    const scored = active.map(({ p, i }) => ({ i, score: evalHand(p.cards).score, rank: evalHand(p.cards).rank }))
    scored.sort((a, b) => b.score - a.score)
    const w = scored[0].i
    const r = scored[0].rank

    setWinner(w)
    setResultMsg(`🏆 ${ps[w].name} wins with ${r}!`)
    setShowResult(true)

    setPlayers(prev => {
      const np = [...prev]
      np[w] = { ...np[w], coins: np[w].coins + pot }
      return np
    })
    addLog(`Showdown! ${ps[w].name} wins ${pot} with ${r}`)
    setPhase('result')
  }

  function handleFold() {
    setPlayers(prev => {
      const np = [...prev]
      np[current] = { ...np[current], folded: true }
      addLog(`${np[current].name} folded`)
      const w = checkWin(np)
      if (w !== null) {
        setWinner(w)
        const winner_name = np[w].name
        setResultMsg(`🏆 ${winner_name} wins! Others folded.`)
        setShowResult(true)
        const np2 = [...np]
        np2[w] = { ...np2[w], coins: np2[w].coins + pot }
        setPhase('result')
        return np2
      }
      const next = nextPlayer(np, current)
      setCurrent(next)
      if (np[next].isBot) setTimeout(() => doBotTurn(np, next), 800)
      return np
    })
  }

  function handleCall() {
    const callAmt = players[current].seen ? ante * 2 : ante
    setPlayers(prev => {
      const np = [...prev]
      const actual = Math.min(callAmt, np[current].coins)
      np[current] = { ...np[current], bet: np[current].bet + actual, coins: np[current].coins - actual }
      addLog(`${np[current].name} called ${actual}`)
      setPot(p => p + actual)

      const next = nextPlayer(np, current)
      setCurrent(next)

      if (round >= NUM_PLAYERS * 3) {
        // Force showdown
        setTimeout(() => doShowdown(np), 500)
      } else {
        setRound(r => r + 1)
        if (np[next].isBot) setTimeout(() => doBotTurn(np, next), 800)
      }
      return np
    })
  }

  function handleRaise() {
    const raiseAmt = players[current].seen ? ante * 4 : ante * 2
    setPlayers(prev => {
      const np = [...prev]
      const actual = Math.min(raiseAmt, np[current].coins)
      np[current] = { ...np[current], bet: np[current].bet + actual, coins: np[current].coins - actual }
      addLog(`${np[current].name} raised ${actual}`)
      setPot(p => p + actual)

      const next = nextPlayer(np, current)
      setCurrent(next)
      setRound(r => r + 1)
      if (np[next].isBot) setTimeout(() => doBotTurn(np, next), 800)
      return np
    })
  }

  function handleSee() {
    setPlayers(prev => {
      const np = [...prev]
      np[current] = { ...np[current], seen: true }
      addLog(`${np[current].name} sees their cards`)
      return np
    })
  }

  function handleShowdown() {
    doShowdown(players)
  }

  function doBotTurn(ps: Player[], botIdx: number) {
    const bot = ps[botIdx]
    if (bot.folded) return

    const { score } = evalHand(bot.cards)
    const action = score > 3500 ? 'raise' : score > 2000 ? 'call' : Math.random() < 0.3 ? 'fold' : 'call'

    setPlayers(prev => {
      const np = [...prev]
      const b = np[botIdx]

      if (action === 'fold') {
        np[botIdx] = { ...b, folded: true }
        addLog(`${b.name} folded`)
        const w = checkWin(np)
        if (w !== null) {
          setWinner(w)
          setResultMsg(`🏆 ${np[w].name} wins! Others folded.`)
          setShowResult(true)
          np[w] = { ...np[w], coins: np[w].coins + pot }
          setPhase('result')
          return np
        }
      } else {
        const amt = action === 'raise' ? ante * 2 : ante
        const actual = Math.min(amt, b.coins)
        np[botIdx] = { ...b, bet: b.bet + actual, coins: b.coins - actual }
        addLog(`${b.name} ${action}s ${actual}`)
        setPot(p => p + actual)
      }

      const next = nextPlayer(np, botIdx)
      setCurrent(next)
      setRound(r => r + 1)

      if (np[next].isBot) {
        setTimeout(() => doBotTurn(np, next), 900)
      }
      return np
    })
  }

  const isMyTurn = current === 0 && phase === 'betting'
  const me = players[0]
  const callAmt = me?.seen ? ante * 2 : ante

  return (
    <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', background: '#0a1f0a', overflow: 'hidden' }}>

      {/* Top bar */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px 14px', borderBottom: '1px solid #1a3a1a', background: '#061206', flexShrink: 0 }}>
        <button onClick={() => navigate('/dashboard')} style={{ background: 'none', border: 'none', color: '#22c55e', fontSize: 20, cursor: 'pointer', padding: 0 }}>‹</button>
        <span style={{ flex: 1, color: '#fff', fontWeight: 800, fontSize: 15 }}>🃏 Teen Patti</span>
        <span style={{ background: '#22c55e22', color: '#22c55e', fontSize: 11, fontWeight: 700, padding: '3px 10px', borderRadius: 20, border: '1px solid #22c55e44' }}>
          POT: {pot}
        </span>
      </div>

      {/* Bot players */}
      <div style={{ display: 'flex', gap: 6, padding: '8px 10px', background: '#061206', flexShrink: 0, justifyContent: 'space-around' }}>
        {players.slice(1).map((p, idx) => {
          const pi = idx + 1
          const isActive = current === pi && phase === 'betting'
          return (
            <div key={pi} style={{
              flex: 1, borderRadius: 12, padding: '8px 6px',
              background: isActive ? `${BOT_COLORS[pi]}22` : '#0a1e0a',
              border: `1.5px solid ${p.folded ? '#2a3a2a' : isActive ? BOT_COLORS[pi] : '#1a3a1a'}`,
              textAlign: 'center', opacity: p.folded ? 0.4 : 1,
              transition: 'all 0.3s',
            }}>
              <div style={{ color: BOT_COLORS[pi], fontSize: 11, fontWeight: 700 }}>{p.name}</div>
              <div style={{ display: 'flex', gap: 3, justifyContent: 'center', margin: '6px 0' }}>
                {p.cards.map((_, ci) => (
                  <CardFace key={ci} faceDown small />
                ))}
              </div>
              <div style={{ color: '#9ca3af', fontSize: 9 }}>💰 {p.coins}</div>
              {p.folded && <div style={{ color: '#ef4444', fontSize: 9, fontWeight: 700 }}>FOLD</div>}
            </div>
          )
        })}
      </div>

      {/* Log */}
      <div ref={logRef} style={{
        flex: 1, overflowY: 'auto', padding: '6px 12px',
        background: '#050e05',
        display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', gap: 3,
      }}>
        {log.map((l, i) => (
          <div key={i} style={{ color: '#4ade80', fontSize: 11, fontFamily: 'monospace' }}>» {l}</div>
        ))}
        {phase === 'betting' && (
          <div style={{ color: isMyTurn ? '#f59e0b' : '#6b7280', fontSize: 12, fontWeight: 700, textAlign: 'center', marginTop: 8 }}>
            {isMyTurn ? '⭐ Your turn!' : `${players[current]?.name}'s turn…`}
          </div>
        )}
      </div>

      {/* Player hand */}
      <div style={{ background: '#061206', borderTop: '1px solid #1a3a1a', padding: '10px 14px', flexShrink: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
          <div style={{ color: '#22c55e', fontSize: 12, fontWeight: 700 }}>Your Hand</div>
          {me?.seen && me.cards.length > 0 && (
            <div style={{ color: '#f59e0b', fontSize: 11, fontWeight: 700 }}>
              {evalHand(me.cards).rank}
            </div>
          )}
          <div style={{ marginLeft: 'auto', color: '#9ca3af', fontSize: 11 }}>💰 {me?.coins}</div>
        </div>
        <div style={{ display: 'flex', gap: 8, justifyContent: 'center', marginBottom: 10 }}>
          {me?.cards.map((card, i) => (
            <CardFace key={i} card={card} faceDown={!me.seen} />
          ))}
        </div>

        {/* Action buttons */}
        {phase === 'betting' && !me?.folded && (
          <div style={{ display: 'flex', gap: 8 }}>
            {!me?.seen ? (
              <>
                <button onClick={handleSee} style={{ flex: 1, padding: '10px 0', borderRadius: 10, background: '#1a3a1a', border: '1px solid #22c55e44', color: '#22c55e', fontWeight: 800, fontSize: 12, cursor: 'pointer' }}>
                  SEE ({callAmt / 2})
                </button>
                <button onClick={handleCall} disabled={!isMyTurn} style={{ flex: 1, padding: '10px 0', borderRadius: 10, background: isMyTurn ? '#166534' : '#1a2a1a', border: `1px solid ${isMyTurn ? '#22c55e' : '#2a3a2a'}`, color: isMyTurn ? '#fff' : '#4b5563', fontWeight: 800, fontSize: 12, cursor: isMyTurn ? 'pointer' : 'default' }}>
                  BLIND ({callAmt / 2})
                </button>
                <button onClick={handleFold} disabled={!isMyTurn} style={{ flex: 1, padding: '10px 0', borderRadius: 10, background: isMyTurn ? '#3a0a0a' : '#1a1a1a', border: `1px solid ${isMyTurn ? '#ef4444' : '#2a2a2a'}`, color: isMyTurn ? '#ef4444' : '#4b5563', fontWeight: 800, fontSize: 12, cursor: isMyTurn ? 'pointer' : 'default' }}>
                  FOLD
                </button>
              </>
            ) : (
              <>
                <button onClick={handleCall} disabled={!isMyTurn} style={{ flex: 1, padding: '10px 0', borderRadius: 10, background: isMyTurn ? '#166534' : '#1a2a1a', border: `1px solid ${isMyTurn ? '#22c55e' : '#2a3a2a'}`, color: isMyTurn ? '#fff' : '#4b5563', fontWeight: 800, fontSize: 12, cursor: isMyTurn ? 'pointer' : 'default' }}>
                  CALL ({callAmt})
                </button>
                <button onClick={handleRaise} disabled={!isMyTurn} style={{ flex: 1, padding: '10px 0', borderRadius: 10, background: isMyTurn ? '#1a3a1a' : '#1a1a1a', border: `1px solid ${isMyTurn ? '#f59e0b' : '#2a2a2a'}`, color: isMyTurn ? '#f59e0b' : '#4b5563', fontWeight: 800, fontSize: 12, cursor: isMyTurn ? 'pointer' : 'default' }}>
                  RAISE ({callAmt * 2})
                </button>
                <button onClick={handleShowdown} disabled={!isMyTurn} style={{ flex: 1, padding: '10px 0', borderRadius: 10, background: isMyTurn ? '#1a0a3a' : '#1a1a1a', border: `1px solid ${isMyTurn ? '#a855f7' : '#2a2a2a'}`, color: isMyTurn ? '#a855f7' : '#4b5563', fontWeight: 800, fontSize: 10, cursor: isMyTurn ? 'pointer' : 'default' }}>
                  SHOW
                </button>
              </>
            )}
          </div>
        )}
      </div>

      {/* Result overlay */}
      {showResult && (
        <div style={{ position: 'absolute', inset: 0, zIndex: 50, background: '#00000099', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div style={{
            background: '#061206', borderRadius: 20, padding: 28, textAlign: 'center',
            border: '1px solid #22c55e', boxShadow: '0 0 40px #22c55e44', width: 280,
          }}>
            <div style={{ fontSize: 52 }}>{winner === 0 ? '🏆' : '😔'}</div>
            <div style={{ color: '#fff', fontWeight: 900, fontSize: 20, margin: '12px 0 4px' }}>{resultMsg}</div>

            {/* Show all hands */}
            <div style={{ marginBottom: 16 }}>
              {players.filter(p => !p.folded).map((p, idx) => (
                <div key={idx} style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 8, justifyContent: 'center' }}>
                  <span style={{ color: '#9ca3af', fontSize: 11, width: 80, textAlign: 'right' }}>{p.name}</span>
                  <div style={{ display: 'flex', gap: 3 }}>
                    {p.cards.map((c, ci) => <CardFace key={ci} card={c} small />)}
                  </div>
                  <span style={{ color: '#f59e0b', fontSize: 10 }}>{evalHand(p.cards).rank}</span>
                </div>
              ))}
            </div>

            <div style={{ display: 'flex', gap: 10 }}>
              <button onClick={() => navigate('/dashboard')} style={{ flex: 1, padding: '12px 0', borderRadius: 12, background: '#1a2a1a', border: '1px solid #2a3a2a', color: '#9ca3af', fontWeight: 700, fontSize: 13, cursor: 'pointer' }}>Home</button>
              <button onClick={startGame} style={{ flex: 1, padding: '12px 0', borderRadius: 12, background: 'linear-gradient(135deg,#22c55e,#16a34a)', border: 'none', color: '#fff', fontWeight: 900, fontSize: 13, cursor: 'pointer' }}>Play Again</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
