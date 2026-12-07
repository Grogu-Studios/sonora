import type { PlaybackErrorKind, RadioStation, StorageAdapter } from './types'

const HEALTH_KEY = 'sonora.stationHealth.v1'

export interface StationHealthRecord {
  failures: number
  lastFailedAt: number
  cooldownUntil: number
  lastErrorKind?: PlaybackErrorKind
  lastSuccessAt?: number
}

/**
 * Tracks stream reliability per station with automatic cooldown expiry.
 * Temporarily deprioritises stations that repeatedly time out or fail,
 * while letting previously failing stations recover once their cooldown expires.
 */
export class StationHealthTracker {
  private records: Record<string, StationHealthRecord> = {}
  private storage?: StorageAdapter

  constructor(storage?: StorageAdapter) {
    this.storage = storage
    this.load()
  }

  recordFailure(stationId: string, kind: PlaybackErrorKind): void {
    // Autoplay policy blocks are user-gesture issues, not broken streams
    if (kind === 'autoplay') return

    const now = Date.now()
    const prev = this.records[stationId]
    const failures = (prev?.failures ?? 0) + 1
    // Cooldown curve: 1st fail = 12 min, 2nd = 45 min, 3+ = 3 hours
    const cooldownMs =
      failures === 1
        ? 12 * 60_000
        : failures === 2
          ? 45 * 60_000
          : 180 * 60_000

    this.records[stationId] = {
      failures,
      lastFailedAt: now,
      cooldownUntil: now + cooldownMs,
      lastErrorKind: kind,
      lastSuccessAt: prev?.lastSuccessAt,
    }
    this.save()
  }

  recordSuccess(stationId: string): void {
    this.records[stationId] = {
      failures: 0,
      lastFailedAt: 0,
      cooldownUntil: 0,
      lastSuccessAt: Date.now(),
    }
    this.save()
  }

  isDeprioritized(stationId: string, now = Date.now()): boolean {
    const rec = this.records[stationId]
    if (!rec) return false
    return rec.failures > 0 && rec.cooldownUntil > now
  }

  isVerifiedHealthy(stationId: string): boolean {
    const rec = this.records[stationId]
    return Boolean(rec && rec.failures === 0 && rec.lastSuccessAt)
  }

  getRecord(stationId: string): StationHealthRecord | undefined {
    return this.records[stationId]
  }

  /**
   * Returns a priority score modifier so healthy & verified stations rank ahead
   * of temporarily failing stations in clusters, search, and random tuning.
   */
  getReliabilityRank(station: RadioStation, now = Date.now()): number {
    if (this.isDeprioritized(station.id, now)) {
      const rec = this.records[station.id]
      return -100 - (rec?.failures ?? 1) * 50
    }
    let score = 0
    if (this.isVerifiedHealthy(station.id)) score += 40
    if (station.isCurated) score += 25
    if (station.isHttps) score += 12
    if (!station.isHls) score += 6 // Direct MP3/AAC streams generally start fastest
    return score
  }

  sortStations(stations: RadioStation[]): RadioStation[] {
    const now = Date.now()
    return [...stations].sort((a, b) => {
      const rankDiff =
        this.getReliabilityRank(b, now) - this.getReliabilityRank(a, now)
      if (rankDiff !== 0) return rankDiff
      return (
        (b.votes ?? 0) - (a.votes ?? 0) ||
        (b.bitrate ?? 0) - (a.bitrate ?? 0) ||
        a.name.localeCompare(b.name)
      )
    })
  }

  private load(): void {
    if (!this.storage) return
    try {
      const raw = this.storage.getItem(HEALTH_KEY)
      if (!raw) return
      const parsed = JSON.parse(raw) as Record<string, StationHealthRecord>
      const now = Date.now()
      // Prune expired failure records older than 24h
      for (const [id, rec] of Object.entries(parsed)) {
        if (
          (rec.cooldownUntil && rec.cooldownUntil > now) ||
          (rec.lastSuccessAt && now - rec.lastSuccessAt < 86_400_000)
        ) {
          this.records[id] = rec
        }
      }
    } catch {
      this.records = {}
    }
  }

  private save(): void {
    if (!this.storage) return
    try {
      this.storage.setItem(HEALTH_KEY, JSON.stringify(this.records))
    } catch {
      // Ignore storage quota errors
    }
  }
}

