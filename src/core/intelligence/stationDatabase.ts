import type { RadioStation, StorageAdapter } from '../types'
import type {
  FailureClassification,
  StationIntelligenceRecord,
} from './types'

const DB_STORAGE_KEY = 'sonora.intelligence.db.v1'
const MAX_RECORDS = 400
const DECAY_HALF_LIFE_MS = 1000 * 60 * 60 * 18 // 18h decay so temporary outages heal over time

/**
 * Persistent Station Intelligence Database.
 * Tracks connection latency, uninterrupted playback duration, failure categories,
 * recovery success rates, and adaptive 0–100 reliability scores per station.
 *
 * Never penalises a station for user pauses, browser autoplay blocks, tab suspension,
 * or navigation.
 */
export class StationIntelligenceDatabase {
  private records: Record<string, StationIntelligenceRecord> = {}
  private storage?: StorageAdapter

  constructor(storage?: StorageAdapter) {
    this.storage = storage
    this.load()
  }

  getRecord(stationId: string): StationIntelligenceRecord | null {
    return this.records[stationId] ?? null
  }

  getAllRecords(): StationIntelligenceRecord[] {
    return Object.values(this.records)
  }

  recordConnectionSuccess(
    station: RadioStation,
    connectionTimeMs: number | null,
    fromRecovery = false,
  ): StationIntelligenceRecord {
    const now = Date.now()
    const rec = this.getOrCreate(station)
    rec.successCount += 1
    rec.lastSuccessAt = now
    rec.cooldownUntil = 0
    if (station.codec) rec.codec = station.codec
    if (typeof connectionTimeMs === 'number' && connectionTimeMs > 0) {
      rec.avgConnectionTimeMs =
        rec.avgConnectionTimeMs === null
          ? Math.round(connectionTimeMs)
          : Math.round(rec.avgConnectionTimeMs * 0.7 + connectionTimeMs * 0.3)
    }
    if (fromRecovery) {
      rec.recoverySuccesses += 1
    }
    rec.reliabilityScore = this.computeReliabilityScore(rec, now)
    this.save()
    return rec
  }

  recordPlaybackDuration(
    station: RadioStation,
    durationMs: number,
  ): StationIntelligenceRecord | null {
    if (durationMs < 2000) return this.records[station.id] ?? null
    const now = Date.now()
    const rec = this.getOrCreate(station)
    rec.avgPlaybackDurationMs =
      rec.avgPlaybackDurationMs === null
        ? Math.round(durationMs)
        : Math.round(rec.avgPlaybackDurationMs * 0.7 + durationMs * 0.3)
    if (durationMs > rec.longestPlaybackMs) {
      rec.longestPlaybackMs = Math.round(durationMs)
    }
    rec.lastSuccessAt = now
    rec.reliabilityScore = this.computeReliabilityScore(rec, now)
    this.save()
    return rec
  }

  recordRecoveryAttempt(station: RadioStation): StationIntelligenceRecord {
    const rec = this.getOrCreate(station)
    rec.recoveryAttempts += 1
    this.save()
    return rec
  }

  recordFailure(
    station: RadioStation,
    category: FailureClassification,
  ): StationIntelligenceRecord | null {
    // Strictly NEVER penalise for non-station causes
    if (
      category === 'none' ||
      category === 'autoplay_blocked' ||
      category === 'network_offline' ||
      category === 'app_lifecycle_bug' ||
      category === 'competing_request'
    ) {
      return this.records[station.id] ?? null
    }

    const now = Date.now()
    const rec = this.getOrCreate(station)
    rec.failureCount += 1
    rec.lastFailureAt = now
    rec.failureCategories[category] = (rec.failureCategories[category] ?? 0) + 1

    // Adaptive temporary cooldown (never permanent!)
    const consecutive =
      rec.lastSuccessAt && rec.lastSuccessAt > (rec.lastFailureAt ?? 0) - 1000
        ? 1
        : Math.min(4, rec.failureCount)
    const cooldownMs =
      consecutive <= 1
        ? 10 * 60_000
        : consecutive === 2
          ? 35 * 60_000
          : 120 * 60_000

    rec.cooldownUntil = now + cooldownMs
    rec.reliabilityScore = this.computeReliabilityScore(rec, now)
    this.save()
    return rec
  }

  isDeprioritized(stationId: string, now = Date.now()): boolean {
    const rec = this.records[stationId]
    if (!rec) return false
    return rec.cooldownUntil > now
  }

  isVerifiedHealthy(stationId: string): boolean {
    const rec = this.records[stationId]
    return Boolean(
      rec &&
        rec.successCount > 0 &&
        rec.cooldownUntil <= Date.now() &&
        rec.reliabilityScore >= 65,
    )
  }

  /**
   * Priority score used by cluster sorting, search ranking, and random tuning.
   */
  getReliabilityRank(station: RadioStation, now = Date.now()): number {
    const rec = this.records[station.id]
    if (rec && rec.cooldownUntil > now) {
      return -120 - Math.min(200, rec.failureCount * 35)
    }
    let score = 0
    if (rec) {
      const liveScore = this.computeReliabilityScore(rec, now)
      score += (liveScore - 50) * 0.9
    }
    if (station.isCurated) score += 24
    if (station.isHttps) score += 12
    if (!station.isHls) score += 5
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

  computeReliabilityScore(
    rec: StationIntelligenceRecord,
    now = Date.now(),
  ): number {
    const total = rec.successCount + rec.failureCount
    if (total === 0) return 70

    // Base Bayesian ratio starting around neutral 70%
    const priorWeight = 2
    const rawRate = (rec.successCount + priorWeight * 0.7) / (total + priorWeight)
    let score = rawRate * 100

    // Bonus for proven sustained uninterrupted playback (> 20s)
    if (rec.avgPlaybackDurationMs && rec.avgPlaybackDurationMs >= 20_000) {
      score += Math.min(12, Math.log10(rec.avgPlaybackDurationMs / 1000) * 5)
    }

    // Time-decay penalty for failures so temporary outages heal naturally
    if (rec.lastFailureAt && (!rec.lastSuccessAt || rec.lastFailureAt > rec.lastSuccessAt)) {
      const ageMs = Math.max(0, now - rec.lastFailureAt)
      const decay = Math.pow(0.5, ageMs / DECAY_HALF_LIFE_MS)
      score -= 22 * decay
    }

    return Math.max(5, Math.min(100, Math.round(score)))
  }

  private getOrCreate(station: RadioStation): StationIntelligenceRecord {
    const existing = this.records[station.id]
    if (existing) return existing
    const fresh: StationIntelligenceRecord = {
      stationId: station.id,
      stationName: station.name,
      codec: station.codec ?? null,
      successCount: 0,
      failureCount: 0,
      avgConnectionTimeMs: null,
      avgPlaybackDurationMs: null,
      longestPlaybackMs: 0,
      lastSuccessAt: null,
      lastFailureAt: null,
      cooldownUntil: 0,
      failureCategories: {},
      recoveryAttempts: 0,
      recoverySuccesses: 0,
      reliabilityScore: 72,
    }
    this.records[station.id] = fresh
    return fresh
  }

  private load(): void {
    if (!this.storage) return
    try {
      const raw = this.storage.getItem(DB_STORAGE_KEY)
      if (!raw) return
      const parsed = JSON.parse(raw) as Record<string, StationIntelligenceRecord>
      if (parsed && typeof parsed === 'object') {
        this.records = parsed
      }
    } catch {
      this.records = {}
    }
  }

  private save(): void {
    if (!this.storage) return
    try {
      const entries = Object.entries(this.records)
      if (entries.length > MAX_RECORDS) {
        entries.sort(
          (a, b) =>
            Math.max(b[1].lastSuccessAt ?? 0, b[1].lastFailureAt ?? 0) -
            Math.max(a[1].lastSuccessAt ?? 0, a[1].lastFailureAt ?? 0),
        )
        this.records = Object.fromEntries(entries.slice(0, MAX_RECORDS))
      }
      this.storage.setItem(DB_STORAGE_KEY, JSON.stringify(this.records))
    } catch {
      // Ignore storage quota errors gracefully
    }
  }
}
