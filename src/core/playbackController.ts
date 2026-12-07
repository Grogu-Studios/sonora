// SPDX-License-Identifier: MIT OR Apache-2.0
// Copyright (c) 2026 GROGU STUDIOS

import type {
  AudioEngine,
  AudioPlayOptions,
  AudioRuntimeSnapshot,
  PlaybackErrorKind,
  PlaybackState,
  RadioStation,
} from './types'
import type { DiagnosticEvent } from './intelligence/types'

type StateListener = (state: PlaybackState) => void
type DiagListener = (event: Omit<DiagnosticEvent, 'id'>) => void

// Two-stage timeouts: detect unreachable servers cleanly while allowing real live buffers to start
const CONNECT_TIMEOUT_MS = 9500
const PLAYBACK_START_TIMEOUT_MS = 16_000

/**
 * Framework-independent Playback Controller.
 * StrictMode-safe: exposes attach()/detach() so React dev remounts NEVER wipe
 * audio adapter callbacks, while preserving full teardown via dispose().
 */
export class PlaybackController {
  private engine: AudioEngine
  private state: PlaybackState
  private listeners = new Set<StateListener>()
  private diagListeners = new Set<DiagListener>()
  private connectTimerId: ReturnType<typeof setTimeout> | null = null
  private startTimerId: ReturnType<typeof setTimeout> | null = null
  private attached = false
  private onStationPlayed?: (station: RadioStation) => void
  private onStationFailed?: (
    station: RadioStation,
    kind: PlaybackErrorKind,
    message: string,
  ) => void
  private onUnexpectedPause?: (station: RadioStation) => void

  constructor(
    engine: AudioEngine,
    options?: {
      initialVolume?: number
      initialMuted?: boolean
      onStationPlayed?: (station: RadioStation) => void
      onStationFailed?: (
        station: RadioStation,
        kind: PlaybackErrorKind,
        message: string,
      ) => void
      onUnexpectedPause?: (station: RadioStation) => void
    },
  ) {
    this.engine = engine
    this.onStationPlayed = options?.onStationPlayed
    this.onStationFailed = options?.onStationFailed
    this.onUnexpectedPause = options?.onUnexpectedPause
    this.state = {
      station: null,
      status: 'idle',
      stage: 'idle',
      volume: options?.initialVolume ?? 0.82,
      muted: options?.initialMuted ?? false,
      errorMessage: null,
      errorKind: null,
      attemptCount: 0,
      startedAt: null,
      playbackConfirmed: false,
    }

    this.engine.setVolume(this.state.volume)
    this.engine.setMuted(this.state.muted)
    this.attach()
  }

  /**
   * Binds audio engine callbacks cleanly. Safe to call repeatedly across React StrictMode remounts.
   */
  attach(): void {
    this.attached = true
    this.engine.setCallbacks({
      onConnected: () => {
        if (
          !this.state.station ||
          this.state.status === 'paused' ||
          this.state.status === 'idle'
        ) {
          return
        }
        this.clearConnectTimer()
        if (this.state.stage === 'initiating' || this.state.stage === 'recovering') {
          this.updateState({
            status: this.state.status === 'recovering' ? 'recovering' : 'connecting',
            stage: 'connected',
          })
        }
      },
      onMetadata: () => {
        if (
          !this.state.station ||
          this.state.status === 'paused' ||
          this.state.status === 'idle'
        ) {
          return
        }
        this.clearConnectTimer()
        if (this.state.stage !== 'playing') {
          this.updateState({
            status: this.state.status === 'recovering' ? 'recovering' : 'buffering',
            stage: 'metadata',
          })
        }
      },
      onPlaying: () => {
        this.clearAllTimers()
        const current = this.state.station
        const isFirstPlay = this.state.startedAt === null
        this.updateState({
          status: 'playing',
          stage: 'playing',
          errorMessage: null,
          errorKind: null,
          startedAt: this.state.startedAt ?? Date.now(),
        })
        if (current && isFirstPlay) {
          this.onStationPlayed?.(current)
        }
      },
      onPlaybackConfirmed: () => {
        if (this.state.station && !this.state.playbackConfirmed) {
          this.updateState({
            status: 'playing',
            stage: 'playing',
            playbackConfirmed: true,
            errorMessage: null,
            errorKind: null,
          })
        }
      },
      onBuffering: () => {
        if (
          this.state.station &&
          (this.state.status === 'playing' || this.state.status === 'connecting')
        ) {
          this.updateState({
            status: 'buffering',
            stage: this.state.startedAt ? 'interrupted' : this.state.stage,
          })
        }
      },
      onInterrupted: (message: string) => {
        if (this.state.station && this.state.startedAt !== null) {
          this.updateState({
            status: 'interrupted',
            stage: 'interrupted',
            errorMessage: message,
            errorKind: 'network',
          })
        }
      },
      onPaused: (userInitiated: boolean) => {
        this.clearAllTimers()
        const current = this.state.station
        if (
          !current ||
          this.state.status === 'error' ||
          this.state.status === 'idle'
        ) {
          return
        }
        if (userInitiated) {
          this.updateState({
            status: 'paused',
            errorMessage: null,
            errorKind: null,
          })
        } else {
          // Symptom B: Unexpected pause — DO NOT silently mark as user-paused!
          this.updateState({
            status: 'interrupted',
            stage: 'interrupted',
            errorMessage: 'Stream paused unexpectedly without listener input.',
            errorKind: 'unexpected-pause',
          })
          this.onUnexpectedPause?.(current)
        }
      },
      onError: (message: string, kind: PlaybackErrorKind) => {
        this.clearAllTimers()
        const failed = this.state.station
        this.updateState({
          status: 'error',
          stage: 'unavailable',
          errorMessage: message,
          errorKind: kind,
        })
        if (failed) {
          this.onStationFailed?.(failed, kind, message)
        }
      },
      onDiagnosticEvent: (event) => {
        for (const listener of this.diagListeners) {
          listener(event)
        }
      },
    })
  }

  isAttached(): boolean {
    return this.attached
  }

  getState(): PlaybackState {
    return this.state
  }

  getAudioSnapshot(): AudioRuntimeSnapshot {
    return this.engine.getSnapshot()
  }

  subscribe(listener: StateListener): () => void {
    this.listeners.add(listener)
    listener(this.state)
    return () => {
      this.listeners.delete(listener)
    }
  }

  subscribeDiagnostics(listener: DiagListener): () => void {
    this.diagListeners.add(listener)
    return () => {
      this.diagListeners.delete(listener)
    }
  }

  setRecoveringStatus(detail?: string): void {
    if (!this.state.station) return
    this.updateState({
      status: 'recovering',
      stage: 'recovering',
      errorMessage: detail ?? null,
    })
  }

  markFrozen(detail: string): void {
    if (!this.state.station) return
    this.updateState({
      status: 'interrupted',
      stage: 'interrupted',
      errorMessage: detail,
      errorKind: 'frozen',
    })
  }

  markUnrecoverableError(message: string, kind: PlaybackErrorKind): void {
    this.clearAllTimers()
    this.engine.stop()
    this.updateState({
      status: 'error',
      stage: 'unavailable',
      errorMessage: message,
      errorKind: kind,
    })
  }

  reinitializeAudioPipeline(): number {
    return this.engine.reinitialize()
  }

  recoverHlsSession(): boolean {
    return this.engine.recoverHls()
  }

  async tuneTo(
    station: RadioStation,
    options?: {
      isRetry?: boolean
      isRecovery?: boolean
      playOptions?: AudioPlayOptions
    },
  ): Promise<void> {
    if (!this.attached) {
      this.attach()
    }
    this.clearAllTimers()

    const sameStation = this.state.station?.id === station.id
    const attemptCount =
      (options?.isRetry || options?.isRecovery) && sameStation
        ? this.state.attemptCount + 1
        : 1

    this.emitAppEvent(
      'app_tune',
      station,
      options?.isRecovery
        ? `Autonomous recovery attempt #${attemptCount}`
        : options?.isRetry
          ? `Manual retry attempt #${attemptCount}`
          : `Tuning to ${station.name}`,
      { userInitiated: !options?.isRecovery, appInitiated: Boolean(options?.isRecovery) },
    )

    this.updateState({
      station,
      status: options?.isRecovery ? 'recovering' : 'connecting',
      stage: options?.isRecovery ? 'recovering' : 'initiating',
      errorMessage: null,
      errorKind: null,
      attemptCount,
      startedAt: null,
      playbackConfirmed: false,
    })

    // Stage 1: Detect dead/unresponsive broadcaster cleanly
    this.connectTimerId = setTimeout(() => {
      if (
        this.state.station?.id === station.id &&
        (this.state.stage === 'initiating' || this.state.stage === 'recovering')
      ) {
        this.engine.stop()
        const msg =
          'Broadcaster did not respond in time. The stream server may be offline or geo-restricted.'
        this.updateState({
          status: 'error',
          stage: 'unavailable',
          errorMessage: msg,
          errorKind: 'timeout',
        })
        this.onStationFailed?.(station, 'timeout', msg)
      }
    }, CONNECT_TIMEOUT_MS)

    // Stage 2: Ensure actual audio playback begins after connection/metadata
    this.startTimerId = setTimeout(() => {
      if (
        this.state.station?.id === station.id &&
        this.state.status !== 'playing' &&
        this.state.status !== 'paused' &&
        this.state.status !== 'idle' &&
        this.state.status !== 'error'
      ) {
        this.engine.stop()
        const msg =
          this.state.stage === 'metadata'
            ? 'Connected to stream metadata, but live audio failed to start.'
            : 'Stream timed out before audio playback began.'
        this.updateState({
          status: 'error',
          stage: 'unavailable',
          errorMessage: msg,
          errorKind: 'timeout',
        })
        this.onStationFailed?.(station, 'timeout', msg)
      }
    }, PLAYBACK_START_TIMEOUT_MS)

    try {
      await this.engine.play(station, options?.playOptions)
    } catch (err) {
      if (this.state.station?.id !== station.id) return
      this.clearAllTimers()
      const typedErr = err as Error & { kind?: PlaybackErrorKind }
      const kind: PlaybackErrorKind = typedErr.kind ?? 'unknown'
      const message =
        typedErr.message || 'Unable to start this live radio broadcast.'
      this.updateState({
        status: 'error',
        stage: 'unavailable',
        errorMessage: message,
        errorKind: kind,
      })
      this.onStationFailed?.(station, kind, message)
    }
  }

  async retry(playOptions?: AudioPlayOptions): Promise<void> {
    if (!this.state.station) return
    await this.tuneTo(this.state.station, { isRetry: true, playOptions })
  }

  async togglePlayPause(): Promise<void> {
    const current = this.state.station
    if (!current) return

    if (
      this.state.status === 'playing' ||
      this.state.status === 'connecting' ||
      this.state.status === 'buffering' ||
      this.state.status === 'recovering'
    ) {
      this.pause(true)
    } else {
      await this.tuneTo(current, {
        isRetry: this.state.status === 'error' || this.state.status === 'interrupted',
      })
    }
  }

  pause(userInitiated = true): void {
    this.clearAllTimers()
    this.emitAppEvent(
      'app_pause',
      this.state.station,
      userInitiated ? 'Listener paused playback' : 'Application paused playback',
      { userInitiated, appInitiated: !userInitiated },
    )
    this.engine.pause(userInitiated)
    if (this.state.station) {
      this.updateState({
        status: 'paused',
        errorMessage: null,
        errorKind: null,
      })
    }
  }

  stop(): void {
    this.clearAllTimers()
    this.emitAppEvent('app_stop', this.state.station, 'Playback stopped', {
      appInitiated: true,
    })
    this.engine.stop()
    this.updateState({
      status: 'idle',
      stage: 'idle',
      errorMessage: null,
      errorKind: null,
      startedAt: null,
      playbackConfirmed: false,
    })
  }

  setVolume(volume: number): void {
    const clamped = Math.max(0, Math.min(1, volume))
    const muted = clamped === 0
    this.engine.setVolume(clamped)
    this.engine.setMuted(muted)
    this.updateState({ volume: clamped, muted })
  }

  toggleMute(): void {
    const nextMuted = !this.state.muted
    this.engine.setMuted(nextMuted)
    this.updateState({ muted: nextMuted })
  }

  /**
   * Stops playback and cleans up timers/engine only when genuinely shutting down.
   */
  dispose(): void {
    this.clearAllTimers()
    this.attached = false
    this.engine.dispose()
    this.listeners.clear()
    this.diagListeners.clear()
  }

  private emitAppEvent(
    type: DiagnosticEvent['type'],
    station: RadioStation | null,
    detail: string,
    flags: { userInitiated?: boolean; appInitiated?: boolean },
  ): void {
    const snap = this.engine.getSnapshot()
    const payload: Omit<DiagnosticEvent, 'id'> = {
      timestamp: Date.now(),
      elapsedMs: this.state.startedAt
        ? Math.max(0, Date.now() - this.state.startedAt)
        : 0,
      type,
      source: 'application',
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
      userInitiated: flags.userInitiated ?? false,
      appInitiated: flags.appInitiated ?? false,
      detail,
    }
    for (const listener of this.diagListeners) {
      listener(payload)
    }
  }

  private clearConnectTimer(): void {
    if (this.connectTimerId !== null) {
      clearTimeout(this.connectTimerId)
      this.connectTimerId = null
    }
  }

  private clearAllTimers(): void {
    this.clearConnectTimer()
    if (this.startTimerId !== null) {
      clearTimeout(this.startTimerId)
      this.startTimerId = null
    }
  }

  private updateState(partial: Partial<PlaybackState>): void {
    this.state = { ...this.state, ...partial }
    for (const listener of this.listeners) {
      listener(this.state)
    }
  }
}
