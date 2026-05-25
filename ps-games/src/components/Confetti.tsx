import { useEffect, useState } from 'react'

const COLORS = ['#f59e0b','#ec4899','#06b6d4','#22c55e','#a855f7','#f97316','#fbbf24','#e0e7ff']
const SHAPES = ['circle', 'square', 'triangle'] as const

interface Particle {
  id: number; x: number; color: string; size: number
  delay: number; duration: number; shape: typeof SHAPES[number]
  rotateStart: number; rotateEnd: number; xDrift: number
}

export default function Confetti({ count = 55 }: { count?: number }) {
  const [particles, setParticles] = useState<Particle[]>([])

  useEffect(() => {
    setParticles(
      Array.from({ length: count }, (_, i) => ({
        id: i,
        x: Math.random() * 100,
        color: COLORS[i % COLORS.length],
        size: 7 + Math.random() * 10,
        delay: Math.random() * 1.0,
        duration: 1.4 + Math.random() * 1.0,
        shape: SHAPES[i % 3],
        rotateStart: Math.random() * 360,
        rotateEnd: (Math.random() - 0.5) * 720,
        xDrift: (Math.random() - 0.5) * 60,
      }))
    )
  }, [count])

  return (
    <>
      <style>{`
        @keyframes cfFall {
          0%   { opacity:0; transform: translateY(-30px) rotate(0deg) scale(1); }
          10%  { opacity:1; }
          90%  { opacity:1; }
          100% { opacity:0; transform: translateY(110vh) rotate(540deg) scale(0.6); }
        }
      `}</style>
      <div style={{ position:'absolute', inset:0, pointerEvents:'none', overflow:'hidden', zIndex:55 }}>
        {particles.map(p => (
          <div key={p.id} style={{
            position:'absolute',
            left: `calc(${p.x}% + ${p.xDrift}px)`,
            top: -20,
            width: p.size,
            height: p.size,
            background: p.color,
            borderRadius: p.shape === 'circle' ? '50%' : p.shape === 'square' ? '2px' : '0',
            clipPath: p.shape === 'triangle' ? 'polygon(50% 0%,100% 100%,0% 100%)' : undefined,
            transform: `rotate(${p.rotateStart}deg)`,
            animation: `cfFall ${p.duration}s ease-in ${p.delay}s both`,
            boxShadow: `0 0 4px ${p.color}88`,
          }} />
        ))}
      </div>
    </>
  )
}
