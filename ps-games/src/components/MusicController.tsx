import { useEffect } from 'react'
import { useUserStore } from '../store/userStore'
import { sfx } from '../utils/sounds'

export default function MusicController() {
  const musicOn = useUserStore(s => s.musicOn)

  useEffect(() => {
    sfx.syncMusic()
  }, [musicOn])

  return null
}
