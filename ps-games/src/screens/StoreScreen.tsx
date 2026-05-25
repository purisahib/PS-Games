import TopBar from '../components/TopBar'
import { usePlayerStore } from '../store/playerStore'

const COIN_PACKS = [
  { coins: '10K', price: '₹79', color: '#fbbf24', popular: false },
  { coins: '50K', price: '₹199', color: '#f59e0b', popular: true },
  { coins: '100K', price: '₹299', color: '#d97706', popular: false },
]

const GEM_PACKS = [
  { gems: '500', price: '₹79', color: '#06b6d4', popular: false },
  { gems: '1,200', price: '₹169', color: '#0891b2', popular: true },
  { gems: '2,500', price: '₹299', color: '#0e7490', popular: false },
]

export default function StoreScreen() {
  const { addCoins, addGems } = usePlayerStore()

  return (
    <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', background: '#0a0a1a', overflow: 'hidden' }}>
      <TopBar showBack title="STORE" />

      <div style={{ flex: 1, overflowY: 'auto', padding: '14px' }}>
        {/* Coin packs */}
        <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 12 }}>💰 Coins Packs</div>
        <div style={{ display: 'flex', gap: 10, marginBottom: 20 }}>
          {COIN_PACKS.map((p) => (
            <PackCard
              key={p.coins}
              icon="🪙"
              value={p.coins}
              price={p.price}
              color={p.color}
              popular={p.popular}
              onBuy={() => addCoins(parseInt(p.coins.replace('K', '000')))}
            />
          ))}
        </div>

        {/* Gem packs */}
        <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 12 }}>💎 Gems Packs</div>
        <div style={{ display: 'flex', gap: 10, marginBottom: 20 }}>
          {GEM_PACKS.map((p) => (
            <PackCard
              key={p.gems}
              icon="💎"
              value={p.gems}
              price={p.price}
              color={p.color}
              popular={p.popular}
              onBuy={() => addGems(parseInt(p.gems.replace(',', '')))}
            />
          ))}
        </div>

        {/* Special offers */}
        <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 12 }}>⚡ Special Offers</div>
        <div style={{
          background: 'linear-gradient(135deg, #1a0a3e, #0d1a3a)',
          border: '1px solid #a855f744', borderRadius: 14, padding: 14,
          display: 'flex', alignItems: 'center', gap: 12,
        }}>
          <div style={{
            width: 48, height: 48, borderRadius: 10,
            background: '#22c55e22', border: '1px solid #22c55e44',
            display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 24,
          }}>🚫</div>
          <div style={{ flex: 1 }}>
            <div style={{ fontWeight: 700, fontSize: 13 }}>No Ads Pack</div>
            <div style={{ fontSize: 11, color: '#6b7280', marginTop: 2 }}>Play without any ads</div>
          </div>
          <button style={{
            background: 'linear-gradient(135deg, #22c55e, #16a34a)',
            border: 'none', borderRadius: 20,
            padding: '8px 14px', color: '#fff',
            fontWeight: 700, fontSize: 12, cursor: 'pointer',
          }}>₹169</button>
        </div>
      </div>
    </div>
  )
}

function PackCard({ icon, value, price, color, popular, onBuy }: {
  icon: string; value: string; price: string; color: string; popular: boolean; onBuy: () => void
}) {
  return (
    <div style={{
      flex: 1,
      background: popular ? `linear-gradient(135deg, ${color}22, #1a1a30)` : '#0d0d20',
      border: `1px solid ${popular ? color + '66' : '#1a1a30'}`,
      borderRadius: 14, padding: '12px 8px', textAlign: 'center',
      position: 'relative',
    }}>
      {popular && (
        <div style={{
          position: 'absolute', top: -8, left: '50%', transform: 'translateX(-50%)',
          background: color, borderRadius: 10,
          padding: '2px 8px', fontSize: 8, fontWeight: 900, color: '#000',
          whiteSpace: 'nowrap',
        }}>POPULAR</div>
      )}
      <div style={{ fontSize: 30, marginBottom: 6 }}>{icon}</div>
      <div style={{ fontSize: 16, fontWeight: 900, color }}>{value}</div>
      <div style={{ fontSize: 10, color: '#6b7280', marginBottom: 10 }}>
        {icon === '🪙' ? 'Coins' : 'Gems'}
      </div>
      <button onClick={onBuy} style={{
        width: '100%',
        background: popular ? color : '#1a1a30',
        border: `1px solid ${popular ? color : '#2a2a4a'}`,
        borderRadius: 8, padding: '8px 4px',
        color: popular ? '#000' : '#fff',
        fontWeight: 800, fontSize: 11, cursor: 'pointer',
      }}>{price}</button>
    </div>
  )
}
