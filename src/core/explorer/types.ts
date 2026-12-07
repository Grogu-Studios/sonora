import type { RadioStation } from '../types'

export type ContinentId =
  | 'africa'
  | 'antarctica'
  | 'asia'
  | 'europe'
  | 'north-america'
  | 'oceania'
  | 'south-america'

export const ALL_CONTINENTS: Array<{ id: ContinentId; label: string }> = [
  { id: 'north-america', label: 'North America' },
  { id: 'south-america', label: 'South America' },
  { id: 'europe', label: 'Europe' },
  { id: 'africa', label: 'Africa' },
  { id: 'asia', label: 'Asia' },
  { id: 'oceania', label: 'Oceania' },
  { id: 'antarctica', label: 'Antarctica' },
]

export type PlaybackSignalType =
  | 'station_selected'
  | 'connection_established'
  | 'audio_verified'
  | 'playback_interrupted'
  | 'user_paused'
  | 'unexpected_failure'

export interface PlaybackSignalEvent {
  type: PlaybackSignalType
  stationId: string
  stationName: string
  timestamp: number
}

export type SessionOutcome =
  | 'active'
  | 'completed'
  | 'switched'
  | 'paused'
  | 'interrupted'
  | 'failed'
  | 'skipped'

export interface ListeningSessionRecord {
  id: string
  stationId: string
  stationName: string
  country: string
  countryCode: string
  city?: string
  continent: ContinentId | null
  tags: string[]
  startedAt: number
  endedAt: number
  verifiedDurationSec: number
  wasVerified: boolean
  wasSkippedQuickly: boolean
  outcome: SessionOutcome
  localHour: number
}

export type ListeningPersonalityId =
  | 'voyager'
  | 'night_owl'
  | 'archivist'
  | 'frequency_hunter'
  | 'cosmopolitan'
  | 'deep_listener'

export interface ListeningPersonality {
  id: ListeningPersonalityId
  title: string
  subtitle: string
  evidence: string
}

export type AchievementId =
  | 'first_contact'
  | 'orbital_explorer'
  | 'night_transmission'
  | 'frequency_hunter'
  | 'world_citizen'
  | 'deep_space_listener'

export interface AchievementDefinition {
  id: AchievementId
  title: string
  description: string
  target: number
  unit: string
}

export interface AchievementRecord {
  id: AchievementId
  title: string
  description: string
  progress: number
  target: number
  unit: string
  unlocked: boolean
  unlockedAt: number | null
}

export interface ListeningIntelligenceState {
  totalVerifiedSec: number
  totalVerifiedSessions: number
  longestSessionSec: number
  lateNightVerifiedSec: number
  quickSkipCount: number
  /** Station ID -> verified play count & total seconds */
  stationStats: Record<
    string,
    {
      name: string
      country: string
      countryCode: string
      plays: number
      verifiedSec: number
      lastPlayedAt: number
    }
  >
  /** Genre tag -> weighted affinity score (verified duration + favourites - quick skips) */
  genreScores: Record<string, number>
  /** Country name -> verified seconds */
  countryVerifiedSec: Record<string, number>
  /** Distinct country codes or names explored with verified playback */
  countriesExplored: string[]
  /** Distinct continents explored with verified playback */
  continentsExplored: ContinentId[]
  /** Local hour (0-23) -> verified seconds */
  hourlyDistribution: number[]
  /** Locally inferred home country code (optional, zero permissions) */
  homeCountryCode: string | null
  /** Recent verified telemetry signals (bounded ring buffer) */
  recentSignals: PlaybackSignalEvent[]
  /** Recent explored destinations */
  recentDestinations: Array<{
    country: string
    countryCode: string
    city?: string
    lastVisitedAt: number
  }>
}

export interface ListeningRecommendation {
  station: RadioStation
  reason: string
  matchedSignals: string[]
  score: number
}

export interface ListeningSummarySnapshot {
  state: ListeningIntelligenceState
  personality: ListeningPersonality | null
  achievements: AchievementRecord[]
  topGenres: Array<{ genre: string; score: number }>
  topCountries: Array<{ country: string; verifiedSec: number }>
  topStations: Array<{
    stationId: string
    name: string
    country: string
    plays: number
    verifiedSec: number
  }>
  isCurrentlyVerifying: boolean
  activeSessionVerifiedSec: number
}
