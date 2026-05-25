import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'

// ─── Types ───────────────────────────────────────────────────────────────────

type Suit = '♠' | '♥' | '♦' | '♣'
type Rank = 'A' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9' | '10' | 'J' | 'Q' | 'K'
interface Card { id: number; suit: Suit; rank: Rank; value: number; selected?: boolean }

const SUITS: Suit[] = ['♠', '♥', '♦', '♣']
const RANKS: Rank[] = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K']
const RANK_VAL: Record<Rank, number> = {
  A: 1, '2': 2, '3': 3, '4': 4, '5': 5, '6': 6, '7': 7, '8': 8,
  '9': 9, '10': 10, J: 10, Q: 10, K: 10,
}
const RED_SUITS: Set<Suit> = new Set(['♥', '♦'])
const RANK_ORDER: Record<Rank, number> = {
  A: 1, '2': 2, '3': 3, '4': 4, '5': 5, '6': 6, '7': 7, '8': 8,
  '9': 9, '10': 10, J: 11, Q: 12, K: 13,
}

function createDeck(): Card[] {
  let id = 0
  const cards: Card[] = []
  for (const suit of SUITS)
    for (const rank of RANKS)
      cards.push({ id: id++, suit, rank, value: RANK_VAL[rank] })
  return cards
}

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

// ─── Meld detection ──────────────────────────────────────────────────────────

function isSet(cards: Card[]): boolean {
  if (cards.length < 3 || cards.length > 4) return false
  const rank = cards[0].rank
  const suits = new Set(cards.map(c => c.suit))
  return cards.every(c => c.rank === rank) && suits.size === cards.length
}

function isRun(cards: Card[]): boolean {
  if (cards.length < 3) return false
  const sameSuit = cards.every(c => c.suit === cards[0].suit)
  if (!sameSuit) return false
  const sorted = [...cards].sort((a, b) => RANK_ORDER[a.rank] - RANK_ORDER[b.rank])
  for (let i = 1; i < sorted.length; i++)
    if (RANK_ORDER[sorted[i].rank] - RANK_ORDER[sorted[i - 1].rank] !== 1) return false
  return true
}

function cardPoints(cards: Card[]): number {
  return cards.reduce((s, c) => s + c.value, 0)
}

// ─── Card face ───────────────────────────────────────────────────────────────

function CardFace({ card, faceDown = false, selected = false, onClick }: {
  card?: Card; faceDown?: boolean; selected?: boolean; onClick?: () => void
}) {
  const isRed = card ? RED_SUITS.has(card.suit) : false
  return (
    <div
      onClick={onClick}
      style={{
        width: 42, height: 60, borderRadius: 7, flexShrink: 0,
        background: faceDown ? 'linear-gradient(135deg,#1e1b4b,#3730a3)' : '#fff',
        border: `2px solid ${selected ? '#f59e0b' : faceDown ? '#4f46e5' : '#ddd'}`,
        display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
        position: 'relative', cursor: onClick ? 'pointer' : 'default',
        transform: selected ? 'translateY(-8px)' : 'none',
        boxShadow: selected ? '0 4px 12px #f59e0b66' : '0 1px 4px #00000033',
        transition: 'all 0.15s',
      }}
    >
      {!faceDown && card && (
        <>
          <span style={{ position: 'absolute', top: 2, left: 3, fontSize: 10, fontWeight: 900, color: isRed ? '#dc2626' : '#1a1a2e', lineHeight: 1 }}>{card.rank}</span>
          <span style={{ fontSize: 18, color: isRed ? '#dc2626' : '#1a1a2e' }}>{card.suit}</span>
          <span style={{ position: 'absolute', bottom: 2, right: 3, fontSize: 10, fontWeight: 900, color: isRed ? '#dc2626' : '#1a1a2e', lineHeight: 1, transform: 'rotate(180deg)' }}>{card.rank}</span>
        </>
      )}
      {faceDown && <span style={{ fontSize: 20, color: '#7c3aed' }}>♠</span>}
    </div>
  )
}

// ─── AI logic ────────────────────────────────────────────────────────────────

function botDiscard(hand: Card[]): Card {
  // Discard highest value unmatched card
  const sorted = [...hand].sort((a, b) => b.value - a.value)
  return sorted[0]
}

function botShouldDraw(topDiscard: Card, hand: Card[]): boolean {
  // Draw from discard if it completes a set or run
  for (let i = 0; i < hand.length - 1; i++) {
    for (let j = i + 1; j < hand.length; j++) {
      if (isSet([hand[i], hand[j], topDiscard]) || isRun([hand[i], hand[j], topDiscard])) return true
    }
  }
  return false
}

// ─── Main component ───────────────────────────────────────────────────────────

type Phase = 'playing' | 'declare' | 'result'

export default function RummyScreen() {
  const navigate = useNavigate()
  const [stockPile, setStockPile] = useState<Card[]>([])
  const [discardPile, setDiscardPile] = useState<Card[]>([])
  const [playerHand, setPlayerHand] = useState<Card[]>([])
  const [botHand, setBotHand] = useState<Card[]>([])
  const [current, setCurrent] = useState<'player' | 'bot'>('player')
  const [phase, setPhase] = useState<'draw' | 'discard'>('draw')
  const [gamePhase, setGamePhase] = useState<Phase>('playing')
  const [selected, setSelected] = useState<Set<number>>(new Set())
  const [message, setMessage] = useState('Draw a card to start!')
  const [result, setResult] = useState('')
  const [, setSelectedDiscardCard] = useState<Card | null>(null)

  useEffect(() => { startGame() }, [])

  function startGame() {
    const deck = shuffle(createDeck())
    const ph = deck.splice(0, 13)
    const bh = deck.splice(0, 13)
    const disc = [deck.splice(0, 1)[0]]

    setStockPile(deck)
    setPlayerHand(ph)
    setBotHand(bh)
    setDiscardPile(disc)
    setCurrent('player')
    setPhase('draw')
    setGamePhase('playing')
    setSelected(new Set())
    setMessage('Draw a card to start your turn!')
    setSelectedDiscardCard(null)
  }

  function drawFromStock() {
    if (phase !== 'draw' || current !== 'player') return
    setStockPile(prev => {
      if (prev.length === 0) return prev
      const [drawn, ...rest] = prev
      setPlayerHand(h => [...h, drawn])
      setMessage(`Drew ${drawn.rank}${drawn.suit}. Now discard a card.`)
      setPhase('discard')
      return rest
    })
  }

  function drawFromDiscard() {
    if (phase !== 'draw' || current !== 'player') return
    const top = discardPile[discardPile.length - 1]
    if (!top) return
    setDiscardPile(prev => prev.slice(0, -1))
    setPlayerHand(h => [...h, top])
    setMessage(`Picked ${top.rank}${top.suit}. Now discard a card.`)
    setPhase('discard')
  }

  function toggleSelect(id: number) {
    if (phase !== 'discard' || current !== 'player') return
    setSelected(prev => {
      const n = new Set(prev)
      n.has(id) ? n.delete(id) : n.add(id)
      return n
    })
  }

  function discardSelected() {
    if (selected.size !== 1) { setMessage('Select exactly 1 card to discard.'); return }
    const id = [...selected][0]
    const card = playerHand.find(c => c.id === id)!
    setPlayerHand(h => h.filter(c => c.id !== id))
    setDiscardPile(p => [...p, card])
    setSelected(new Set())
    setMessage("Bot's turn…")
    setCurrent('bot')
    setPhase('draw')
    setTimeout(doBotTurn, 900)
  }

  function doBotTurn() {
    setStockPile(stock => {
      setDiscardPile(disc => {
        setBotHand(bh => {
          const top = disc[disc.length - 1]
          let drawn: Card
          let newStock = [...stock]
          let newDisc = [...disc]

          if (top && botShouldDraw(top, bh)) {
            drawn = top
            newDisc = disc.slice(0, -1)
          } else {
            if (newStock.length === 0) return bh
            drawn = newStock[0]
            newStock = newStock.slice(1)
          }

          const newHand = [...bh, drawn]
          const discard = botDiscard(newHand)
          const finalHand = newHand.filter(c => c.id !== discard.id)

          setStockPile(newStock)
          setDiscardPile([...newDisc, discard])
          setCurrent('player')
          setPhase('draw')
          setMessage(`Bot discarded ${discard.rank}${discard.suit}. Your turn — draw a card!`)
          return finalHand
        })
        return disc
      })
      return stock
    })
  }

  function handleDeclare() {
    // Validate player hand (need all 13 cards in valid melds)
    const hand = [...playerHand]
    const remaining = cardPoints(hand)

    // Simple: if points ≤ 10, valid declare
    if (remaining <= 10) {
      const botPts = cardPoints(botHand)
      setResult(`You win! Your points: ${remaining}, Bot points: ${botPts}`)
    } else {
      const botPts = cardPoints(botHand)
      setResult(`Invalid declare! You lose. Your: ${remaining}pts, Bot: ${botPts}pts`)
    }
    setGamePhase('result')
  }

  const topDiscard = discardPile[discardPile.length - 1]
  const isPlayerTurn = current === 'player' && gamePhase === 'playing'

  // Arrange player hand by suit then rank
  const sortedHand = [...playerHand].sort((a, b) => {
    if (a.suit !== b.suit) return a.suit.localeCompare(b.suit)
    return RANK_ORDER[a.rank] - RANK_ORDER[b.rank]
  })

  return (
    <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', background: '#0a0f1a', overflow: 'hidden' }}>

      {/* Top bar */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px 14px', borderBottom: '1px solid #1a1a30', background: '#0d0d20', flexShrink: 0 }}>
        <button onClick={() => navigate('/dashboard')} style={{ background: 'none', border: 'none', color: '#a855f7', fontSize: 20, cursor: 'pointer', padding: 0 }}>‹</button>
        <span style={{ flex: 1, color: '#fff', fontWeight: 800, fontSize: 15 }}>🎴 Rummy</span>
        <span style={{ color: '#6b7280', fontSize: 11 }}>13-Card</span>
      </div>

      {/* Bot hand */}
      <div style={{ background: '#0d0d20', padding: '8px 12px', flexShrink: 0, borderBottom: '1px solid #1a1a30' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
          <span style={{ color: '#9ca3af', fontSize: 11, fontWeight: 700 }}>🤖 BOT ({botHand.length} cards)</span>
          {current === 'bot' && <span style={{ color: '#a855f7', fontSize: 11 }}>thinking…</span>}
        </div>
        <div style={{ display: 'flex', gap: 2, overflowX: 'auto', paddingBottom: 2 }}>
          {botHand.map((_, i) => <CardFace key={i} faceDown />)}
        </div>
      </div>

      {/* Center: draw piles + message */}
      <div style={{ padding: '10px 14px', background: '#080818', flexShrink: 0 }}>
        <div style={{ color: '#9ca3af', fontSize: 12, textAlign: 'center', marginBottom: 10 }}>{message}</div>
        <div style={{ display: 'flex', gap: 16, justifyContent: 'center', alignItems: 'center' }}>
          {/* Stock */}
          <div style={{ textAlign: 'center' }}>
            <div style={{ color: '#6b7280', fontSize: 9, marginBottom: 4 }}>STOCK ({stockPile.length})</div>
            <button onClick={drawFromStock} disabled={!isPlayerTurn || phase !== 'draw'} style={{ background: 'none', border: 'none', cursor: isPlayerTurn && phase === 'draw' ? 'pointer' : 'default', opacity: isPlayerTurn && phase === 'draw' ? 1 : 0.5 }}>
              <CardFace faceDown />
            </button>
          </div>

          {/* Discard */}
          <div style={{ textAlign: 'center' }}>
            <div style={{ color: '#6b7280', fontSize: 9, marginBottom: 4 }}>DISCARD</div>
            <button onClick={drawFromDiscard} disabled={!isPlayerTurn || phase !== 'draw' || !topDiscard} style={{ background: 'none', border: 'none', cursor: isPlayerTurn && phase === 'draw' && topDiscard ? 'pointer' : 'default', opacity: topDiscard ? 1 : 0.3 }}>
              <CardFace card={topDiscard} />
            </button>
          </div>

          {/* Declare button */}
          <div style={{ textAlign: 'center' }}>
            <div style={{ color: '#6b7280', fontSize: 9, marginBottom: 4 }}>ACTION</div>
            <button
              onClick={handleDeclare}
              disabled={!isPlayerTurn}
              style={{
                width: 42, height: 60, borderRadius: 7,
                background: isPlayerTurn ? 'linear-gradient(135deg,#a855f7,#ec4899)' : '#1a1a30',
                border: 'none', color: '#fff',
                fontWeight: 900, fontSize: 10, cursor: isPlayerTurn ? 'pointer' : 'default',
                opacity: isPlayerTurn ? 1 : 0.4,
              }}
            >DECL<br />ARE</button>
          </div>
        </div>
      </div>

      {/* Player hand */}
      <div style={{ flex: 1, overflow: 'hidden', background: '#050510', padding: '8px 10px 0' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
          <span style={{ color: '#a855f7', fontSize: 11, fontWeight: 700 }}>YOUR HAND ({playerHand.length} cards)</span>
          {selected.size > 0 && (
            <button
              onClick={discardSelected}
              style={{
                background: '#ef4444', border: 'none', borderRadius: 6,
                color: '#fff', fontSize: 10, fontWeight: 800, padding: '4px 10px', cursor: 'pointer',
              }}
            >DISCARD ({selected.size})</button>
          )}
        </div>
        <div style={{ display: 'flex', gap: 4, overflowX: 'auto', paddingBottom: 8, alignItems: 'flex-end' }}>
          {sortedHand.map(card => (
            <CardFace
              key={card.id}
              card={card}
              selected={selected.has(card.id)}
              onClick={() => toggleSelect(card.id)}
            />
          ))}
        </div>
      </div>

      {/* Phase indicator */}
      <div style={{
        padding: '8px 14px', background: '#0d0d20', borderTop: '1px solid #1a1a30',
        display: 'flex', gap: 8, justifyContent: 'center', flexShrink: 0,
      }}>
        {['draw', 'discard'].map(p => (
          <div key={p} style={{
            padding: '4px 16px', borderRadius: 20, fontSize: 10, fontWeight: 700,
            background: phase === p && isPlayerTurn ? '#a855f722' : '#1a1a30',
            color: phase === p && isPlayerTurn ? '#a855f7' : '#4b5563',
            border: `1px solid ${phase === p && isPlayerTurn ? '#a855f7' : '#2a2a4a'}`,
          }}>{p.toUpperCase()}</div>
        ))}
      </div>

      {/* Result overlay */}
      {gamePhase === 'result' && (
        <div style={{ position: 'absolute', inset: 0, zIndex: 50, background: '#00000099', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div style={{
            background: '#0d0d20', borderRadius: 20, padding: 28, textAlign: 'center',
            border: '1px solid #a855f7', boxShadow: '0 0 40px #a855f744', width: 260,
          }}>
            <div style={{ fontSize: 52 }}>{result.includes('win') ? '🏆' : '😔'}</div>
            <div style={{ color: '#fff', fontWeight: 900, fontSize: 16, margin: '12px 0 20px' }}>{result}</div>
            <div style={{ display: 'flex', gap: 10 }}>
              <button onClick={() => navigate('/dashboard')} style={{ flex: 1, padding: '12px 0', borderRadius: 12, background: '#1a1a30', border: '1px solid #2a2a4a', color: '#9ca3af', fontWeight: 700, fontSize: 13, cursor: 'pointer' }}>Home</button>
              <button onClick={startGame} style={{ flex: 1, padding: '12px 0', borderRadius: 12, background: 'linear-gradient(135deg,#a855f7,#ec4899)', border: 'none', color: '#fff', fontWeight: 900, fontSize: 13, cursor: 'pointer' }}>Play Again</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
