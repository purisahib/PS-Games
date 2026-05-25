// Unified 5-tier level progression for all PJ Games

export interface TierInfo {
  tierId:      1 | 2 | 3 | 4 | 5
  name:        string
  hindi:       string
  color:       string
  emoji:       string
  levelInTier: number   // 1-indexed within this tier
  totalInTier: number   // 25 for tiers 1-4; Infinity for Master
  globalIdx:   number   // 0-based absolute index
}

export const TIER_DEFS = [
  { id:1 as const, name:'Easy',     hindi:'शुरुआत',         color:'#22c55e', emoji:'🟢', count:25 },
  { id:2 as const, name:'Medium',   hindi:'थोड़ा मुश्किल',   color:'#f59e0b', emoji:'🟡', count:25 },
  { id:3 as const, name:'Advanced', hindi:'चुनौतीपूर्ण',    color:'#ef4444', emoji:'🔴', count:25 },
  { id:4 as const, name:'Expert',   hindi:'विशेषज्ञ',       color:'#a855f7', emoji:'🟣', count:25 },
  { id:5 as const, name:'Master',   hindi:'आखरी बॉस',       color:'#ec4899', emoji:'💗', count:Infinity },
]

export function getTierInfo(globalIdx: number): TierInfo {
  let rem = Math.max(0, globalIdx)
  for (const t of TIER_DEFS) {
    if (t.count === Infinity || rem < t.count) {
      return {
        tierId:      t.id,
        name:        t.name,
        hindi:       t.hindi,
        color:       t.color,
        emoji:       t.emoji,
        levelInTier: rem + 1,
        totalInTier: t.count,
        globalIdx,
      }
    }
    rem -= t.count
  }
  // Unreachable but TS needs it
  return { tierId:5, name:'Master', hindi:'आखरी बॉस', color:'#ec4899', emoji:'💗',
           levelInTier: rem + 1, totalInTier: Infinity, globalIdx }
}

// Smooth 0→~1 difficulty factor across all tiers + within tier
// Easy L1 = 0.00 … Master L∞ → 1.00
export function getDifficultyFactor(info: TierInfo): number {
  if (info.tierId < 5) {
    const base = (info.tierId - 1) * 0.20
    const step = ((info.levelInTier - 1) / 24) * 0.20
    return +(base + step).toFixed(4)
  }
  // Master: slowly saturates toward 1.0
  return +(0.80 + 0.19 * (1 - Math.exp(-(info.levelInTier - 1) / 30))).toFixed(4)
}

// Helpers used by game configs
export function lerp(a: number, b: number, t: number) { return Math.round(a + (b - a) * t) }

export function loadMax(key: string): number {
  return parseInt(localStorage.getItem(key) || '0', 10)
}
export function saveMax(key: string, val: number) {
  localStorage.setItem(key, String(val))
}
