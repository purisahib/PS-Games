import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import BottomNav from '../components/BottomNav'
import GameCard from '../components/GameCard'

type Category = 'all' | 'board' | 'card' | 'classic' | 'strategy'

const games = [
  { id: 'ludo', name: 'Ludo', emoji: '🎲', rating: 4.8, category: 'board' as Category, available: true },
  { id: 'chess', name: 'Chess', emoji: '♟️', rating: 4.7, category: 'board' as Category, available: false },
  { id: 'carrom', name: 'Carrom', emoji: '🪃', rating: 4.6, category: 'board' as Category, available: false },
  { id: 'checkers', name: 'Checkers', emoji: '⚫', rating: 4.5, category: 'board' as Category, available: false },
  { id: 'teen-patti', name: 'Teen Patti', emoji: '🃏', rating: 4.6, category: 'card' as Category, available: false },
  { id: 'poker', name: 'Poker', emoji: '🂡', rating: 4.5, category: 'card' as Category, available: false },
  { id: 'rummy', name: 'Rummy', emoji: '🀄', rating: 4.5, category: 'card' as Category, available: false },
  { id: 'snake-ladder', name: 'Snake & Ladder', emoji: '🐍', rating: 4.5, category: 'classic' as Category, available: false },
  { id: 'sholo-guti', name: 'Sholo Guti', emoji: '⭕', rating: 4.6, category: 'classic' as Category, available: false },
  { id: 'monopoly', name: 'Monopoly', emoji: '🏠', rating: 4.7, category: 'strategy' as Category, available: false },
  { id: 'carcassonne', name: 'Carcassonne', emoji: '🏰', rating: 4.6, category: 'strategy' as Category, available: false },
  { id: 'ticket-to-ride', name: 'Ticket to Ride', emoji: '🚂', rating: 4.5, category: 'strategy' as Category, available: false },
  { id: 'splendor', name: 'Splendor', emoji: '💎', rating: 4.6, category: 'strategy' as Category, available: false },
  { id: 'star-realms', name: 'Star Realms', emoji: '🚀', rating: 4.6, category: 'strategy' as Category, available: false },
]

const cats: { key: Category; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'board', label: 'Board' },
  { key: 'card', label: 'Card' },
  { key: 'classic', label: 'Classic' },
  { key: 'strategy', label: 'Strategy' },
]

export default function GamesLibraryScreen() {
  const navigate = useNavigate()
  const [active, setActive] = useState<Category>('all')
  const [search, setSearch] = useState('')

  const filtered = games.filter((g) =>
    (active === 'all' || g.category === active) &&
    g.name.toLowerCase().includes(search.toLowerCase())
  )

  return (
    <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', background: '#0a0a1a', overflow: 'hidden' }}>
      {/* Header */}
      <div style={{
        padding: '14px 16px 10px',
        background: '#0d0d20',
        borderBottom: '1px solid #1a1a30',
        flexShrink: 0,
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
          <span style={{
            fontSize: 16,
            fontWeight: 900,
            background: 'linear-gradient(135deg, #06b6d4, #a855f7)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            letterSpacing: 2,
          }}>GAMES LIBRARY</span>
        </div>
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search games..."
          style={{
            width: '100%',
            background: '#1a1a30',
            border: '1px solid #2a2a4a',
            borderRadius: 20,
            padding: '8px 14px',
            color: '#fff',
            fontSize: 13,
            outline: 'none',
          }}
        />
      </div>

      {/* Category tabs */}
      <div style={{
        display: 'flex',
        gap: 8,
        padding: '10px 16px',
        overflowX: 'auto',
        flexShrink: 0,
        background: '#0d0d20',
      }}>
        {cats.map((c) => (
          <button
            key={c.key}
            onClick={() => setActive(c.key)}
            style={{
              padding: '6px 14px',
              borderRadius: 20,
              border: 'none',
              fontSize: 12,
              fontWeight: 700,
              cursor: 'pointer',
              whiteSpace: 'nowrap',
              background: active === c.key
                ? 'linear-gradient(135deg, #a855f7, #ec4899)'
                : '#1a1a30',
              color: active === c.key ? '#fff' : '#6b7280',
            }}
          >{c.label}</button>
        ))}
      </div>

      {/* Grid */}
      <div style={{
        flex: 1,
        overflowY: 'auto',
        padding: '10px 16px',
        paddingBottom: 80,
        display: 'grid',
        gridTemplateColumns: 'repeat(3, 1fr)',
        gap: 10,
        alignContent: 'start',
      }}>
        {filtered.map((g) => (
          <GameCard
            key={g.id}
            name={g.name}
            emoji={g.emoji}
            rating={g.rating}
            available={g.available}
            onPlay={() => navigate(`/game/${g.id}`)}
          />
        ))}
      </div>

      <BottomNav />
    </div>
  )
}
