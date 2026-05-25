import BottomNav from '../components/BottomNav'
import TopBar from '../components/TopBar'

const upcoming = [
  { name: 'Ludo Master Cup', entry: 300, time: '0h : 15m', emoji: '🎲' },
  { name: 'Chess Grand League', entry: 300, time: '0h : 45m', emoji: '♟️' },
  { name: 'Teen Patti Battle', entry: 200, time: '0h : 05m', emoji: '🃏' },
]

export default function TournamentsScreen() {
  return (
    <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', background: '#0a0a1a', overflow: 'hidden' }}>
      <TopBar title="TOURNAMENTS" />

      <div style={{ flex: 1, overflowY: 'auto', paddingBottom: 68 }}>
        {/* Featured */}
        <div style={{
          margin: 14,
          background: 'linear-gradient(135deg, #1a0a3e, #3a0a1e)',
          border: '1px solid #a855f744',
          borderRadius: 16, padding: 16,
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 }}>
            <div>
              <div style={{ fontSize: 10, color: '#a855f7', fontWeight: 700, letterSpacing: 1 }}>WEEKLY CHAMPIONSHIP</div>
              <div style={{ fontSize: 16, fontWeight: 800, marginTop: 4 }}>Win Big Rewards</div>
            </div>
            <span style={{ fontSize: 32 }}>🏆</span>
          </div>
          <div style={{
            background: '#22c55e22', border: '1px solid #22c55e44',
            borderRadius: 6, padding: '4px 10px', display: 'inline-block',
            fontSize: 11, color: '#22c55e', fontWeight: 700, marginBottom: 12,
          }}>ACTIVE</div>
          <button style={{
            width: '100%',
            background: 'linear-gradient(135deg, #a855f7, #ec4899)',
            border: 'none', borderRadius: 10, padding: '12px',
            color: '#fff', fontWeight: 800, fontSize: 14, cursor: 'pointer',
          }}>JOIN NOW — FREE</button>
        </div>

        {/* Upcoming */}
        <div style={{ padding: '0 14px' }}>
          <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 12 }}>Upcoming Tournaments</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {upcoming.map((t) => (
              <div key={t.name} style={{
                background: '#0d0d20', border: '1px solid #1a1a30',
                borderRadius: 12, padding: '12px 14px',
                display: 'flex', alignItems: 'center', gap: 12,
              }}>
                <div style={{
                  width: 44, height: 44, borderRadius: 10,
                  background: '#1a1a30', display: 'flex',
                  alignItems: 'center', justifyContent: 'center', fontSize: 24,
                }}>{t.emoji}</div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 700, fontSize: 13 }}>{t.name}</div>
                  <div style={{ fontSize: 11, color: '#6b7280', marginTop: 2 }}>
                    Entry: {t.entry} 🪙 &nbsp;|&nbsp; Starts in: {t.time}
                  </div>
                </div>
                <button style={{
                  background: 'linear-gradient(135deg, #a855f7, #ec4899)',
                  border: 'none', borderRadius: 20,
                  padding: '8px 14px', color: '#fff',
                  fontSize: 11, fontWeight: 700, cursor: 'pointer',
                }}>JOIN</button>
              </div>
            ))}
          </div>
        </div>

        {/* Leaderboard link */}
        <div style={{ margin: 14 }}>
          <button style={{
            width: '100%',
            background: '#0d0d20', border: '1px solid #2a2a4a',
            borderRadius: 12, padding: '14px',
            color: '#a855f7', fontWeight: 700, fontSize: 13, cursor: 'pointer',
          }}>View Leaderboard 🏅</button>
        </div>
      </div>

      <BottomNav />
    </div>
  )
}
