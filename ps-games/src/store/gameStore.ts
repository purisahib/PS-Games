import { create } from 'zustand'

interface GameState {
  activeGame: string | null
  setActiveGame: (id: string | null) => void
}

export const useGameStore = create<GameState>()((set) => ({
  activeGame: null,
  setActiveGame: (id) => set({ activeGame: id }),
}))
