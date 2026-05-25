import { usePlayerStore } from '../store/playerStore'

export default function CoinDisplay() {
  const { coins, gems } = usePlayerStore()
  return (
    <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
      <div style={{
        display: 'flex', alignItems: 'center', gap: 4,
        background: '#ffffff10', borderRadius: 20, padding: '4px 10px',
      }}>
        <span style={{ fontSize: 14 }}>🪙</span>
        <span style={{ fontSize: 12, fontWeight: 700, color: '#fbbf24' }}>
          {coins.toLocaleString()}
        </span>
      </div>
      <div style={{
        display: 'flex', alignItems: 'center', gap: 4,
        background: '#ffffff10', borderRadius: 20, padding: '4px 10px',
      }}>
        <span style={{ fontSize: 14 }}>💎</span>
        <span style={{ fontSize: 12, fontWeight: 700, color: '#06b6d4' }}>
          {gems.toLocaleString()}
        </span>
      </div>
    </div>
  )
}
