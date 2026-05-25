import { create } from 'zustand'
import { syncUser } from '../firebase/userService'
import { FIRST_LOGIN_COINS, FIRST_LOGIN_GEMS, ENTRY_COST, ENTRY_GEMS } from '../utils/economy'

export const AVATARS = ['🐯','🦊','🐼','🦁','🐸','🐧','🦄','🐉']

export interface UserStore {
  deviceId: string
  name: string
  avatar: number
  coins: number
  gems: number
  soundOn: boolean
  musicOn: boolean
  setName: (n: string) => void
  setAvatar: (i: number) => void
  addCoins: (n: number) => void
  addGems: (n: number) => void
  spendCoins: (n: number) => boolean
  spendGems: (n: number) => boolean
  payEntry: () => boolean            // spends ENTRY_COST coins + ENTRY_GEMS gems atomically
  toggleSound: () => void
  toggleMusic: () => void
}

function getOrCreateDeviceId(): string {
  let id = localStorage.getItem('pj_device_id')
  if (!id) { id = crypto.randomUUID(); localStorage.setItem('pj_device_id', id) }
  return id
}

function loadLocal() {
  try { return JSON.parse(localStorage.getItem('pj_user') || '{}') } catch { return {} }
}

function save(state: Partial<UserStore>) {
  const { deviceId, name, avatar, coins, gems, soundOn, musicOn } = state as UserStore
  localStorage.setItem('pj_user', JSON.stringify({ deviceId, name, avatar, coins, gems, soundOn, musicOn }))
}

const saved    = loadLocal()
const deviceId = getOrCreateDeviceId()

const isFirstLogin = !localStorage.getItem('pj_first_login')
const defaultCoins = saved.coins != null ? saved.coins : (isFirstLogin ? FIRST_LOGIN_COINS : 0)
const defaultGems  = saved.gems  != null ? saved.gems  : (isFirstLogin ? FIRST_LOGIN_GEMS  : 0)
if (isFirstLogin) localStorage.setItem('pj_first_login', '1')

export const useUserStore = create<UserStore>((set, get) => ({
  deviceId,
  name:    saved.name    ?? 'Player',
  avatar:  saved.avatar  ?? 0,
  coins:   defaultCoins,
  gems:    defaultGems,
  soundOn: saved.soundOn ?? true,
  musicOn: saved.musicOn ?? true,

  setName: (n) => {
    set({ name: n }); save(get())
    syncUser({ deviceId: get().deviceId, name: n, avatar: get().avatar, coins: get().coins, gems: get().gems })
  },
  setAvatar: (i) => {
    set({ avatar: i }); save(get())
    syncUser({ deviceId: get().deviceId, name: get().name, avatar: i, coins: get().coins, gems: get().gems })
  },
  addCoins: (n) => { set(s => ({ coins: s.coins + n })); save(get()) },
  addGems:  (n) => { set(s => ({ gems:  s.gems  + n })); save(get()) },
  spendCoins: (n) => {
    const { coins } = get()
    if (coins < n) return false
    set({ coins: coins - n }); save(get()); return true
  },
  spendGems: (n) => {
    const { gems } = get()
    if (gems < n) return false
    set({ gems: gems - n }); save(get()); return true
  },
  payEntry: () => {
    const { coins, gems } = get()
    if (coins < ENTRY_COST || gems < ENTRY_GEMS) return false
    set({ coins: coins - ENTRY_COST, gems: gems - ENTRY_GEMS })
    save(get()); return true
  },
  toggleSound: () => { set(s => ({ soundOn: !s.soundOn })); save(get()) },
  toggleMusic: () => { set(s => ({ musicOn: !s.musicOn })); save(get()) },
}))
