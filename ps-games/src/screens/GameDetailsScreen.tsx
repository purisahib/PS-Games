import { useNavigate, useParams } from 'react-router-dom'
import TopBar from '../components/TopBar'

const GAMES: Record<string, {
  name: string; emoji: string; desc: string; players: string;
  mode: string; rating: number; category: string; available: boolean
}> = {
  ludo: {
    name: 'Ludo', emoji: '🎲',
    desc: 'Ludo is a classic board game for 2-4 players. Roll the dice, move your tokens and be the first to reach the center.',
    players: '2-4', mode: 'Offline / Online', rating: 4.8,
    category: 'Board Game', available: true,
  },
  chess: {
    name: 'Chess', emoji: '♟️',
    desc: 'Chess is a strategic board game played on an 8x8 grid. Outmaneuver your opponent and checkmate their king.',
    players: '2', mode: 'Offline / Online', rating: 4.7,
    category: 'Strategy Game', available: true,
  },
}

export default function GameDetailsScreen() {
  const navigate = useNavigate()
  const { id = 'ludo' } = useParams()
  const game = GAMES[id] ?? GAMES.ludo

  return (
    <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', background: '#0a0a1a', overflow: 'hidden' }}>
      <TopBar showBack title={game.name} />

      <div style={{ flex: 1, overflowY: 'auto' }}>
        {/* Hero */}
        <div style={{
          background: 'linear-gradient(135deg, #1a0a3e, #0d1a3a)',
          margin: 14, borderRadius: 16,
          padding: 24, textAlign: 'center',
          border: '1px solid #a855f733',
          position: 'relative',
        }}>
          <button style={{
            position: 'absolute', top: 12, right: 12,
            background: 'none', border: 'none', fontSize: 22, cursor: 'pointer',
          }}>🤍</button>
          <div style={{ fontSize: 80, marginBottom: 8 }}>{game.emoji}</div>
          <h2 style={{ fontSize: 24, fontWeight: 900, margin: 0, color: '#fff' }}>{game.name}</h2>
          <div style={{ fontSize: 11, color: '#a855f7', marginTop: 4 }}>{game.category}</div>
        </div>

        {/* Description */}
        <div style={{ margin: '0 14px 14px', color: '#9ca3af', fontSize: 13, lineHeight: 1.6 }}>
          {game.desc}
        </div>

        {/* Stats row */}
        <div style={{
          display: 'flex', margin: '0 14px 16px', gap: 10,
        }}>
          {[
            { label: 'Players', value: game.players },
            { label: 'Mode', value: game.mode },
            { label: 'Rating', value: `⭐ ${game.rating}` },
          ].map((s) => (
            <div key={s.label} style={{
              flex: 1, background: '#1a1a30', border: '1px solid #2a2a4a',
              borderRadius: 10, padding: '10px 8px', textAlign: 'center',
            }}>
              <div style={{ fontSize: 12, fontWeight: 700 }}>{s.value}</div>
              <div style={{ fontSize: 10, color: '#6b7280', marginTop: 2 }}>{s.label}</div>
            </div>
          ))}
        </div>

        {/* Select Mode label */}
        <div style={{ margin: '0 14px 12px', fontWeight: 700, fontSize: 13, color: '#a855f7', letterSpacing: 1 }}>
          SELECT MODE
        </div>

        {/* PLAY NOW */}
        <div style={{ margin: '0 14px 16px' }}>
          {game.available ? (
            <button
              onClick={() => navigate(id === 'ludo' ? '/ludo/mode' : id === 'chess' ? '/chess/mode' : `/game/${id}/mode`)}
              style={{
                width: '100%', padding: 16,
                background: 'linear-gradient(135deg, #a855f7, #ec4899)',
                border: 'none', borderRadius: 12,
                color: '#fff', fontSize: 16, fontWeight: 900,
                cursor: 'pointer', letterSpacing: 2,
                boxShadow: '0 4px 20px #a855f744',
              }}
            >PLAY NOW</button>
          ) : (
            <button disabled style={{
              width: '100%', padding: 16,
              background: '#1a1a30', border: '1px solid #2a2a4a',
              borderRadius: 12, color: '#4b5563', fontSize: 16,
              fontWeight: 900, cursor: 'not-allowed', letterSpacing: 2,
            }}>COMING SOON</button>
          )}
        </div>

        {/* Bottom links */}
        <div style={{
          display: 'flex', justifyContent: 'space-around',
          padding: '0 14px 24px',
        }}>
          {[{ icon: '📖', label: 'Rules' }, { icon: '🏅', label: 'Leaderboard' }, { icon: '🏆', label: 'Achievements' }].map((l) => (
            <button key={l.label} style={{
              display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6,
              background: 'none', border: 'none', color: '#9ca3af', cursor: 'pointer', fontSize: 11,
            }}>
              <span style={{ fontSize: 24 }}>{l.icon}</span>
              {l.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
