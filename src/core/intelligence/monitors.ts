import type {
  ApplicationMonitorState,
  AudioMonitorState,
  ConnectionMonitorState,
  DiagnosticEvent,
} from './types'

const BUFFERING_WINDOW_MS = 20_000
const FROZEN_THRESHOLD_MS = 4500

/**
 * Monitor 1: Connection Monitor
 * Tracks stream connection establishment, network data flow, buffer health,
 * disconnections, and connection timeouts without claiming server internals
 * that browser security restricts.
 */
export class ConnectionMonitor {
  private state: ConnectionMonitorState = this.createInitialState()
  private attemptStartedAt: number | null = null
  private lastBufferedEnd = 0

  private createInitialState(): ConnectionMonitorState {
    return {
      status: 'idle',
      connectLatencyMs: null,
      lastDataAt: null,
      lastNetworkState: 0,
      bufferedAheadSec: 0,
      disconnectCount: 0,
      summary: 'Idle — no active stream connection.',
    }
  }

  resetForAttempt(now = Date.now()): void {
    this.attemptStartedAt = now
    this.lastBufferedEnd = 0
    this.state = {
      status: 'connecting',
      connectLatencyMs: null,
      lastDataAt: null,
      lastNetworkState: 2,
      bufferedAheadSec: 0,
      disconnectCount: 0,
      summary: 'Initiating stream connection…',
    }
  }

  resetIdle(): void {
    this.attemptStartedAt = null
    this.lastBufferedEnd = 0
    this.state = this.createInitialState()
  }

  getState(): ConnectionMonitorState {
    return this.state
  }

  ingest(event: DiagnosticEvent, isOnline = true): void {
    const now = event.timestamp
    const bufEnd =
      event.bufferedRanges.length > 0
        ? event.bufferedRanges[event.bufferedRanges.length - 1][1]
        : 0
    const bufferedAhead = Math.max(0, Number((bufEnd - event.currentTime).toFixed(2)))

    if (!isOnline) {
      this.state = {
        ...this.state,
        status: 'offline',
        lastNetworkState: event.networkState,
        summary: 'Browser reports network is offline.',
      }
      return
    }

    if (bufEnd > this.lastBufferedEnd + 0.05) {
      this.lastBufferedEnd = bufEnd
      this.state = {
        ...this.state,
        lastDataAt: now,
        bufferedAheadSec: bufferedAhead,
      }
    } else {
      this.state = {
        ...this.state,
        bufferedAheadSec: bufferedAhead,
        lastNetworkState: event.networkState,
      }
    }

    switch (event.type) {
      case 'loadstart':
      case 'hls_manifest_loading':
        this.state = {
          ...this.state,
          status: 'connecting',
          lastNetworkState: event.networkState,
          summary: 'HTTP/HLS request initiated.',
        }
        break

      case 'loadedmetadata':
      case 'loadeddata':
      case 'canplay':
      case 'hls_manifest_parsed': {
        const latency =
          this.state.connectLatencyMs ??
          (this.attemptStartedAt ? Math.max(1, now - this.attemptStartedAt) : null)
        this.state = {
          ...this.state,
          status: 'established',
          connectLatencyMs: latency,
          lastDataAt: now,
          summary:
            latency !== null
              ? `Stream connection established (${latency} ms).`
              : 'Stream metadata received.',
        }
        break
      }

      case 'playing':
      case 'hls_frag_loaded':
        this.state = {
          ...this.state,
          status: 'receiving',
          connectLatencyMs:
            this.state.connectLatencyMs ??
            (this.attemptStartedAt ? Math.max(1, now - this.attemptStartedAt) : null),
          lastDataAt: now,
          summary: `Receiving live stream data (${bufferedAhead.toFixed(1)}s buffered).`,
        }
        break

      case 'timeupdate':
        if (event.networkState === 2 || bufferedAhead > 0.1) {
          this.state = {
            ...this.state,
            status: 'receiving',
            lastDataAt: now,
            summary: `Stream connected (${bufferedAhead.toFixed(1)}s buffered).`,
          }
        }
        break

      case 'stalled':
      case 'waiting':
        if (this.state.status === 'receiving' || this.state.status === 'established') {
          this.state = {
            ...this.state,
            status: 'stalled',
            summary: 'Stream data delivery paused or buffering.',
          }
        }
        break

      case 'ended':
        this.state = {
          ...this.state,
          status: 'disconnected',
          disconnectCount: this.state.disconnectCount + 1,
          summary: 'Live stream ended unexpectedly (server closed connection).',
        }
        break

      case 'error':
      case 'hls_error':
        this.state = {
          ...this.state,
          status: 'disconnected',
          disconnectCount: this.state.disconnectCount + 1,
          summary: event.detail || 'Stream connection error.',
        }
        break

      default:
        break
    }
  }

  markTimeout(detail: string): void {
    this.state = {
      ...this.state,
      status: 'timeout',
      summary: detail,
    }
  }
}

/**
 * Monitor 2: Audio Monitor
 * Verifies real audio progression via advancing playback clock (not just play() promise),
 * detects frozen playback (Symptom A), repeated buffering, and unexpected pauses (Symptom B).
 * Explicitly distinguishes a silent radio broadcast (advancing currentTime) from broken audio.
 */
export class AudioMonitor {
  private state: AudioMonitorState = this.createInitialState()
  private bufferingTimestamps: number[] = []
  private playbackConfirmedAt: number | null = null
  private lastObservedTime = 0
  private lastProgressTimestamp: number | null = null

  private createInitialState(): AudioMonitorState {
    return {
      status: 'idle',
      playbackConfirmed: false,
      currentTimeSec: 0,
      continuousPlaybackSec: 0,
      bufferingEventsInWindow: 0,
      frozenForSec: 0,
      lastProgressAt: null,
      summary: 'Audio pipeline idle.',
    }
  }

  resetForAttempt(): void {
    this.bufferingTimestamps = []
    this.playbackConfirmedAt = null
    this.lastObservedTime = 0
    this.lastProgressTimestamp = null
    this.state = {
      status: 'starting',
      playbackConfirmed: false,
      currentTimeSec: 0,
      continuousPlaybackSec: 0,
      bufferingEventsInWindow: 0,
      frozenForSec: 0,
      lastProgressAt: null,
      summary: 'Waiting for audio frames to advance…',
    }
  }

  resetIdle(): void {
    this.bufferingTimestamps = []
    this.playbackConfirmedAt = null
    this.lastObservedTime = 0
    this.lastProgressTimestamp = null
    this.state = this.createInitialState()
  }

  getState(): AudioMonitorState {
    return this.state
  }

  ingest(event: DiagnosticEvent): void {
    const now = event.timestamp
    this.pruneBufferingWindow(now)

    switch (event.type) {
      case 'playing':
        this.lastObservedTime = event.currentTime
        if (this.lastProgressTimestamp === null) {
          this.lastProgressTimestamp = now
        }
        this.state = {
          ...this.state,
          status: this.state.playbackConfirmed ? 'progressing' : 'starting',
          currentTimeSec: event.currentTime,
          frozenForSec: 0,
          summary: this.state.playbackConfirmed
            ? 'Live audio clock advancing.'
            : 'Playback signal received — verifying frame progression…',
        }
        break

      case 'timeupdate': {
        if (event.paused) return
        const advanced = event.currentTime > this.lastObservedTime + 0.04
        if (advanced) {
          this.lastObservedTime = event.currentTime
          this.lastProgressTimestamp = now
          if (!this.state.playbackConfirmed && event.currentTime >= 0.2) {
            this.playbackConfirmedAt = now
          }
          const continuousSec = this.playbackConfirmedAt
            ? Math.max(0, Math.floor((now - this.playbackConfirmedAt) / 1000))
            : Math.floor(event.currentTime)
          this.state = {
            ...this.state,
            status: 'progressing',
            playbackConfirmed: this.state.playbackConfirmed || event.currentTime >= 0.2,
            currentTimeSec: Number(event.currentTime.toFixed(2)),
            continuousPlaybackSec: continuousSec,
            frozenForSec: 0,
            lastProgressAt: now,
            bufferingEventsInWindow: this.bufferingTimestamps.length,
            summary: `Verified audio playback (${continuousSec}s continuous).`,
          }
        }
        break
      }

      case 'waiting':
      case 'stalled':
        if (this.state.playbackConfirmed) {
          this.bufferingTimestamps.push(now)
          this.pruneBufferingWindow(now)
          this.state = {
            ...this.state,
            status: 'buffering',
            bufferingEventsInWindow: this.bufferingTimestamps.length,
            summary: `Buffering (${this.bufferingTimestamps.length} events in last 20s).`,
          }
        }
        break

      case 'pause':
        if (event.userInitiated) {
          this.state = {
            ...this.state,
            status: 'paused_by_user',
            frozenForSec: 0,
            summary: 'Paused by listener.',
          }
        } else if (!event.appInitiated) {
          // Symptom B: browser/stream unexpectedly paused without user or app request!
          this.state = {
            ...this.state,
            status: 'unexpected_pause',
            summary: 'Audio paused unexpectedly without listener action.',
          }
        }
        break

      case 'ended':
      case 'error':
        this.state = {
          ...this.state,
          status: 'idle',
          summary: event.detail || 'Audio stream stopped.',
        }
        break

      default:
        break
    }
  }

  /**
   * 1-second heartbeat check to catch Symptom A:
   * Player believes it is playing (paused === false), but currentTime stopped advancing!
   */
  evaluateHeartbeat(
    now: number,
    isExpectedPlaying: boolean,
    audioPaused: boolean,
    currentTime: number,
    readyState: number,
  ): void {
    this.pruneBufferingWindow(now)
    if (!isExpectedPlaying) return

    if (audioPaused) {
      if (this.state.status !== 'paused_by_user') {
        this.state = {
          ...this.state,
          status: 'unexpected_pause',
          summary: 'Audio element entered paused state unexpectedly.',
        }
      }
      return
    }

    if (currentTime > this.lastObservedTime + 0.04) {
      this.lastObservedTime = currentTime
      this.lastProgressTimestamp = now
      if (!this.state.playbackConfirmed && currentTime >= 0.2) {
        this.playbackConfirmedAt = now
      }
      const continuousSec = this.playbackConfirmedAt
        ? Math.max(0, Math.floor((now - this.playbackConfirmedAt) / 1000))
        : Math.floor(currentTime)
      this.state = {
        ...this.state,
        status: 'progressing',
        playbackConfirmed: this.state.playbackConfirmed || currentTime >= 0.2,
        currentTimeSec: Number(currentTime.toFixed(2)),
        continuousPlaybackSec: continuousSec,
        frozenForSec: 0,
        lastProgressAt: now,
        bufferingEventsInWindow: this.bufferingTimestamps.length,
        summary: `Verified audio playback (${continuousSec}s continuous).`,
      }
      return
    }

    // Clock did NOT advance since last heartbeat!
    if (this.lastProgressTimestamp !== null) {
      const stuckMs = now - this.lastProgressTimestamp
      if (stuckMs >= FROZEN_THRESHOLD_MS) {
        const frozenSec = Number((stuckMs / 1000).toFixed(1))
        this.state = {
          ...this.state,
          status: 'frozen',
          frozenForSec: frozenSec,
          bufferingEventsInWindow: this.bufferingTimestamps.length,
          summary:
            readyState >= 3
              ? `Audio decoder clock frozen for ${frozenSec}s despite buffered data.`
              : `No audio progression for ${frozenSec}s (buffer starved).`,
        }
      }
    }
  }

  private pruneBufferingWindow(now: number): void {
    while (
      this.bufferingTimestamps.length > 0 &&
      now - this.bufferingTimestamps[0] > BUFFERING_WINDOW_MS
    ) {
      this.bufferingTimestamps.shift()
    }
  }
}

/**
 * Monitor 3: Application Monitor
 * Independently watches SONORA's own lifecycle: React mount/StrictMode detach,
 * audio element generation resets, competing tune requests, and app-vs-user pauses.
 */
export class ApplicationMonitor {
  private state: ApplicationMonitorState = {
    status: 'healthy',
    engineAttached: true,
    audioElementGeneration: 1,
    competingRequestCount: 0,
    unexpectedResetCount: 0,
    appInitiatedPauses: 0,
    userInitiatedPauses: 0,
    lastTransition: 'initialized',
    summary: 'Application audio lifecycle healthy.',
  }

  private lastTuneAt = 0

  getState(): ApplicationMonitorState {
    return this.state
  }

  recordAttach(): void {
    this.state = {
      ...this.state,
      status: 'healthy',
      engineAttached: true,
      lastTransition: 'engine_attached',
      summary: 'Audio adapter callbacks attached cleanly.',
    }
  }

  recordDetach(whileActive: boolean): void {
    this.state = {
      ...this.state,
      engineAttached: false,
      status: whileActive ? 'anomaly' : this.state.status,
      unexpectedResetCount: whileActive
        ? this.state.unexpectedResetCount + 1
        : this.state.unexpectedResetCount,
      lastTransition: 'engine_detached',
      summary: whileActive
        ? 'Detected engine detach while playback was active (lifecycle bug).'
        : 'Engine detached cleanly.',
    }
  }

  recordReinit(generation: number): void {
    this.state = {
      ...this.state,
      audioElementGeneration: generation,
      lastTransition: `pipeline_reinit_gen_${generation}`,
      summary: `Audio pipeline reinitialised (gen ${generation}).`,
    }
  }

  ingest(event: DiagnosticEvent): void {
    switch (event.type) {
      case 'app_tune': {
        const delta = event.timestamp - this.lastTuneAt
        const competing = this.lastTuneAt > 0 && delta < 350
        this.lastTuneAt = event.timestamp
        this.state = {
          ...this.state,
          status: competing ? 'warning' : 'healthy',
          competingRequestCount: competing
            ? this.state.competingRequestCount + 1
            : this.state.competingRequestCount,
          lastTransition: `tune:${event.stationName ?? 'unknown'}`,
          summary: competing
            ? 'Rapid overlapping station switch detected; previous request superseded.'
            : 'Single active playback pipeline.',
        }
        break
      }

      case 'app_pause':
        this.state = {
          ...this.state,
          userInitiatedPauses: event.userInitiated
            ? this.state.userInitiatedPauses + 1
            : this.state.userInitiatedPauses,
          appInitiatedPauses: event.appInitiated
            ? this.state.appInitiatedPauses + 1
            : this.state.appInitiatedPauses,
          lastTransition: event.userInitiated ? 'user_pause' : 'app_pause',
          summary: event.userInitiated
            ? 'Listener-requested pause.'
            : 'Application-managed pause.',
        }
        break

      case 'app_lifecycle_anomaly':
        this.state = {
          ...this.state,
          status: 'anomaly',
          unexpectedResetCount: this.state.unexpectedResetCount + 1,
          lastTransition: 'lifecycle_anomaly',
          summary: event.detail,
        }
        break

      case 'app_competing_request':
        this.state = {
          ...this.state,
          status: 'warning',
          competingRequestCount: this.state.competingRequestCount + 1,
          lastTransition: 'competing_request_cancelled',
          summary: event.detail,
        }
        break

      default:
        break
    }
  }
}
