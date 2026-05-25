interface GameCardProps {
  name: string
  emoji: string
  rating: number
  available: boolean
  onPlay?: () => void
}

export default function GameCard({ name, emoji, rating, available, onPlay }: GameCardProps) {
  return (
    <div
      onClick={onPlay}
      style={{
        background: 'linear-gradient(135deg, #1a1a30, #12122a)',
        border: `1px solid ${available ? '#a855f744' : '#ffffff10'}`,
        borderRadius: 12,
        padding: 10,
        cursor: 'pointer',
        position: 'relative',
        minWidth: 100,
        flexShrink: 0,
      }}
    >
      {!available && (
        <span style={{
          position: 'absolute', top: 6, right: 6,
          fontSize: 8, background: '#ffffff22', color: '#6b7280',
          padding: '2px 5px', borderRadius: 4, fontWeight: 700,
        }}>SOON</span>
      )}
      <div style={{
        fontSize: 36, textAlign: 'center', marginBottom: 6,
        filter: available ? 'none' : 'grayscale(1) opacity(0.5)',
      }}>{emoji}</div>
      <div style={{ fontSize: 11, fontWeight: 700, color: available ? '#fff' : '#6b7280', textAlign: 'center' }}>
        {name}
      </div>
      <div style={{ fontSize: 10, color: '#f59e0b', textAlign: 'center', marginTop: 2 }}>
        ★ {rating.toFixed(1)}
      </div>
    </div>
  )
}
