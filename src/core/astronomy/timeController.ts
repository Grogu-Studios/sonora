import type { AstronomicalTimeState, TimeRatePreset } from './types'

/**
 * Framework-independent Astronomical Time Engine.
 * Advances simulated UTC cleanly via delta-time without ever altering the host system clock,
 * and clearly tracks whether time is live real-time or user-simulated.
 */
export class AstronomicalTimeController {
  private simulatedUtcMs: number
  private rate: TimeRatePreset = 1
  private paused = false
  private simulated = false

  constructor(initialUtcMs = Date.now()) {
    this.simulatedUtcMs = initialUtcMs
  }

  advance(deltaSec: number): AstronomicalTimeState {
    if (!this.paused) {
      if (!this.simulated && this.rate === 1) {
        this.simulatedUtcMs = Date.now()
      } else {
        this.simulatedUtcMs += deltaSec * 1000 * this.rate
      }
    }
    return this.getState()
  }

  setRate(rate: TimeRatePreset): AstronomicalTimeState {
    this.rate = rate
    if (rate === 0) {
      this.paused = true
      this.simulated = true
    } else {
      this.paused = false
      if (rate !== 1) {
        this.simulated = true
      }
    }
    return this.getState()
  }

  togglePause(): AstronomicalTimeState {
    this.paused = !this.paused
    if (this.paused) {
      this.simulated = true
    }
    return this.getState()
  }

  resetToRealTime(): AstronomicalTimeState {
    this.simulatedUtcMs = Date.now()
    this.rate = 1
    this.paused = false
    this.simulated = false
    return this.getState()
  }

  getState(): AstronomicalTimeState {
    return {
      simulatedUtcMs: this.simulatedUtcMs,
      rate: this.rate,
      isPaused: this.paused,
      isSimulated: this.simulated,
    }
  }
}

export function formatAstronomicalUtc(utcMs: number): string {
  const d = new Date(utcMs)
  const yyyy = d.getUTCFullYear()
  const mm = String(d.getUTCMonth() + 1).padStart(2, '0')
  const dd = String(d.getUTCDate()).padStart(2, '0')
  const hh = String(d.getUTCHours()).padStart(2, '0')
  const min = String(d.getUTCMinutes()).padStart(2, '0')
  return `${yyyy}-${mm}-${dd} ${hh}:${min} UTC`
}
