/**
 * Synthesized spacecraft audio cues for SONORA-01 using native Web Audio API.
 * Zero external asset dependencies, browser-autoplay safe, independent from
 * the live radio playback pipeline, with dedicated volume and mute controls.
 */
export class CabinSoundEngine {
  private ctx: AudioContext | null = null
  private masterGain: GainNode | null = null
  private humOsc1: OscillatorNode | null = null
  private humOsc2: OscillatorNode | null = null
  private humGain: GainNode | null = null
  private volume = 0.35
  private muted = false

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as Window & { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext
      if (!AudioCtx) return null
      this.ctx = new AudioCtx()
      this.masterGain = this.ctx.createGain()
      this.masterGain.gain.value = this.muted ? 0 : this.volume
      this.masterGain.connect(this.ctx.destination)
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {})
    }
    return this.ctx
  }

  setVolume(vol: number): void {
    this.volume = Math.max(0, Math.min(1, vol))
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(
        this.muted ? 0 : this.volume,
        this.ctx.currentTime,
        0.04,
      )
    }
  }

  setMuted(muted: boolean): void {
    this.muted = muted
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(
        this.muted ? 0 : this.volume,
        this.ctx.currentTime,
        0.04,
      )
    }
  }

  getVolume(): number {
    return this.volume
  }

  isMuted(): boolean {
    return this.muted
  }

  playAirlockEntry(): void {
    const ctx = this.ensureContext()
    if (!ctx || !this.masterGain) return
    const now = ctx.currentTime

    // Subtle rising holographic chime + soft airlock pressure sweep
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(160, now)
    osc.frequency.exponentialRampToValueAtTime(520, now + 0.65)

    gain.gain.setValueAtTime(0.001, now)
    gain.gain.linearRampToValueAtTime(0.16, now + 0.14)
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.85)

    osc.connect(gain)
    gain.connect(this.masterGain)
    osc.start(now)
    osc.stop(now + 0.9)
  }

  playTerminalChime(): void {
    const ctx = this.ensureContext()
    if (!ctx || !this.masterGain) return
    const now = ctx.currentTime

    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'triangle'
    osc.frequency.setValueAtTime(640, now)
    osc.frequency.exponentialRampToValueAtTime(880, now + 0.12)

    gain.gain.setValueAtTime(0.001, now)
    gain.gain.linearRampToValueAtTime(0.1, now + 0.02)
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18)

    osc.connect(gain)
    gain.connect(this.masterGain)
    osc.start(now)
    osc.stop(now + 0.2)
  }

  playExitPulse(): void {
    const ctx = this.ensureContext()
    if (!ctx || !this.masterGain) return
    const now = ctx.currentTime

    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(420, now)
    osc.frequency.exponentialRampToValueAtTime(135, now + 0.55)

    gain.gain.setValueAtTime(0.001, now)
    gain.gain.linearRampToValueAtTime(0.14, now + 0.08)
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.62)

    osc.connect(gain)
    gain.connect(this.masterGain)
    osc.start(now)
    osc.stop(now + 0.65)
  }

  startAmbientHum(): void {
    const ctx = this.ensureContext()
    if (!ctx || !this.masterGain || this.humOsc1) return
    const now = ctx.currentTime

    const filter = ctx.createBiquadFilter()
    filter.type = 'lowpass'
    filter.frequency.value = 140

    const humGain = ctx.createGain()
    humGain.gain.setValueAtTime(0.0001, now)
    humGain.gain.linearRampToValueAtTime(0.05, now + 1.2)

    const osc1 = ctx.createOscillator()
    osc1.type = 'sine'
    osc1.frequency.value = 54

    const osc2 = ctx.createOscillator()
    osc2.type = 'sine'
    osc2.frequency.value = 81.5

    osc1.connect(filter)
    osc2.connect(filter)
    filter.connect(humGain)
    humGain.connect(this.masterGain)

    osc1.start(now)
    osc2.start(now)

    this.humOsc1 = osc1
    this.humOsc2 = osc2
    this.humGain = humGain
  }

  stopAmbientHum(): void {
    if (!this.ctx || !this.humOsc1 || !this.humOsc2 || !this.humGain) return
    const now = this.ctx.currentTime
    try {
      this.humGain.gain.cancelScheduledValues(now)
      this.humGain.gain.setTargetAtTime(0.0001, now, 0.18)
      const o1 = this.humOsc1
      const o2 = this.humOsc2
      setTimeout(() => {
        try {
          o1.stop()
          o2.stop()
          o1.disconnect()
          o2.disconnect()
        } catch {
          // Ignore already-stopped oscillators
        }
      }, 450)
    } catch {
      // Ignore cleanup errors
    }
    this.humOsc1 = null
    this.humOsc2 = null
    this.humGain = null
  }

  dispose(): void {
    this.stopAmbientHum()
    if (this.ctx) {
      void this.ctx.close().catch(() => {})
      this.ctx = null
      this.masterGain = null
    }
  }
}
