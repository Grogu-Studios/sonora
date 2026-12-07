import type { DiagnosticEvent } from './intelligence/types'

export type GraphicsProfile = 'ultra' | 'balanced' | 'performance'

export interface RadioStation {
  id: string
  name: string
  country: string
  countryCode: string
  state?: string
  city?: string
  latitude?: number
  longitude?: number
  tags: string[]
  homepage?: string
  favicon?: string
  streamUrl: string
  codec?: string
  bitrate?: number
  votes?: number
  isHttps: boolean
  isHls: boolean
  isCurated?: boolean
}

export interface StationCluster {
  id: string
  label: string
  country: string
  countryCode: string
  latitude: number
  longitude: number
  stations: RadioStation[]
}

export type PlaybackStatus =
  | 'idle'
  | 'connecting'
  | 'buffering'
  | 'playing'
  | 'paused'
  | 'interrupted'
  | 'recovering'
  | 'error'

export type PlaybackStage =
  | 'idle'
  | 'initiating'
  | 'connected'
  | 'metadata'
  | 'playing'
  | 'interrupted'
  | 'recovering'
  | 'unavailable'

export type PlaybackErrorKind =
  | 'timeout'
  | 'network'
  | 'codec'
  | 'autoplay'
  | 'mixed-content'
  | 'offline'
  | 'frozen'
  | 'unexpected-pause'
  | 'invalid-url'
  | 'unknown'

export interface PlaybackState {
  station: RadioStation | null
  status: PlaybackStatus
  stage: PlaybackStage
  volume: number
  muted: boolean
  errorMessage: string | null
  errorKind: PlaybackErrorKind | null
  attemptCount: number
  startedAt: number | null
  playbackConfirmed: boolean
}

export interface RecoverySuggestions {
  sameCity: RadioStation[]
  nearby: Array<{ station: RadioStation; distanceKm: number }>
  fallback: RadioStation | null
}

export interface RecentPlayEntry {
  station: RadioStation
  playedAt: number
}

export interface UserPreferences {
  volume: number
  muted: boolean
  autoRotate: boolean
  dayNightLighting: boolean
  showClouds: boolean
  viewMode: '3d' | '2d'
  graphicsProfile: GraphicsProfile
  adaptiveResolution: boolean
  showPerfHud: boolean
}

export interface PerformanceMetrics {
  fps: number
  avgFps: number
  frameTimeMs: number
  maxFrameTimeMs: number
  renderWidth: number
  renderHeight: number
  dpr: number
  effectiveDpr: number
  profile: GraphicsProfile
  visibleMarkers: number
  totalSignals: number
  webglAvailable: boolean
  gpuRenderer: string
}

export interface StationSearchOptions {
  query?: string
  country?: string
  tag?: string
  limit?: number
}

export interface AudioPlayOptions {
  cacheBust?: boolean
  preferNativeHls?: boolean
}

export interface AudioRuntimeSnapshot {
  currentTime: number
  paused: boolean
  readyState: number
  networkState: number
  bufferedRanges: Array<[number, number]>
  audioGeneration: number
  activeUrl: string | null
  isOnline: boolean
}

export interface AudioEngineCallbacks {
  onConnected: () => void
  onMetadata: () => void
  onPlaying: () => void
  onPlaybackConfirmed?: () => void
  onBuffering: () => void
  onInterrupted: (message: string) => void
  onPaused: (userInitiated: boolean) => void
  onError: (message: string, kind: PlaybackErrorKind) => void
  onDiagnosticEvent?: (event: Omit<DiagnosticEvent, 'id'>) => void
}

export interface AudioEngine {
  play(station: RadioStation, options?: AudioPlayOptions): Promise<void>
  pause(userInitiated?: boolean): void
  stop(): void
  reinitialize(): number
  recoverHls(): boolean
  getSnapshot(): AudioRuntimeSnapshot
  setVolume(volume: number): void
  setMuted(muted: boolean): void
  setCallbacks(callbacks: AudioEngineCallbacks | null): void
  dispose(): void
}

export interface StationReliabilityProvider {
  isDeprioritized(stationId: string, now?: number): boolean
  getReliabilityRank(station: RadioStation, now?: number): number
  sortStations(stations: RadioStation[]): RadioStation[]
}

export interface StorageAdapter {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
}

export interface RadioDiscoveryResult {
  stations: RadioStation[]
  source: 'live-api' | 'cache' | 'fallback'
  providerHost?: string
}
