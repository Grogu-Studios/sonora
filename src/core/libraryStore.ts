import type {
  GraphicsProfile,
  RadioStation,
  RecentPlayEntry,
  StorageAdapter,
  UserPreferences,
} from './types'

const KEYS = {
  favourites: 'sonora.favourites.v1',
  recent: 'sonora.recent.v1',
  preferences: 'sonora.prefs.v2',
}

function detectDefaultGraphicsProfile(): GraphicsProfile {
  if (typeof navigator === 'undefined') return 'balanced'
  const cores = navigator.hardwareConcurrency ?? 4
  const mem = (navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 8
  const isMobile =
    typeof window !== 'undefined' &&
    Math.min(window.innerWidth, window.innerHeight) < 768
  if (isMobile) return 'balanced'
  if (cores >= 8 && mem >= 8) return 'ultra'
  if (cores <= 2 || mem <= 2) return 'performance'
  return 'balanced'
}

const DEFAULT_PREFERENCES: UserPreferences = {
  volume: 0.82,
  muted: false,
  autoRotate: true,
  dayNightLighting: true,
  showClouds: true,
  viewMode: '3d',
  graphicsProfile: detectDefaultGraphicsProfile(),
  adaptiveResolution: true,
  showPerfHud: false,
}

const MAX_RECENT = 24

export class MemoryStorageAdapter implements StorageAdapter {
  private map = new Map<string, string>()
  getItem(key: string): string | null {
    return this.map.get(key) ?? null
  }
  setItem(key: string, value: string): void {
    this.map.set(key, value)
  }
}

export class LibraryStore {
  private storage: StorageAdapter

  constructor(storage?: StorageAdapter) {
    this.storage = storage ?? new MemoryStorageAdapter()
  }

  getFavourites(): RadioStation[] {
    return this.readJson<RadioStation[]>(KEYS.favourites, [])
  }

  isFavourite(stationId: string): boolean {
    return this.getFavourites().some((s) => s.id === stationId)
  }

  toggleFavourite(station: RadioStation): RadioStation[] {
    const current = this.getFavourites()
    const exists = current.some((s) => s.id === station.id)
    const next = exists
      ? current.filter((s) => s.id !== station.id)
      : [station, ...current]
    this.writeJson(KEYS.favourites, next)
    return next
  }

  getRecent(): RecentPlayEntry[] {
    return this.readJson<RecentPlayEntry[]>(KEYS.recent, [])
  }

  recordPlay(station: RadioStation): RecentPlayEntry[] {
    const current = this.getRecent().filter(
      (entry) => entry.station.id !== station.id,
    )
    const next: RecentPlayEntry[] = [
      { station, playedAt: Date.now() },
      ...current,
    ].slice(0, MAX_RECENT)
    this.writeJson(KEYS.recent, next)
    return next
  }

  clearRecent(): RecentPlayEntry[] {
    this.writeJson(KEYS.recent, [])
    return []
  }

  hasSavedPreferences(): boolean {
    try {
      return this.storage.getItem(KEYS.preferences) !== null
    } catch {
      return false
    }
  }

  getPreferences(): UserPreferences {
    const saved = this.readJson<Partial<UserPreferences>>(KEYS.preferences, {})
    return { ...DEFAULT_PREFERENCES, ...saved }
  }

  savePreferences(partial: Partial<UserPreferences>): UserPreferences {
    const next = { ...this.getPreferences(), ...partial }
    this.writeJson(KEYS.preferences, next)
    return next
  }

  resetPreferences(): UserPreferences {
    const defaults: UserPreferences = {
      ...DEFAULT_PREFERENCES,
      graphicsProfile: detectDefaultGraphicsProfile(),
    }
    this.writeJson(KEYS.preferences, defaults)
    return defaults
  }

  clearAllLocalLibrary(): void {
    this.writeJson(KEYS.favourites, [])
    this.writeJson(KEYS.recent, [])
  }

  private readJson<T>(key: string, fallback: T): T {
    try {
      const raw = this.storage.getItem(key)
      if (!raw) return fallback
      return JSON.parse(raw) as T
    } catch {
      return fallback
    }
  }

  private writeJson<T>(key: string, value: T): void {
    try {
      this.storage.setItem(key, JSON.stringify(value))
    } catch {
      // Ignore quota / private browsing write errors gracefully
    }
  }
}
