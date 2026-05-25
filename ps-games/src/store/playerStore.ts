import { create } from 'zustand'
import { persist } from 'zustand/middleware'

interface PlayerState {
  name: string
  coins: number
  gems: number
  level: number
  xp: number
  xpMax: number
  matches: number
  wins: number
  lastPlayed: string | null
  isGuest: boolean
  dailyDay: number
  lastDailyClaim: string | null
  // Actions
  setLastPlayed: (gameId: string) => void
  addCoins: (amount: number) => void
  addGems: (amount: number) => void
  addWin: () => void
  addMatch: () => void
  claimDaily: () => void
  initGuest: () => void
}

export const usePlayerStore = create<PlayerState>()(
  persist(
    (set) => ({
      name: '',
      coins: 0,
      gems: 0,
      level: 24,
      xp: 3480,
      xpMax: 5000,
      matches: 320,
      wins: 210,
      lastPlayed: null,
      isGuest: false,
      dailyDay: 1,
      lastDailyClaim: null,

      setLastPlayed: (gameId) => set({ lastPlayed: gameId }),
      addCoins: (amount) => set((s) => ({ coins: s.coins + amount })),
      addGems: (amount) => set((s) => ({ gems: s.gems + amount })),
      addMatch: () => set((s) => ({ matches: s.matches + 1 })),
      addWin: () =>
        set((s) => {
          const newXp = s.xp + 120
          const levelUp = newXp >= s.xpMax
          return {
            wins: s.wins + 1,
            xp: levelUp ? newXp - s.xpMax : newXp,
            level: levelUp ? s.level + 1 : s.level,
          }
        }),
      claimDaily: () =>
        set((s) => {
          const today = new Date().toDateString()
          if (s.lastDailyClaim === today) return s
          return {
            dailyDay: s.dailyDay >= 7 ? 1 : s.dailyDay + 1,
            lastDailyClaim: today,
            coins: s.coins + 500,
          }
        }),
      initGuest: () =>
        set((s) =>
          s.isGuest
            ? s
            : { name: 'Player_01', coins: 75250, gems: 1250, isGuest: true }
        ),
    }),
    { name: 'pj-games-player' }
  )
)
