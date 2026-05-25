import { collection, doc, setDoc, getDocs, query, orderBy, limit, serverTimestamp } from 'firebase/firestore'
import { db } from './config'

export interface LeaderboardEntry {
  deviceId: string
  name: string
  avatar: number
  score: number
  updatedAt?: unknown
}

export async function submitScore(gameId: string, entry: Omit<LeaderboardEntry, 'updatedAt'>): Promise<void> {
  try {
    const ref = doc(db, 'leaderboard', gameId, 'scores', entry.deviceId)
    await setDoc(ref, { ...entry, updatedAt: serverTimestamp() }, { merge: true })
  } catch { /* offline */ }
}

export async function getTopScores(gameId: string, n = 10): Promise<LeaderboardEntry[]> {
  try {
    const q = query(collection(db, 'leaderboard', gameId, 'scores'), orderBy('score', 'desc'), limit(n))
    const snap = await getDocs(q)
    return snap.docs.map(d => d.data() as LeaderboardEntry)
  } catch { return [] }
}
