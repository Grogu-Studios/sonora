import type { ContinentId } from '../explorer/types'

export type StorageBackendMode = 'indexeddb' | 'memory-fallback'

export type StationReportReason =
  | 'malfunctioning'
  | 'suspicious_url'
  | 'inappropriate'
  | 'mislabelled_location'
  | 'other'

export interface StationReportRecord {
  id: string
  stationId: string
  stationName: string
  streamUrl: string
  country: string
  reason: StationReportReason
  notes: string
  reportedAt: number
  hideLocally: boolean
  status: 'stored_locally'
}

export interface GuardianConsentState {
  /** Hybrid Privacy Model: Local by Default */
  privacyModel: 'hybrid-local-default'
  /** Disabled by default; requires explicit opt-in */
  analyticsConsent: boolean
  analyticsConsentUpdatedAt: number | null
  /** Local listening recommendations toggle */
  personalisationEnabled: boolean
  /** Future cloud sync architecture placeholder — explicitly disabled until implemented */
  cloudSyncEnabled: false
  cloudSyncStatus: 'not_implemented'
}

/**
 * Strictly non-personal aggregated counters recorded ONLY when analyticsConsent === true.
 * Never includes Explorer name, Explorer ID, station history, or user-identifiable data.
 */
export interface AnonymousAnalyticsAggregate {
  sessionCount: number
  globe3dSessions: number
  map2dSessions: number
  playbackStarts: number
  playbackFailures: number
  satelliteVisits: number
  lastUpdatedAt: number
}

/**
 * Future-ready interface for optional opt-in cloud synchronisation.
 * Not backed by any remote service in SONORA 3.0 local build.
 */
export interface CloudSyncProvider {
  readonly isAvailable: boolean
  readonly providerName: string
  pushSnapshot(payload: unknown): Promise<{ ok: boolean; reason: string }>
  pullSnapshot(): Promise<{ ok: boolean; reason: string }>
}

export interface ExplorerProfile {
  id: string
  name: string
  avatarId: string
  createdAt: number
  updatedAt: number
  totalVerifiedListeningSec: number
  stationsDiscoveredIds: string[]
  countriesExplored: string[]
  continentsExplored: ContinentId[]
  favouriteGenres: string[]
  recentDestinations: Array<{
    country: string
    countryCode: string
    city?: string
    lastVisitedAt: number
  }>
}

export interface ExplorerDataExport {
  schemaVersion: 'sonora-explorer-export-v1'
  exportedAt: string
  privacyNotice: string
  storageBackend: StorageBackendMode
  profile: ExplorerProfile | null
  consent: GuardianConsentState
  listeningHistoryCount: number
  listeningHistory: unknown[]
  listeningIntelligence: unknown
  achievements: unknown[]
  stationReports: StationReportRecord[]
  anonymousAnalyticsLocalBuffer: AnonymousAnalyticsAggregate | null
}
