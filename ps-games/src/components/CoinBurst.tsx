import { useEffect, useState } from 'react'

interface Props {
  coins: number
  gems?: number
  onDone: () => void
}

interface Particle { id: number; emoji: string; x: number; y: number; delay: number; size: number }

export default function CoinBurst({ coins, gems = 0, onDone }: Props) {
  const [particles, setParticles] = useState<Particle[]>([])

  useEffect(() => {
    const ps: Particle[] = []
    const total = 10
    for (let i = 0; i < total; i++) {
      const isCoin = i < 7
      ps.push({
        id: i,
        emoji: isCoin ? '🪙' : '💎',
        x: 35 + Math.random() * 30,
        y: 35 + Math.random() * 30,
        delay: Math.random() * 0.3,
        size: 18 + Math.random() * 14,
      })
    }
    setParticles(ps)
    const t = setTimeout(onDone, 1800)
    return () => clearTimeout(t)
  }, [onDone])

  return (
    <>
      <style>{`
        @keyframes cpFloat {
          0%   { opacity:0; transform:translate(0,0) scale(0.4); }
          15%  { opacity:1; transform:translate(0,-10px) scale(1.3); }
          60%  { opacity:1; transform:translate(var(--dx),var(--dy)) scale(1); }
          100% { opacity:0; transform:translate(var(--dx2),var(--dy2)) scale(0.7); }
        }
        @keyframes cbLabel {
          0%   { opacity:0; transform:translateY(20px) scale(0.6); }
          20%  { opacity:1; transform:translateY(-10px) scale(1.15); }
          60%  { opacity:1; transform:translateY(-40px) scale(1); }
          100% { opacity:0; transform:translateY(-90px) scale(0.85); }
        }
      `}</style>
      <div style={{ position:'absolute', inset:0, pointerEvents:'none', zIndex:70 }}>

        {/* Floating particles */}
        {particles.map(p => {
          const angle = (p.id / 10) * Math.PI * 2
          const dist  = 50 + Math.random() * 40
          const dx    = Math.cos(angle) * dist
          const dy    = Math.sin(angle) * dist - 80
          return (
            <div key={p.id} style={{
              position:'absolute',
              left: `${p.x}%`, top: `${p.y}%`,
              fontSize: p.size,
              // @ts-expect-error css vars
              '--dx': `${dx}px`, '--dy': `${dy}px`,
              '--dx2': `${dx * 1.5}px`, '--dy2': `${dy * 1.6 - 40}px`,
              animation: `cpFloat 1.6s ease-out ${p.delay}s both`,
            }}>
              {p.emoji}
            </div>
          )
        })}

        {/* Big label */}
        <div style={{
          position:'absolute', inset:0,
          display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center',
          animation:'cbLabel 1.8s ease-out both',
        }}>
          <div style={{ fontSize:36, fontWeight:900, color:'#fbbf24', textShadow:'0 0 24px #fbbf24cc, 0 2px 0 #92400e' }}>
            +{coins.toLocaleString()}🪙
          </div>
          {gems > 0 && (
            <div style={{ fontSize:24, fontWeight:900, color:'#34d399', textShadow:'0 0 18px #34d399cc', marginTop:4 }}>
              +{gems}💎
            </div>
          )}
        </div>
      </div>
    </>
  )
}
