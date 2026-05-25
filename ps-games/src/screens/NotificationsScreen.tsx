import { useState } from 'react'
import TopBar from '../components/TopBar'

type Tab = 'All' | 'Rewards' | 'Offers' | 'System'

const NOTIFS = [
  { tab: 'Rewards', icon: '🎁', title: 'Daily Reward Claimed', body: 'You have claimed 500 coins', time: 'Just now', unread: true },
  { tab: 'Rewards', icon: '🪙', title: 'Ad Watch Reward', body: 'You earned 250 coins', time: '10m ago', unread: false },
  { tab: 'System', icon: '🏆', title: 'Tournament Reminder', body: 'Ludo Master Cup starting soon', time: '1h ago', unread: false },
  { tab: 'Offers', icon: '⚡', title: 'Special Offer', body: 'Mega coin sale is live!', time: '2h ago', unread: false },
  { tab: 'System', icon: 'ℹ️', title: 'System Update', body: 'New update is available', time: '4h ago', unread: false },
]

export default function NotificationsScreen() {
  const [active, setActive] = useState<Tab>('All')

  const filtered = NOTIFS.filter((n) => active === 'All' || n.tab === active)

  return (
    <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', background: '#0a0a1a', overflow: 'hidden' }}>
      <TopBar showBack title="NOTIFICATIONS" showCoins={false} showNotif={false} />

      {/* Tabs */}
      <div style={{
        display: 'flex', gap: 6, padding: '10px 14px',
        background: '#0d0d20', borderBottom: '1px solid #1a1a30', flexShrink: 0,
      }}>
        {(['All', 'Rewards', 'Offers', 'System'] as Tab[]).map((t) => (
          <button key={t} onClick={() => setActive(t)} style={{
            padding: '6px 14px', borderRadius: 20,
            background: active === t ? 'linear-gradient(135deg, #a855f7, #ec4899)' : '#1a1a30',
            border: 'none', color: active === t ? '#fff' : '#6b7280',
            fontSize: 11, fontWeight: 700, cursor: 'pointer',
          }}>{t}</button>
        ))}
      </div>

      <div style={{ flex: 1, overflowY: 'auto' }}>
        {filtered.map((n, i) => (
          <div key={i} style={{
            display: 'flex', alignItems: 'flex-start', gap: 12,
            padding: '14px 16px',
            borderBottom: '1px solid #0d0d20',
            background: n.unread ? '#0d0d20' : 'transparent',
          }}>
            <div style={{
              width: 40, height: 40, borderRadius: '50%',
              background: '#1a1a30', border: '1px solid #2a2a4a',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: 18, flexShrink: 0,
            }}>{n.icon}</div>
            <div style={{ flex: 1 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <span style={{ fontSize: 13, fontWeight: n.unread ? 700 : 500 }}>{n.title}</span>
                <span style={{ fontSize: 10, color: '#6b7280', flexShrink: 0, marginLeft: 8 }}>{n.time}</span>
              </div>
              <div style={{ fontSize: 11, color: '#6b7280', marginTop: 3 }}>{n.body}</div>
            </div>
            {n.unread && (
              <div style={{
                width: 8, height: 8, borderRadius: '50%',
                background: '#a855f7', flexShrink: 0, marginTop: 6,
              }} />
            )}
          </div>
        ))}
      </div>

      {/* Mark all read */}
      <div style={{ padding: '12px 14px', borderTop: '1px solid #1a1a30', background: '#0a0a1a' }}>
        <button style={{
          width: '100%',
          background: '#1a1a30', border: '1px solid #2a2a4a',
          borderRadius: 10, padding: '12px',
          color: '#a855f7', fontWeight: 700, fontSize: 12, cursor: 'pointer',
        }}>MARK ALL AS READ ✓</button>
      </div>
    </div>
  )
}
