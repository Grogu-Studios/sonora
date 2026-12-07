import type { PlaybackController } from '../playbackController'
import type { PlaybackErrorKind, PlaybackState, RadioStation } from '../types'
import {
  ApplicationMonitor,
  AudioMonitor,
  ConnectionMonitor,
} from './monitors'
import type { StationIntelligenceDatabase } from './stationDatabase'
import type {
  ConnectionTestResult,
  DiagnosisReport,
  DiagnosticEvent,
  FailureClassification,
  IntelligenceSnapshot,
  RecoveryStrategy,
  SignalHealth,
} from './types'

type SnapshotListener = (snapshot: IntelligenceSnapshot) => void

const MAX_TIMELINE_EVENTS = 90
const MAX_AUTO_RECOVERIES = 3
const BACKOFF_MS = [1200, 2600, 4800]
const HEARTBEAT_INTERVAL_MS = 1000

const HEALTHY_DIAGNOSIS: DiagnosisReport = {
  classification: 'none',
  confidence: 'high',
  likelyRootCause: 'No playback anomalies detected.',
  recommendedStrategy: 'none',
  shouldAutoRecover: false,
  penalizeStation: false,
}

/**
 * SONORA Autonomous Radio Intelligence Engine.
 * Framework-independent, rules-based supervisor combining ConnectionMonitor,
 * AudioMonitor, ApplicationMonitor, and StationIntelligenceDatabase.
 *
 * Continuously evaluates playback health, diagnoses Symptoms A/B/C cleanly,
 * executes bounded exponential-backoff recovery without infinite loops,
 * and never silently switches stations without user consent.
 */
export class RadioIntelligenceEngine {
  private controller: PlaybackController
  private database: StationIntelligenceDatabase
  private connectionMonitor = new ConnectionMonitor()
  private audioMonitor = new AudioMonitor()
  private applicationMonitor = new ApplicationMonitor()

  private listeners = new Set<SnapshotListener>()
  private timeline: DiagnosticEvent[] = []
  private nextEventId = 1

  private activeStation: RadioStation | null = null
  private sessionConfirmedAt: number | null = null
  private diagnosis: DiagnosisReport = HEALTHY_DIAGNOSIS
  private lastConnectionTest: ConnectionTestResult | null = null

  private recoveryActive = false
  private recoveryStrategy: RecoveryStrategy = 'none'
  private recoveryAttempts = 0
  private recoveryTimerId: ReturnType<typeof setTimeout> | null = null
  private nextRetryAt: number | null = null
  private lastRecoveryOutcome: string | null = null
  private inRecoveryAttempt = false

  private heartbeatId: ReturnType<typeof setInterval> | null = null
  private unsubState: (() => void) | null = null
  private unsubDiag: (() => void) | null = null
  private onDatabaseUpdated?: () => void
  private lastPlaybackStatus: PlaybackState['status'] = 'idle'
  private isTabHidden = false

  constructor(
    controller: PlaybackController,
    database: StationIntelligenceDatabase,
    options?: {
      onDatabaseUpdated?: () => void
    },
  ) {
    this.controller = controller
    this.database = database
    this.onDatabaseUpdated = options?.onDatabaseUpdated

    this.unsubDiag = this.controller.subscribeDiagnostics((raw) => {
      this.handleDiagnosticEvent(raw)
    })

    this.unsubState = this.controller.subscribe((state) => {
      this.handlePlaybackStateChange(state)
    })
  }

  setTabHidden(hidden: boolean): void {
    this.isTabHidden = hidden
  }

  subscribe(listener: SnapshotListener): () => void {
    this.listeners.add(listener)
    listener(this.getSnapshot())
    return () => {
      this.listeners.delete(listener)
    }
  }

  getSnapshot(): IntelligenceSnapshot {
    const pb = this.controller.getState()
    const conn = this.connectionMonitor.getState()
    const audio = this.audioMonitor.getState()
    const app = this.applicationMonitor.getState()
    const station = pb.station ?? this.activeStation
    const stationRecord = station ? this.database.getRecord(station.id) : null

    const playbackDurationSec =
      this.sessionConfirmedAt && pb.status === 'playing'
        ? Math.max(audio.continuousPlaybackSec, Math.floor((Date.now() - this.sessionConfirmedAt) / 1000))
        : audio.continuousPlaybackSec

    let signalHealth: SignalHealth = 'idle'
    if (pb.status === 'idle' && !station) {
      signalHealth = 'idle'
    } else if (this.recoveryActive || pb.status === 'recovering') {
      signalHealth = 'recovering'
    } else if (pb.status === 'error' || this.diagnosis.classification !== 'none') {
      signalHealth =
        this.diagnosis.classification === 'repeated_buffering' ||
        this.diagnosis.classification === 'competing_request'
          ? 'degraded'
          : 'critical'
    } else if (pb.status === 'buffering' || pb.status === 'connecting') {
      signalHealth = audio.bufferingEventsInWindow >= 2 ? 'degraded' : 'healthy'
    } else if (pb.status === 'playing') {
      signalHealth = audio.status === 'frozen' ? 'critical' : 'healthy'
    } else if (pb.status === 'paused') {
      signalHealth = 'idle'
    }

    let engineStatus: IntelligenceSnapshot['engineStatus'] = 'standby'
    if (this.recoveryActive || pb.status === 'recovering') {
      engineStatus = 'recovering'
    } else if (pb.status === 'error' || (this.diagnosis.classification !== 'none' && !this.diagnosis.shouldAutoRecover)) {
      engineStatus = 'intervention_needed'
    } else if (station && pb.status !== 'idle' && pb.status !== 'paused') {
      engineStatus = 'monitoring'
    }

    const nextRetryInMs =
      this.nextRetryAt !== null ? Math.max(0, this.nextRetryAt - Date.now()) : null

    return {
      engineStatus,
      signalHealth,
      activeStation: station,
      playbackDurationSec,
      connection: conn,
      audio,
      application: app,
      diagnosis: this.diagnosis,
      recovery: {
        active: this.recoveryActive,
        strategy: this.recoveryStrategy,
        attempts: this.recoveryAttempts,
        maxAttempts: MAX_AUTO_RECOVERIES,
        nextRetryInMs,
        lastOutcome: this.lastRecoveryOutcome,
      },
      stationRecord,
      lastConnectionTest: this.lastConnectionTest,
      timeline: this.timeline,
    }
  }

  /**
   * Manual Console action: run an immediate structured diagnosis of the active station.
   */
  diagnoseNow(): DiagnosisReport {
    const pb = this.controller.getState()
    const report = this.evaluateCurrentFailure(pb.errorKind, pb.errorMessage)
    this.diagnosis = report
    this.pushEngineEvent(
      'engine_diagnosis',
      `Diagnosis: ${report.classification} (${report.confidence}) — ${report.likelyRootCause}`,
    )
    this.publish()
    return report
  }

  /**
   * Manual Console action: reset recovery budget and retry connection immediately.
   */
  async manualRetry(): Promise<void> {
    const station = this.controller.getState().station ?? this.activeStation
    if (!station) return
    this.cancelPendingRecovery()
    this.recoveryAttempts = 0
    this.diagnosis = HEALTHY_DIAGNOSIS
    this.pushEngineEvent('engine_recovery', `Manual retry initiated for ${station.name}`)
    await this.controller.tuneTo(station, {
      isRetry: true,
      playOptions: { cacheBust: true },
    })
  }

  /**
   * Manual Console action: probe reachability & response headers of a station URL.
   * Honestly distinguishes verified HTTP 200 vs CORS-opaque responses vs unreachable endpoints.
   */
  async runConnectionTest(station: RadioStation): Promise<ConnectionTestResult> {
    const started = Date.now()
    try {
      const parsed = new URL(station.streamUrl)
      if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
        const res: ConnectionTestResult = {
          stationId: station.id,
          testedAt: Date.now(),
          reachable: 'invalid-url',
          latencyMs: 0,
          httpStatus: null,
          contentType: null,
          detail: 'Stream URL uses an unsupported protocol.',
        }
        this.lastConnectionTest = res
        this.publish()
        return res
      }
    } catch {
      const res: ConnectionTestResult = {
        stationId: station.id,
        testedAt: Date.now(),
        reachable: 'invalid-url',
        latencyMs: 0,
        httpStatus: null,
        contentType: null,
        detail: 'Stream URL is malformed.',
      }
      this.lastConnectionTest = res
      this.publish()
      return res
    }

    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), 5000)
    try {
      const response = await fetch(station.streamUrl, {
        method: 'GET',
        signal: controller.signal,
      })
      clearTimeout(timer)
      const latencyMs = Math.max(1, Date.now() - started)
      const contentType = response.headers.get('content-type')
      response.body?.cancel().catch(() => {})
      const res: ConnectionTestResult = {
        stationId: station.id,
        testedAt: Date.now(),
        reachable: response.ok ? 'verified' : 'unreachable',
        latencyMs,
        httpStatus: response.status,
        contentType,
        detail: response.ok
          ? `Server responded HTTP ${response.status} (${contentType || 'stream'}) in ${latencyMs} ms.`
          : `Server rejected stream with HTTP ${response.status}.`,
      }
      this.lastConnectionTest = res
      this.pushEngineEvent('engine_diagnosis', `Connection test: ${res.detail}`)
      this.publish()
      return res
    } catch {
      clearTimeout(timer)
      // Fallback no-cors probe to distinguish CORS-restricted live servers from truly unreachable ones
      const c2 = new AbortController()
      const t2 = setTimeout(() => c2.abort(), 4500)
      try {
        await fetch(station.streamUrl, {
          method: 'GET',
          mode: 'no-cors',
          signal: c2.signal,
        })
        clearTimeout(t2)
        const latencyMs = Math.max(1, Date.now() - started)
        const res: ConnectionTestResult = {
          stationId: station.id,
          testedAt: Date.now(),
          reachable: 'opaque-cors',
          latencyMs,
          httpStatus: null,
          contentType: null,
          detail: `Host responded in ${latencyMs} ms (headers hidden by broadcaster CORS policy; <audio> playback still permitted).`,
        }
        this.lastConnectionTest = res
        this.pushEngineEvent('engine_diagnosis', `Connection test: ${res.detail}`)
        this.publish()
        return res
      } catch {
        clearTimeout(t2)
        const latencyMs = Math.max(1, Date.now() - started)
        const res: ConnectionTestResult = {
          stationId: station.id,
          testedAt: Date.now(),
          reachable: 'unreachable',
          latencyMs,
          httpStatus: null,
          contentType: null,
          detail: `Host did not respond within ${latencyMs} ms (offline, blocked, or network unreachable).`,
        }
        this.lastConnectionTest = res
        this.pushEngineEvent('engine_diagnosis', `Connection test: ${res.detail}`)
        this.publish()
        return res
      }
    }
  }

  dispose(): void {
    this.stopHeartbeat()
    this.cancelPendingRecovery()
    this.unsubState?.()
    this.unsubDiag?.()
    this.listeners.clear()
  }

  private handleDiagnosticEvent(raw: Omit<DiagnosticEvent, 'id'>): void {
    const event: DiagnosticEvent = {
      ...raw,
      id: this.nextEventId++,
    }
    this.pushTimeline(event)

    const isOnline = this.controller.getAudioSnapshot().isOnline
    this.connectionMonitor.ingest(event, isOnline)
    this.audioMonitor.ingest(event)
    this.applicationMonitor.ingest(event)

    // Detect repeated buffering while playing -> proactive degraded diagnosis
    const audioState = this.audioMonitor.getState()
    if (
      audioState.bufferingEventsInWindow >= 3 &&
      !this.recoveryActive &&
      this.controller.getState().station
    ) {
      this.triggerAutonomousDiagnosisAndRecovery(
        'repeated_buffering',
        'Repeated audio buffering stalls detected (3+ stalls in 20s).',
      )
      return
    }

    this.publish()
  }

  private handlePlaybackStateChange(state: PlaybackState): void {
    const prevStatus = this.lastPlaybackStatus
    this.lastPlaybackStatus = state.status

    // Record sustained playback duration before switching/stopping a confirmed session
    if (
      this.activeStation &&
      this.sessionConfirmedAt &&
      (state.station?.id !== this.activeStation.id ||
        state.status === 'paused' ||
        state.status === 'idle' ||
        state.status === 'error')
    ) {
      const durationMs = Date.now() - this.sessionConfirmedAt
      this.database.recordPlaybackDuration(this.activeStation, durationMs)
      this.sessionConfirmedAt = null
      this.onDatabaseUpdated?.()
    }

    // Switched to a brand-new station -> clean slate
    if (state.station && state.station.id !== this.activeStation?.id) {
      this.cancelPendingRecovery()
      this.activeStation = state.station
      this.recoveryAttempts = 0
      this.lastRecoveryOutcome = null
      this.diagnosis = HEALTHY_DIAGNOSIS
      this.lastConnectionTest = null
      this.connectionMonitor.resetForAttempt()
      this.audioMonitor.resetForAttempt()
    }

    if (state.status === 'connecting' && prevStatus !== 'connecting') {
      this.connectionMonitor.resetForAttempt()
      this.audioMonitor.resetForAttempt()
      this.startHeartbeat()
    }

    if (state.status === 'playing' && state.playbackConfirmed && state.station) {
      this.sessionConfirmedAt = this.sessionConfirmedAt ?? Date.now()
      const latency = this.connectionMonitor.getState().connectLatencyMs
      const wasRecovery = this.inRecoveryAttempt || this.recoveryActive
      this.database.recordConnectionSuccess(state.station, latency, wasRecovery)
      if (wasRecovery) {
        this.lastRecoveryOutcome = `Recovered via ${this.recoveryStrategy} (attempt ${this.recoveryAttempts})`
        this.pushEngineEvent('engine_recovery', this.lastRecoveryOutcome)
      }
      this.inRecoveryAttempt = false
      this.cancelPendingRecovery()
      this.recoveryAttempts = 0
      this.diagnosis = HEALTHY_DIAGNOSIS
      this.startHeartbeat()
      this.onDatabaseUpdated?.()
    }

    if (state.status === 'paused' || state.status === 'idle') {
      this.cancelPendingRecovery()
      this.stopHeartbeat()
      if (state.status === 'idle') {
        this.connectionMonitor.resetIdle()
        this.audioMonitor.resetIdle()
        this.diagnosis = HEALTHY_DIAGNOSIS
      }
    }

    if (state.status === 'interrupted' && state.station) {
      if (state.errorKind === 'unexpected-pause') {
        this.triggerAutonomousDiagnosisAndRecovery(
          'unexpected_pause',
          'Audio element paused unexpectedly without listener action.',
        )
      } else if (state.errorKind === 'frozen') {
        this.triggerAutonomousDiagnosisAndRecovery(
          'playback_frozen',
          state.errorMessage || 'Audio playback clock froze.',
        )
      }
    }

    if (state.status === 'error' && state.station) {
      this.inRecoveryAttempt = false
      const report = this.evaluateCurrentFailure(
        state.errorKind,
        state.errorMessage,
      )
      this.handleFailureReport(state.station, report)
    }

    this.publish()
  }

  private startHeartbeat(): void {
    if (this.heartbeatId !== null) return
    this.heartbeatId = setInterval(() => this.runHeartbeat(), HEARTBEAT_INTERVAL_MS)
  }

  private stopHeartbeat(): void {
    if (this.heartbeatId !== null) {
      clearInterval(this.heartbeatId)
      this.heartbeatId = null
    }
  }

  private runHeartbeat(): void {
    const pb = this.controller.getState()
    if (!pb.station || pb.status === 'idle' || pb.status === 'paused') {
      this.stopHeartbeat()
      return
    }

    // Respect tab suspension — never falsely blame a station while tab is background-suspended
    if (this.isTabHidden) return

    // ApplicationMonitor check: ensure controller callbacks are still attached
    if (!this.controller.isAttached()) {
      this.applicationMonitor.recordDetach(true)
      this.controller.attach()
      this.applicationMonitor.recordAttach()
      this.pushEngineEvent(
        'app_lifecycle_anomaly',
        'Detected detached audio callbacks during active session — reattached automatically.',
      )
    }

    const snap = this.controller.getAudioSnapshot()
    const isExpectedPlaying = pb.status === 'playing' || pb.status === 'buffering'

    this.audioMonitor.evaluateHeartbeat(
      Date.now(),
      isExpectedPlaying,
      snap.paused,
      snap.currentTime,
      snap.readyState,
    )

    const audioState = this.audioMonitor.getState()

    // Symptom A detected: UI says playing, but audio clock froze >= 4.5s!
    if (audioState.status === 'frozen' && !this.recoveryActive) {
      this.controller.markFrozen(audioState.summary)
      this.triggerAutonomousDiagnosisAndRecovery(
        'playback_frozen',
        audioState.summary,
      )
      return
    }

    // Symptom B detected on heartbeat: audio element entered paused state unexpectedly!
    if (audioState.status === 'unexpected_pause' && !this.recoveryActive) {
      this.triggerAutonomousDiagnosisAndRecovery(
        'unexpected_pause',
        audioState.summary,
      )
      return
    }

    this.publish()
  }

  private triggerAutonomousDiagnosisAndRecovery(
    forcedClass: FailureClassification,
    detail: string,
  ): void {
    const station = this.controller.getState().station
    if (!station) return
    const report = this.buildDiagnosisForClass(forcedClass, detail, station)
    this.handleFailureReport(station, report)
  }

  private evaluateCurrentFailure(
    errorKind: PlaybackErrorKind | null,
    errorMessage: string | null,
  ): DiagnosisReport {
    const station = this.controller.getState().station
    const snap = this.controller.getAudioSnapshot()
    const conn = this.connectionMonitor.getState()
    const audio = this.audioMonitor.getState()
    const app = this.applicationMonitor.getState()

    if (!snap.isOnline) {
      return this.buildDiagnosisForClass(
        'network_offline',
        'Device network connection is offline.',
        station,
      )
    }

    if (app.status === 'anomaly' || !this.controller.isAttached()) {
      return this.buildDiagnosisForClass(
        'app_lifecycle_bug',
        'Application audio lifecycle reset detected.',
        station,
      )
    }

    if (errorKind === 'autoplay') {
      return this.buildDiagnosisForClass(
        'autoplay_blocked',
        'Browser autoplay policy prevented playback until a user click.',
        station,
      )
    }
    if (errorKind === 'mixed-content') {
      return this.buildDiagnosisForClass(
        'mixed_content',
        'Browser blocked an insecure HTTP stream on an HTTPS origin.',
        station,
      )
    }
    if (errorKind === 'invalid-url') {
      return this.buildDiagnosisForClass(
        'invalid_url',
        errorMessage || 'Station stream URL is invalid.',
        station,
      )
    }
    if (errorKind === 'frozen' || audio.status === 'frozen') {
      return this.buildDiagnosisForClass(
        'playback_frozen',
        audio.summary || 'Audio playback clock stopped advancing.',
        station,
      )
    }
    if (errorKind === 'unexpected-pause' || audio.status === 'unexpected_pause') {
      return this.buildDiagnosisForClass(
        'unexpected_pause',
        'Audio element paused without listener input.',
        station,
      )
    }
    if (errorKind === 'codec') {
      return this.buildDiagnosisForClass(
        'codec_unsupported',
        errorMessage || 'Browser could not decode this stream format or server rejected request.',
        station,
      )
    }
    if (station?.isHls && (errorKind === 'network' || errorKind === 'offline')) {
      return this.buildDiagnosisForClass(
        'hls_failure',
        errorMessage || 'HLS manifest or segment stream failed.',
        station,
      )
    }
    if (errorKind === 'timeout') {
      this.connectionMonitor.markTimeout(
        errorMessage || 'Timed out waiting for stream response.',
      )
      return this.buildDiagnosisForClass(
        conn.status === 'established' ? 'server_disconnected' : 'server_timeout',
        errorMessage || 'Broadcaster server did not respond within timeout window.',
        station,
      )
    }
    if (errorKind === 'network' || errorKind === 'offline') {
      return this.buildDiagnosisForClass(
        conn.connectLatencyMs !== null ? 'server_disconnected' : 'server_unreachable',
        errorMessage || 'Broadcaster server disconnected or is unreachable.',
        station,
      )
    }
    if (audio.bufferingEventsInWindow >= 3) {
      return this.buildDiagnosisForClass(
        'repeated_buffering',
        'Frequent audio rebuffering detected.',
        station,
      )
    }
    return HEALTHY_DIAGNOSIS
  }

  private buildDiagnosisForClass(
    classification: FailureClassification,
    detail: string,
    station: RadioStation | null,
  ): DiagnosisReport {
    switch (classification) {
      case 'unexpected_pause':
        return {
          classification,
          confidence: 'high',
          likelyRootCause: detail,
          recommendedStrategy:
            this.recoveryAttempts === 0 ? 'retry_connection' : 'reinit_pipeline',
          shouldAutoRecover: true,
          penalizeStation: false,
        }
      case 'playback_frozen':
        return {
          classification,
          confidence: 'high',
          likelyRootCause:
            'Browser audio clock stopped advancing (Symptom A: decoder stall or silent server drop).',
          recommendedStrategy:
            this.recoveryAttempts === 0 ? 'reinit_pipeline' : 'retry_connection',
          shouldAutoRecover: true,
          penalizeStation: true,
        }
      case 'repeated_buffering':
        return {
          classification,
          confidence: 'medium',
          likelyRootCause: detail,
          recommendedStrategy:
            this.recoveryAttempts === 0 ? 'retry_connection' : 'reinit_pipeline',
          shouldAutoRecover: true,
          penalizeStation: false,
        }
      case 'hls_failure':
        return {
          classification,
          confidence: 'high',
          likelyRootCause: detail,
          recommendedStrategy:
            this.recoveryAttempts === 0
              ? 'recover_hls'
              : this.recoveryAttempts === 1
                ? 'reinit_pipeline'
                : 'switch_playback_method',
          shouldAutoRecover: true,
          penalizeStation: true,
        }
      case 'server_disconnected':
        return {
          classification,
          confidence: 'high',
          likelyRootCause: detail,
          recommendedStrategy:
            this.recoveryAttempts === 0 ? 'retry_connection' : 'reinit_pipeline',
          shouldAutoRecover: true,
          penalizeStation: true,
        }
      case 'server_timeout':
      case 'server_unreachable':
        return {
          classification,
          confidence: 'high',
          likelyRootCause: detail,
          recommendedStrategy:
            this.recoveryAttempts === 0
              ? 'recheck_url'
              : this.recoveryAttempts === 1
                ? 'reinit_pipeline'
                : 'suggest_same_city',
          shouldAutoRecover: this.recoveryAttempts < 2,
          penalizeStation: true,
        }
      case 'codec_unsupported':
        return {
          classification,
          confidence: 'high',
          likelyRootCause: detail,
          recommendedStrategy: station?.isHls
            ? 'switch_playback_method'
            : 'suggest_same_city',
          shouldAutoRecover: Boolean(station?.isHls && this.recoveryAttempts === 0),
          penalizeStation: true,
        }
      case 'mixed_content':
      case 'invalid_url':
        return {
          classification,
          confidence: 'high',
          likelyRootCause: detail,
          recommendedStrategy: 'suggest_same_city',
          shouldAutoRecover: false,
          penalizeStation: true,
        }
      case 'autoplay_blocked':
      case 'network_offline':
        return {
          classification,
          confidence: 'high',
          likelyRootCause: detail,
          recommendedStrategy: 'none',
          shouldAutoRecover: false,
          penalizeStation: false,
        }
      case 'app_lifecycle_bug':
        return {
          classification,
          confidence: 'high',
          likelyRootCause: detail,
          recommendedStrategy: 'reinit_pipeline',
          shouldAutoRecover: true,
          penalizeStation: false,
        }
      default:
        return HEALTHY_DIAGNOSIS
    }
  }

  private handleFailureReport(
    station: RadioStation,
    report: DiagnosisReport,
  ): void {
    this.diagnosis = report
    this.pushEngineEvent(
      'engine_diagnosis',
      `Classified [${report.classification}]: ${report.likelyRootCause}`,
    )

    if (report.shouldAutoRecover && this.recoveryAttempts < MAX_AUTO_RECOVERIES) {
      this.scheduleAutonomousRecovery(station, report)
      return
    }

    // Exhausted retries or non-recoverable issue -> record failure in DB & present user options
    this.cancelPendingRecovery()
    if (report.penalizeStation) {
      this.database.recordFailure(station, report.classification)
      this.onDatabaseUpdated?.()
    }
    this.lastRecoveryOutcome =
      this.recoveryAttempts >= MAX_AUTO_RECOVERIES
        ? `Stopped after ${this.recoveryAttempts} recovery attempts — listener action suggested.`
        : `Non-recoverable (${report.classification}) — alternative stations ready.`
    this.pushEngineEvent('engine_recovery', this.lastRecoveryOutcome)

    // Ensure controller surfaces clean error state if we hit this from frozen/buffering heartbeat
    if (this.controller.getState().status !== 'error') {
      this.controller.markUnrecoverableError(
        report.likelyRootCause,
        report.classification === 'playback_frozen' ? 'frozen' : 'offline',
      )
    }
    this.publish()
  }

  private scheduleAutonomousRecovery(
    station: RadioStation,
    report: DiagnosisReport,
  ): void {
    this.cancelPendingRecovery()
    const attemptIdx = this.recoveryAttempts
    const delayMs = BACKOFF_MS[Math.min(attemptIdx, BACKOFF_MS.length - 1)]

    this.recoveryAttempts += 1
    this.recoveryActive = true
    this.recoveryStrategy = report.recommendedStrategy
    this.nextRetryAt = Date.now() + delayMs

    this.database.recordRecoveryAttempt(station)
    this.onDatabaseUpdated?.()

    this.controller.setRecoveringStatus(
      `Recovering (${report.recommendedStrategy.replace(/_/g, ' ')}) — attempt ${this.recoveryAttempts}/${MAX_AUTO_RECOVERIES}…`,
    )
    this.pushEngineEvent(
      'engine_recovery',
      `Scheduled [${report.recommendedStrategy}] in ${delayMs}ms (attempt ${this.recoveryAttempts}/${MAX_AUTO_RECOVERIES})`,
    )

    this.recoveryTimerId = setTimeout(() => {
      this.recoveryTimerId = null
      this.nextRetryAt = null
      // Abort if listener paused or switched stations while backoff timer waited
      const current = this.controller.getState()
      if (
        !current.station ||
        current.station.id !== station.id ||
        current.status === 'paused' ||
        current.status === 'idle'
      ) {
        this.recoveryActive = false
        this.publish()
        return
      }
      void this.executeRecoveryStrategy(station, report.recommendedStrategy)
    }, delayMs)

    this.publish()
  }

  private async executeRecoveryStrategy(
    station: RadioStation,
    strategy: RecoveryStrategy,
  ): Promise<void> {
    this.inRecoveryAttempt = true
    switch (strategy) {
      case 'recover_hls': {
        const ok = this.controller.recoverHlsSession()
        if (ok) {
          this.recoveryActive = false
          this.publish()
          return
        }
        // Fallback to full reconnect if HLS instance is already gone
        await this.controller.tuneTo(station, {
          isRecovery: true,
          playOptions: { cacheBust: true },
        })
        break
      }

      case 'reinit_pipeline': {
        const gen = this.controller.reinitializeAudioPipeline()
        this.applicationMonitor.recordReinit(gen)
        await this.controller.tuneTo(station, {
          isRecovery: true,
          playOptions: { cacheBust: true },
        })
        break
      }

      case 'recheck_url': {
        await this.controller.tuneTo(station, {
          isRecovery: true,
          playOptions: { cacheBust: true },
        })
        break
      }

      case 'switch_playback_method': {
        const gen = this.controller.reinitializeAudioPipeline()
        this.applicationMonitor.recordReinit(gen)
        await this.controller.tuneTo(station, {
          isRecovery: true,
          playOptions: { cacheBust: true, preferNativeHls: true },
        })
        break
      }

      case 'retry_connection':
      default: {
        await this.controller.tuneTo(station, { isRecovery: true })
        break
      }
    }
  }

  private cancelPendingRecovery(): void {
    if (this.recoveryTimerId !== null) {
      clearTimeout(this.recoveryTimerId)
      this.recoveryTimerId = null
    }
    this.recoveryActive = false
    this.nextRetryAt = null
  }

  private pushEngineEvent(
    type: DiagnosticEvent['type'],
    detail: string,
  ): void {
    const snap = this.controller.getAudioSnapshot()
    const station = this.controller.getState().station ?? this.activeStation
    this.pushTimeline({
      id: this.nextEventId++,
      timestamp: Date.now(),
      elapsedMs: this.controller.getState().startedAt
        ? Math.max(0, Date.now() - (this.controller.getState().startedAt ?? Date.now()))
        : 0,
      type,
      source: 'intelligence',
      stationId: station?.id ?? null,
      stationName: station?.name ?? null,
      streamUrl: station?.streamUrl ?? null,
      codec: station?.codec ?? null,
      mimeType: null,
      currentTime: snap.currentTime,
      readyState: snap.readyState,
      networkState: snap.networkState,
      bufferedRanges: snap.bufferedRanges,
      paused: snap.paused,
      audioErrorCode: null,
      userInitiated: false,
      appInitiated: true,
      detail,
    })
  }

  private pushTimeline(event: DiagnosticEvent): void {
    this.timeline = [event, ...this.timeline].slice(0, MAX_TIMELINE_EVENTS)
  }

  private publish(): void {
    const snap = this.getSnapshot()
    for (const listener of this.listeners) {
      listener(snap)
    }
  }
}
