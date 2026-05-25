import { doc, setDoc, getDoc, updateDoc, serverTimestamp } from 'firebase/firestore'
import { db } from './config'

export interface UserProfile {
  deviceId: string
  name: string
  avatar: number
  coins: number
  gems: number
  createdAt?: unknown
  lastSeen?: unknown
}

export async function syncUser(profile: UserProfile): Promise<void> {
  try {
    const ref = doc(db, 'users', profile.deviceId)
    const snap = await getDoc(ref)
    if (!snap.exists()) {
      await setDoc(ref, { ...profile, createdAt: serverTimestamp(), lastSeen: serverTimestamp() })
    } else {
      await updateDoc(ref, { name: profile.name, avatar: profile.avatar, coins: profile.coins, gems: profile.gems, lastSeen: serverTimestamp() })
    }
  } catch { /* offline — local store has data */ }
}

export async function fetchUser(deviceId: string): Promise<UserProfile | null> {
  try {
    const snap = await getDoc(doc(db, 'users', deviceId))
    return snap.exists() ? (snap.data() as UserProfile) : null
  } catch { return null }
}
