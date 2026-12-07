import type { RadioStation } from '../types'

export type DiagnosticEventSource =
  | 'audio'
  | 'hls'
  | 'connection'
  | 'application'
  | 'intelligence'

export type DiagnosticEventType =
  | 'loadstart'
  | 'loadedmetadata'
  | 'loadeddata'
  | 'canplay'
  | 'playing'
  | 'timeupdate'
  | 'waiting'
  | 'stalled'
  | 'suspend'
  | 'pause'
  | 'ended'
  | 'error'
  | 'abort'
  | 'emptied'
  | 'play_rejected'
  | 'hls_manifest_loading'
  | 'hls_manifest_parsed'
  | 'hls_frag_loaded'
  | 'hls_error'
  | 'hls_recovered'
  | 'app_tune'
  | 'app_pause'
  | 'app_stop'
  | 'app_reinit'
  | 'app_attach'
  | 'app_detach'
  | 'app_competing_request'
  | 'app_lifecycle_anomaly'
  | 'monitor_heartbeat'
  | 'engine_diagnosis'
  | 'engine_recovery'

export interface DiagnosticEvent {
  id: number
  timestamp: number
  elapsedMs: number
  type: DiagnosticEventType
  source: DiagnosticEventSource
  stationId: string | null
  stationName: string | null
  streamUrl: string | null
  codec: string | null
  mimeType: string | null
  currentTime: number
  readyState: number
  networkState: number
  bufferedRanges: Array<[number, number]>
  paused: boolean
  audioErrorCode: number | null
  userInitiated: boolean
  appInitiated: boolean
  detail: string
}

export type FailureClassification =
  | 'none'
  | 'server_unreachable'
  | 'server_timeout'
  | 'server_disconnected'
  | 'playback_frozen'
  | 'repeated_buffering'
  | 'unexpected_pause'
  | 'codec_unsupported'
  | 'hls_failure'
  | 'network_offline'
  | 'mixed_content'
  | 'autoplay_blocked'
  | 'app_lifecycle_bug'
  | 'competing_request'
  | 'invalid_url'

export type RecoveryStrategy =
  | 'none'
  | 'retry_connection'
  | 'reinit_pipeline'
  | 'recover_hls'
  | 'recheck_url'
  | 'switch_playback_method'
  | 'suggest_same_city'
  | 'suggest_nearby'

export type SignalHealth =
  | 'idle'
  | 'healthy'
  | 'degraded'
  | 'recovering'
  | 'critical'

export interface ConnectionMonitorState {
  status: 'idle' | 'connecting' | 'established' | 'receiving' | 'stalled' | 'disconnected' | 'timeout' | 'offline'
  connectLatencyMs: number | null
  lastDataAt: number | null
  lastNetworkState: number
  bufferedAheadSec: number
  disconnectCount: number
  summary: string
}

export interface AudioMonitorState {
  status: 'idle' | 'starting' | 'progressing' | 'buffering' | 'frozen' | 'unexpected_pause' | 'paused_by_user' | 'silent_advancing'
  playbackConfirmed: boolean
  currentTimeSec: number
  continuousPlaybackSec: number
  bufferingEventsInWindow: number
  frozenForSec: number
  lastProgressAt: number | null
  summary: string
}

export interface ApplicationMonitorState {
  status: 'healthy' | 'warning' | 'anomaly'
  engineAttached: boolean
  audioElementGeneration: number
  competingRequestCount: number
  unexpectedResetCount: number
  appInitiatedPauses: number
  userInitiatedPauses: number
  lastTransition: string
  summary: string
}

export interface StationIntelligenceRecord {
  stationId: string
  stationName: string
  codec: string | null
  successCount: number
  failureCount: number
  avgConnectionTimeMs: number | null
  avgPlaybackDurationMs: number | null
  longestPlaybackMs: number
  lastSuccessAt: number | null
  lastFailureAt: number | null
  cooldownUntil: number
  failureCategories: Partial<Record<FailureClassification, number>>
  recoveryAttempts: number
  recoverySuccesses: number
  reliabilityScore: number
}

export interface ConnectionTestResult {
  stationId: string
  testedAt: number
  reachable: 'verified' | 'opaque-cors' | 'unreachable' | 'invalid-url'
  latencyMs: number
  httpStatus: number | null
  contentType: string | null
  detail: string
}

export interface DiagnosisReport {
  classification: FailureClassification
  confidence: 'high' | 'medium' | 'low'
  likelyRootCause: string
  recommendedStrategy: RecoveryStrategy
  shouldAutoRecover: boolean
  penalizeStation: boolean
}

export interface IntelligenceSnapshot {
  engineStatus: 'standby' | 'monitoring' | 'diagnosing' | 'recovering' | 'intervention_needed'
  signalHealth: SignalHealth
  activeStation: RadioStation | null
  playbackDurationSec: number
  connection: ConnectionMonitorState
  audio: AudioMonitorState
  application: ApplicationMonitorState
  diagnosis: DiagnosisReport
  recovery: {
    active: boolean
    strategy: RecoveryStrategy
    attempts: number
    maxAttempts: number
    nextRetryInMs: number | null
    lastOutcome: string | null
  }
  stationRecord: StationIntelligenceRecord | null
  lastConnectionTest: ConnectionTestResult | null
  timeline: DiagnosticEvent[]
}
