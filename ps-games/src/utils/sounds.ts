import { useUserStore } from '../store/userStore'

// Pentatonic melody: C5 E5 G5 E5 C5 A4 G4 A4 C5 E5 G5 rest
const MELODY: [number, number][] = [
  [523, 0.20], [659, 0.20], [784, 0.28], [659, 0.20],
  [523, 0.20], [440, 0.18], [392, 0.20], [440, 0.20],
  [523, 0.20], [659, 0.24], [784, 0.20], [880, 0.32],
  [784, 0.20], [659, 0.20], [523, 0.28], [440, 0.20],
  [392, 0.20], [440, 0.20], [523, 0.28], [659, 0.20],
  [523, 0.20], [440, 0.18], [392, 0.24], [0,   0.42],
]

class SoundEngine {
  private _ctx: AudioContext | null = null
  private _musicStep = 0
  private _musicTimer: ReturnType<typeof setTimeout> | null = null
  private _padOsc: OscillatorNode | null = null
  private _padGain: GainNode | null = null

  private get soundOn() { return useUserStore.getState().soundOn }
  private get musicOn()  { return useUserStore.getState().musicOn  }

  getCtx(): AudioContext | null {
    if (!this._ctx) {
      try {
        this._ctx = new (window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)()
      } catch { return null }
    }
    if (this._ctx.state === 'suspended') this._ctx.resume().catch(() => {})
    return this._ctx
  }

  private tone(freq: number, type: OscillatorType, duration: number, gain: number, rampTo?: number) {
    const ctx = this.getCtx(); if (!ctx) return
    const osc = ctx.createOscillator()
    const g   = ctx.createGain()
    osc.connect(g); g.connect(ctx.destination)
    osc.type = type
    osc.frequency.setValueAtTime(freq, ctx.currentTime)
    if (rampTo) osc.frequency.exponentialRampToValueAtTime(rampTo, ctx.currentTime + duration)
    g.gain.setValueAtTime(gain, ctx.currentTime)
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration)
    osc.start(ctx.currentTime); osc.stop(ctx.currentTime + duration + 0.01)
  }

  private chord(freqs: number[], type: OscillatorType, duration: number, gain: number, stagger = 0) {
    const ctx = this.getCtx(); if (!ctx) return
    freqs.forEach((freq, i) => {
      const osc = ctx.createOscillator()
      const g   = ctx.createGain()
      osc.connect(g); g.connect(ctx.destination)
      osc.type = type; osc.frequency.value = freq
      const t = ctx.currentTime + i * stagger
      g.gain.setValueAtTime(0, t)
      g.gain.linearRampToValueAtTime(gain, t + 0.04)
      g.gain.exponentialRampToValueAtTime(0.001, t + duration)
      osc.start(t); osc.stop(t + duration + 0.01)
    })
  }

  // ── UI Sounds ────────────────────────────────────────────────────────────────

  click()      { if (!this.soundOn) return; this.tone(700, 'sine', 0.09, 0.25, 350) }
  navClick()   { if (!this.soundOn) return; this.tone(900, 'sine', 0.07, 0.18, 1100) }
  place()      { if (!this.soundOn) return; this.tone(500, 'sine', 0.10, 0.22, 620) }
  placeError() { if (!this.soundOn) return; this.tone(160, 'sawtooth', 0.28, 0.22) }
  error()      { if (!this.soundOn) return; this.tone(160, 'sawtooth', 0.35, 0.28) }
  pop()        { if (!this.soundOn) return; this.tone(700, 'sine', 0.11, 0.45, 60) }
  arrowFlip()  { if (!this.soundOn) return; this.tone(380, 'triangle', 0.10, 0.20, 520) }
  tileClick()  { if (!this.soundOn) return; this.tone(440, 'sine', 0.12, 0.25, 550) }
  screwTurn()  { if (!this.soundOn) return; this.tone(300, 'triangle', 0.08, 0.20, 400) }
  tileMatch()  { if (!this.soundOn) return; this.chord([523, 659], 'sine', 0.25, 0.28, 0.1) }

  coin() {
    if (!this.soundOn) return
    this.chord([987, 1318, 1567], 'sine', 0.32, 0.28, 0.10)
  }

  win() {
    if (!this.soundOn) return
    this.chord([523, 659, 784, 1047], 'triangle', 0.45, 0.38, 0.14)
  }

  lose() {
    if (!this.soundOn) return
    const ctx = this.getCtx(); if (!ctx) return
    ;[392, 330, 262].forEach((freq, i) => {
      const osc = ctx.createOscillator()
      const g   = ctx.createGain()
      osc.connect(g); g.connect(ctx.destination)
      osc.type = 'sawtooth'; osc.frequency.value = freq
      const t = ctx.currentTime + i * 0.18
      g.gain.setValueAtTime(0.25, t)
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.35)
      osc.start(t); osc.stop(t + 0.36)
    })
  }

  // ── Background Music ─────────────────────────────────────────────────────────

  startMusic() {
    if (this._musicTimer !== null) return   // already running
    this._playPad()
    this._scheduleMelodyStep()
  }

  stopMusic() {
    if (this._musicTimer !== null) { clearTimeout(this._musicTimer); this._musicTimer = null }
    if (this._padGain) {
      const ctx = this._ctx
      if (ctx) {
        this._padGain.gain.setValueAtTime(this._padGain.gain.value, ctx.currentTime)
        this._padGain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.5)
      }
      this._padOsc = null; this._padGain = null
    }
  }

  private _playPad() {
    const ctx = this.getCtx(); if (!ctx) return
    if (this._padOsc) return
    const osc  = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.connect(gain); gain.connect(ctx.destination)
    osc.type = 'sine'
    osc.frequency.value = 130.8  // C3 bass drone
    gain.gain.setValueAtTime(0, ctx.currentTime)
    gain.gain.linearRampToValueAtTime(0.06, ctx.currentTime + 1.5)
    osc.start(ctx.currentTime)
    this._padOsc = osc; this._padGain = gain
  }

  private _scheduleMelodyStep() {
    if (!this.musicOn) { this._musicTimer = null; return }
    const ctx = this.getCtx(); if (!ctx) { this._musicTimer = null; return }

    const [freq, gap] = MELODY[this._musicStep % MELODY.length]
    this._musicStep++

    if (freq > 0) {
      const osc = ctx.createOscillator()
      const g   = ctx.createGain()
      osc.connect(g); g.connect(ctx.destination)
      osc.type = 'triangle'
      osc.frequency.value = freq
      const dur = gap * 0.7
      g.gain.setValueAtTime(0, ctx.currentTime)
      g.gain.linearRampToValueAtTime(0.10, ctx.currentTime + 0.03)
      g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur)
      osc.start(ctx.currentTime); osc.stop(ctx.currentTime + dur + 0.01)
    }

    this._musicTimer = setTimeout(() => this._scheduleMelodyStep(), gap * 1000)
  }

  // Called by MusicController when musicOn toggles
  syncMusic() {
    if (this.musicOn) {
      if (this._musicTimer === null) this.startMusic()
    } else {
      this.stopMusic()
    }
  }
}

export const sfx = new SoundEngine()
