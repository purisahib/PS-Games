import { useNavigate, useLocation } from 'react-router-dom'
import { usePlayerStore } from '../store/playerStore'
import { useEffect, useRef } from 'react'

export default function ResultScreen() {
  const navigate = useNavigate()
  const location = useLocation()
  const { addCoins, addGems, addWin, addMatch } = usePlayerStore()
  const credited = useRef(false)

  const state = (location.state as { winner?: string; coinsEarned?: number; gemsEarned?: number } | null) ?? {}
  const winner = state.winner ?? 'RED'
  const coinsEarned = state.coinsEarned ?? 500
  const gemsEarned = state.gemsEarned ?? 120

  useEffect(() => {
    if (credited.current) return
    credited.current = true
    addMatch()
    addWin()
    addCoins(coinsEarned)
    addGems(gemsEarned)
  }, [addCoins, addGems, addMatch, addWin, coinsEarned, gemsEarned])

  return (
    <div style={{
      width: '100%', height: '100%',
      background: 'radial-gradient(ellipse at center, #1a0a3e 0%, #0a0a1a 70%)',
      display: 'flex', flexDirection: 'column',
      alignItems: 'center', justifyContent: 'center',
      position: 'relative',
    }}>
      {/* Glow */}
      <div style={{
        position: 'absolute', width: 200, height: 200,
        background: '#f59e0b33', borderRadius: '50%',
        filter: 'blur(60px)',
      }} />

      {/* Crown */}
      <div style={{ fontSize: 80, marginBottom: 8, position: 'relative', zIndex: 1 }}>👑</div>

      <div style={{
        fontSize: 38, fontWeight: 900, color: '#f59e0b',
        textShadow: '0 0 30px #f59e0b88', position: 'relative', zIndex: 1,
      }}>YOU WIN!</div>

      <div style={{ fontSize: 14, color: '#ffffff88', marginTop: 6, marginBottom: 32 }}>
        {winner} won the match!
      </div>

      {/* Coins earned */}
      <div style={{
        background: '#1a1a30', border: '1px solid #a855f744',
        borderRadius: 16, padding: '16px 32px', marginBottom: 32,
        textAlign: 'center',
      }}>
        <div style={{ fontSize: 12, color: '#6b7280', marginBottom: 10 }}>Coins Earned</div>
        <div style={{ display: 'flex', gap: 32, alignItems: 'center' }}>
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: 28, fontWeight: 900, color: '#fbbf24' }}>+{coinsEarned}</div>
            <div style={{ fontSize: 11, color: '#6b7280', marginTop: 2 }}>🪙 Coins</div>
          </div>
          <div style={{ width: 1, height: 40, background: '#2a2a4a' }} />
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: 28, fontWeight: 900, color: '#06b6d4' }}>+{gemsEarned}</div>
            <div style={{ fontSize: 11, color: '#6b7280', marginTop: 2 }}>💎 Gems</div>
          </div>
        </div>
      </div>

      {/* Buttons */}
      <div style={{ display: 'flex', gap: 12, width: '80%' }}>
        <button
          onClick={() => navigate('/game/ludo/mode')}
          style={{
            flex: 1, padding: '14px',
            background: 'linear-gradient(135deg, #a855f7, #ec4899)',
            border: 'none', borderRadius: 12,
            color: '#fff', fontWeight: 800, fontSize: 13, cursor: 'pointer',
          }}>PLAY AGAIN</button>
        <button
          onClick={() => navigate('/dashboard')}
          style={{
            flex: 1, padding: '14px',
            background: '#1a1a30', border: '1px solid #2a2a4a',
            borderRadius: 12, color: '#fff',
            fontWeight: 800, fontSize: 13, cursor: 'pointer',
          }}>HOME</button>
      </div>

      {/* Share */}
      <button style={{
        marginTop: 16, background: 'none', border: 'none',
        color: '#6b7280', fontSize: 13, cursor: 'pointer',
        display: 'flex', alignItems: 'center', gap: 6,
      }}>
        SHARE ↗
      </button>
    </div>
  )
}
