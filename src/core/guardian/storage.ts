// SPDX-License-Identifier: MIT OR Apache-2.0
// Copyright (c) 2026 GROGU STUDIOS

import type {
  AchievementRecord,
  ListeningIntelligenceState,
  ListeningSessionRecord,
} from '../explorer/types'
import type {
  AnonymousAnalyticsAggregate,
  CloudSyncProvider,
  ExplorerDataExport,
  ExplorerProfile,
  GuardianConsentState,
  StationReportRecord,
  StorageBackendMode,
} from './types'

const DB_NAME = 'sonora_explorer_db_v1'
const DB_VERSION = 1

const STORES = {
  profile: 'profile',
  history: 'listening_history',
  intelligence: 'intelligence_state',
  achievements: 'achievements',
  consent: 'consent',
  reports: 'station_reports',
  analytics: 'analytics_aggregate',
} as const

export const DEFAULT_GUARDIAN_CONSENT: GuardianConsentState = {
  privacyModel: 'hybrid-local-default',
  analyticsConsent: false,
  analyticsConsentUpdatedAt: null,
  personalisationEnabled: true,
  cloudSyncEnabled: false,
  cloudSyncStatus: 'not_implemented',
}

export const EMPTY_ANALYTICS_AGGREGATE: AnonymousAnalyticsAggregate = {
  sessionCount: 0,
  globe3dSessions: 0,
  map2dSessions: 0,
  playbackStarts: 0,
  playbackFailures: 0,
  satelliteVisits: 0,
  lastUpdatedAt: 0,
}

/**
 * Unimplemented placeholder provider to preserve clean future extensibility
 * without introducing any hidden network requests or fake sync claims.
 */
export const UNIMPLEMENTED_CLOUD_SYNC: CloudSyncProvider = {
  isAvailable: false,
  providerName: 'Not Configured (Local-Only Build)',
  async pushSnapshot() {
    return {
      ok: false,
      reason: 'Cloud synchronisation requires future authenticated backend infrastructure.',
    }
  },
  async pullSnapshot() {
    return {
      ok: false,
      reason: 'Cloud synchronisation requires future authenticated backend infrastructure.',
    }
  },
}

const MAX_HISTORY_RECORDS = 500

/**
 * Local-first IndexedDB storage for SONORA 3.0 Explorer profiles, verified listening
 * history, Listening Intelligence signals, achievements, Guardian consent, and station reports.
 * Gracefully degrades to an in-memory store if IndexedDB is blocked or fails.
 */
export class ExplorerStorage {
  private db: IDBDatabase | null = null
  private mode: StorageBackendMode = 'memory-fallback'
  private initPromise: Promise<void> | null = null
  private lastError: string | null = null

  // In-memory fallback mirror (also used when IndexedDB is unavailable in private/sandboxed modes)
  private memProfile: ExplorerProfile | null = null
  private memHistory: ListeningSessionRecord[] = []
  private memIntelligence: ListeningIntelligenceState | null = null
  private memAchievements: AchievementRecord[] = []
  private memConsent: GuardianConsentState = { ...DEFAULT_GUARDIAN_CONSENT }
  private memReports: StationReportRecord[] = []
  private memAnalytics: AnonymousAnalyticsAggregate | null = null

  async init(): Promise<StorageBackendMode> {
    if (!this.initPromise) {
      this.initPromise = this.openDatabase()
    }
    await this.initPromise
    return this.mode
  }

  getBackendMode(): StorageBackendMode {
    return this.mode
  }

  getLastError(): string | null {
    return this.lastError
  }

  private async openDatabase(): Promise<void> {
    if (typeof indexedDB === 'undefined') {
      this.mode = 'memory-fallback'
      this.lastError = 'IndexedDB API unavailable in this environment.'
      return
    }

    try {
      const db = await new Promise<IDBDatabase>((resolve, reject) => {
        const req = indexedDB.open(DB_NAME, DB_VERSION)
        req.onupgradeneeded = () => {
          const database = req.result
          if (!database.objectStoreNames.contains(STORES.profile)) {
            database.createObjectStore(STORES.profile)
          }
          if (!database.objectStoreNames.contains(STORES.history)) {
            const historyStore = database.createObjectStore(STORES.history, {
              keyPath: 'id',
            })
            historyStore.createIndex('startedAt', 'startedAt', { unique: false })
            historyStore.createIndex('stationId', 'stationId', { unique: false })
          }
          if (!database.objectStoreNames.contains(STORES.intelligence)) {
            database.createObjectStore(STORES.intelligence)
          }
          if (!database.objectStoreNames.contains(STORES.achievements)) {
            database.createObjectStore(STORES.achievements, { keyPath: 'id' })
          }
          if (!database.objectStoreNames.contains(STORES.consent)) {
            database.createObjectStore(STORES.consent)
          }
          if (!database.objectStoreNames.contains(STORES.reports)) {
            database.createObjectStore(STORES.reports, { keyPath: 'id' })
          }
          if (!database.objectStoreNames.contains(STORES.analytics)) {
            database.createObjectStore(STORES.analytics)
          }
        }
        req.onsuccess = () => resolve(req.result)
        req.onerror = () => reject(req.error ?? new Error('IndexedDB open failed'))
        req.onblocked = () => reject(new Error('IndexedDB open blocked'))
      })
      this.db = db
      this.mode = 'indexeddb'
      this.lastError = null
    } catch (err) {
      this.db = null
      this.mode = 'memory-fallback'
      this.lastError =
        err instanceof Error ? err.message : 'IndexedDB unavailable; using memory store.'
    }
  }

  private async runTx<T>(
    storeName: string,
    mode: IDBTransactionMode,
    op: (store: IDBObjectStore) => IDBRequest<T>,
  ): Promise<T | undefined> {
    if (!this.db) return undefined
    try {
      return await new Promise<T>((resolve, reject) => {
        const tx = this.db!.transaction(storeName, mode)
        const store = tx.objectStore(storeName)
        const req = op(store)
        let reqResult: T | undefined
        let hasResult = false
        req.onsuccess = () => {
          reqResult = req.result
          hasResult = true
          if (mode === 'readonly') {
            resolve(req.result)
          }
        }
        req.onerror = () => reject(req.error ?? new Error('IndexedDB request failed'))
        if (mode !== 'readonly') {
          tx.oncomplete = () => {
            resolve((hasResult ? reqResult : undefined) as T)
          }
          tx.onerror = () =>
            reject(tx.error ?? new Error('IndexedDB transaction failed'))
          tx.onabort = () =>
            reject(tx.error ?? new Error('IndexedDB transaction aborted'))
        }
      })
    } catch (err) {
      this.lastError =
        err instanceof Error ? err.message : 'IndexedDB transaction failed'
      return undefined
    }
  }

  private async clearStore(storeName: string): Promise<void> {
    if (!this.db) return
    try {
      await new Promise<void>((resolve, reject) => {
        const tx = this.db!.transaction(storeName, 'readwrite')
        const req = tx.objectStore(storeName).clear()
        req.onerror = () => reject(req.error ?? new Error('Failed clearing IndexedDB store'))
        tx.oncomplete = () => resolve()
        tx.onerror = () =>
          reject(tx.error ?? new Error('Failed clearing IndexedDB store'))
        tx.onabort = () =>
          reject(tx.error ?? new Error('IndexedDB clear transaction aborted'))
      })
    } catch (err) {
      this.lastError =
        err instanceof Error ? err.message : 'Failed clearing IndexedDB store'
    }
  }

  // ---- Profile ----

  async getProfile(): Promise<ExplorerProfile | null> {
    await this.init()
    if (this.mode === 'indexeddb') {
      const stored = await this.runTx<ExplorerProfile | undefined>(
        STORES.profile,
        'readonly',
        (s) => s.get('active'),
      )
      if (stored) {
        this.memProfile = stored
        return stored
      }
    }
    return this.memProfile
  }

  async saveProfile(profile: ExplorerProfile): Promise<void> {
    await this.init()
    this.memProfile = profile
    if (this.mode === 'indexeddb') {
      await this.runTx(STORES.profile, 'readwrite', (s) => s.put(profile, 'active'))
    }
  }

  // ---- Listening History ----

  async getListeningHistory(limit = MAX_HISTORY_RECORDS): Promise<ListeningSessionRecord[]> {
    await this.init()
    if (this.mode === 'indexeddb') {
      const all = await this.runTx<ListeningSessionRecord[]>(
        STORES.history,
        'readonly',
        (s) => s.getAll(),
      )
      if (Array.isArray(all)) {
        const sorted = all.sort((a, b) => b.startedAt - a.startedAt).slice(0, limit)
        this.memHistory = sorted
        return sorted
      }
    }
    return this.memHistory.slice(0, limit)
  }

  async saveListeningSession(record: ListeningSessionRecord): Promise<void> {
    await this.init()
    this.memHistory = [
      record,
      ...this.memHistory.filter((r) => r.id !== record.id),
    ].slice(0, MAX_HISTORY_RECORDS)
    if (this.mode === 'indexeddb') {
      await this.runTx(STORES.history, 'readwrite', (s) => s.put(record))
    }
  }

  async deleteListeningSession(sessionId: string): Promise<void> {
    await this.init()
    this.memHistory = this.memHistory.filter((r) => r.id !== sessionId)
    if (this.mode === 'indexeddb') {
      await this.runTx(STORES.history, 'readwrite', (s) => s.delete(sessionId))
    }
  }

  async clearListeningHistory(): Promise<void> {
    await this.init()
    this.memHistory = []
    await this.clearStore(STORES.history)
  }

  // ---- Listening Intelligence State ----

  async getIntelligenceState(): Promise<ListeningIntelligenceState | null> {
    await this.init()
    if (this.mode === 'indexeddb') {
      const stored = await this.runTx<ListeningIntelligenceState | undefined>(
        STORES.intelligence,
        'readonly',
        (s) => s.get('summary'),
      )
      if (stored) {
        this.memIntelligence = stored
        return stored
      }
    }
    return this.memIntelligence
  }

  async saveIntelligenceState(state: ListeningIntelligenceState): Promise<void> {
    await this.init()
    this.memIntelligence = state
    if (this.mode === 'indexeddb') {
      await this.runTx(STORES.intelligence, 'readwrite', (s) =>
        s.put(state, 'summary'),
      )
    }
  }

  async clearIntelligenceState(): Promise<void> {
    await this.init()
    this.memIntelligence = null
    await this.clearStore(STORES.intelligence)
  }

  // ---- Achievements ----

  async getAchievements(): Promise<AchievementRecord[]> {
    await this.init()
    if (this.mode === 'indexeddb') {
      const all = await this.runTx<AchievementRecord[]>(
        STORES.achievements,
        'readonly',
        (s) => s.getAll(),
      )
      if (Array.isArray(all)) {
        this.memAchievements = all
        return all
      }
    }
    return this.memAchievements
  }

  async saveAchievements(records: AchievementRecord[]): Promise<void> {
    await this.init()
    this.memAchievements = records
    if (this.mode === 'indexeddb' && this.db) {
      try {
        await new Promise<void>((resolve, reject) => {
          const tx = this.db!.transaction(STORES.achievements, 'readwrite')
          const store = tx.objectStore(STORES.achievements)
          for (const rec of records) {
            store.put(rec)
          }
          tx.oncomplete = () => resolve()
          tx.onerror = () => reject(tx.error)
        })
      } catch (err) {
        this.lastError =
          err instanceof Error ? err.message : 'Failed saving achievements'
      }
    }
  }

  async clearAchievements(): Promise<void> {
    await this.init()
    this.memAchievements = []
    await this.clearStore(STORES.achievements)
  }

  // ---- Guardian Consent ----

  async getConsent(): Promise<GuardianConsentState> {
    await this.init()
    if (this.mode === 'indexeddb') {
      const stored = await this.runTx<GuardianConsentState | undefined>(
        STORES.consent,
        'readonly',
        (s) => s.get('guardian'),
      )
      if (stored) {
        // Always enforce cloudSyncEnabled = false while cloud infrastructure is unimplemented
        this.memConsent = {
          ...DEFAULT_GUARDIAN_CONSENT,
          ...stored,
          cloudSyncEnabled: false,
          cloudSyncStatus: 'not_implemented',
        }
        return this.memConsent
      }
    }
    return this.memConsent
  }

  async saveConsent(consent: GuardianConsentState): Promise<GuardianConsentState> {
    await this.init()
    const normalized: GuardianConsentState = {
      ...DEFAULT_GUARDIAN_CONSENT,
      ...consent,
      cloudSyncEnabled: false,
      cloudSyncStatus: 'not_implemented',
    }
    this.memConsent = normalized
    if (this.mode === 'indexeddb') {
      await this.runTx(STORES.consent, 'readwrite', (s) =>
        s.put(normalized, 'guardian'),
      )
    }
    // If user withdraws analytics consent, immediately erase any locally buffered aggregate counters
    if (!normalized.analyticsConsent) {
      await this.clearAnonymousAnalytics()
    }
    return normalized
  }

  // ---- Station Reports ----

  async getStationReports(): Promise<StationReportRecord[]> {
    await this.init()
    if (this.mode === 'indexeddb') {
      const all = await this.runTx<StationReportRecord[]>(
        STORES.reports,
        'readonly',
        (s) => s.getAll(),
      )
      if (Array.isArray(all)) {
        const sorted = all.sort((a, b) => b.reportedAt - a.reportedAt)
        this.memReports = sorted
        return sorted
      }
    }
    return this.memReports
  }

  async addStationReport(report: StationReportRecord): Promise<StationReportRecord[]> {
    await this.init()
    this.memReports = [report, ...this.memReports]
    if (this.mode === 'indexeddb') {
      await this.runTx(STORES.reports, 'readwrite', (s) => s.put(report))
    }
    return this.memReports
  }

  async deleteStationReport(reportId: string): Promise<StationReportRecord[]> {
    await this.init()
    this.memReports = this.memReports.filter((r) => r.id !== reportId)
    if (this.mode === 'indexeddb') {
      await this.runTx(STORES.reports, 'readwrite', (s) => s.delete(reportId))
    }
    return this.memReports
  }

  // ---- Optional Anonymous Aggregate Analytics (Local Transparent Buffer; Opt-In Only) ----

  async getAnonymousAnalytics(): Promise<AnonymousAnalyticsAggregate | null> {
    await this.init()
    const consent = await this.getConsent()
    if (!consent.analyticsConsent) return null
    if (this.mode === 'indexeddb') {
      const stored = await this.runTx<AnonymousAnalyticsAggregate | undefined>(
        STORES.analytics,
        'readonly',
        (s) => s.get('agg'),
      )
      if (stored) {
        this.memAnalytics = stored
        return stored
      }
    }
    return this.memAnalytics ?? { ...EMPTY_ANALYTICS_AGGREGATE }
  }

  async incrementAnonymousMetric(
    metric: keyof Omit<AnonymousAnalyticsAggregate, 'lastUpdatedAt'>,
  ): Promise<void> {
    const consent = await this.getConsent()
    if (!consent.analyticsConsent) return
    const current = (await this.getAnonymousAnalytics()) ?? {
      ...EMPTY_ANALYTICS_AGGREGATE,
    }
    const next: AnonymousAnalyticsAggregate = {
      ...current,
      [metric]: current[metric] + 1,
      lastUpdatedAt: Date.now(),
    }
    this.memAnalytics = next
    if (this.mode === 'indexeddb') {
      await this.runTx(STORES.analytics, 'readwrite', (s) => s.put(next, 'agg'))
    }
  }

  async clearAnonymousAnalytics(): Promise<void> {
    this.memAnalytics = null
    await this.clearStore(STORES.analytics)
  }

  // ---- Data Export & Full Permanent Deletion ----

  async exportExplorerData(): Promise<ExplorerDataExport> {
    const [profile, consent, history, intelligence, achievements, reports, analytics] =
      await Promise.all([
        this.getProfile(),
        this.getConsent(),
        this.getListeningHistory(),
        this.getIntelligenceState(),
        this.getAchievements(),
        this.getStationReports(),
        this.getAnonymousAnalytics(),
      ])

    return {
      schemaVersion: 'sonora-explorer-export-v1',
      exportedAt: new Date().toISOString(),
      privacyNotice:
        'Exported directly from your browser local storage (IndexedDB). Browser-local storage is not encrypted at rest; keep exported files secure.',
      storageBackend: this.mode,
      profile,
      consent,
      listeningHistoryCount: history.length,
      listeningHistory: history,
      listeningIntelligence: intelligence,
      achievements,
      stationReports: reports,
      anonymousAnalyticsLocalBuffer: consent.analyticsConsent ? analytics : null,
    }
  }

  async deleteExplorerProfileAndData(): Promise<void> {
    await this.init()
    this.memProfile = null
    this.memHistory = []
    this.memIntelligence = null
    this.memAchievements = []
    this.memReports = []
    this.memAnalytics = null
    this.memConsent = { ...DEFAULT_GUARDIAN_CONSENT }

    await Promise.all([
      this.clearStore(STORES.profile),
      this.clearStore(STORES.history),
      this.clearStore(STORES.intelligence),
      this.clearStore(STORES.achievements),
      this.clearStore(STORES.reports),
      this.clearStore(STORES.analytics),
      this.clearStore(STORES.consent),
    ])
  }
}
