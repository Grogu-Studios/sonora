import type {
  AudioEngine,
  AudioEngineCallbacks,
  AudioPlayOptions,
  AudioRuntimeSnapshot,
  PlaybackErrorKind,
  RadioStation,
} from '../core/types'
import type { DiagnosticEvent, DiagnosticEventType } from '../core/intelligence/types'
import { validateExternalUrl } from '../core/guardian/security'

type HlsInstance = {
  loadSource(url: string): void
  attachMedia(media: HTMLMediaElement): void
  on(event: string, listener: (...args: unknown[]) => void): void
  startLoad(startPosition?: number): void
  recoverMediaError(): void
  destroy(): void
}

function makeTypedError(
  message: string,
  kind: PlaybackErrorKind,
): Error & { kind: PlaybackErrorKind } {
  const err = new Error(message) as Error & { kind: PlaybackErrorKind }
  err.kind = kind
  return err
}

function appendCacheBuster(url: string): string {
  try {
    const parsed = new URL(url)
    parsed.searchParams.set('_sonora_t', String(Date.now()))
    return parsed.toString()
  } catch {
    return url
  }
}

/**
 * Browser HTML5 <audio> + HLS.js playback adapter with full diagnostic event capture,
 * clean pipeline teardown (no dangling Icecast sockets or spurious error events),
 * explicit user-vs-unexpected pause differentiation, and StrictMode-safe callback binding.
 */
export class BrowserAudioAdapter implements AudioEngine {
  private audio: HTMLAudioElement
  private hls: HlsInstance | null = null
  private callbacks: AudioEngineCallbacks | null = null
  private playToken = 0
  private activeStation: RadioStation | null = null
  private activeUrl: string | null = null
  private attemptStartedAt = 0
  private audioGeneration = 1
  private hasStartedPlayback = false
  private hasConfirmedProgress = false
  private lastLoggedTimeupdateAt = 0
  private userPausePending = false
  private isAppTearingDown = false
  private volume = 0.82
  private muted = false
  private hlsRecoveryCount = 0
  private detachAudioListeners: (() => void) | null = null

  constructor() {
    this.audio = this.createAudioElement()
  }

  setCallbacks(callbacks: AudioEngineCallbacks | null): void {
    this.callbacks = callbacks
  }

  /**
   * Creates a fresh HTMLAudioElement (used during recovery from frozen decoders).
   * Preserves volume, mute, and registered callbacks cleanly.
   */
  reinitialize(): number {
    this.teardownCurrentStream()
    this.detachAudioListeners?.()
    this.audioGeneration += 1
    this.audio = this.createAudioElement()
    this.emitDiag('app_reinit', 'application', `Reinitialised HTMLAudioElement (gen ${this.audioGeneration})`, {
      appInitiated: true,
    })
    return this.audioGeneration
  }

  recoverHls(): boolean {
    if (!this.hls) return false
    try {
      this.hls.startLoad()
      this.emitDiag('hls_recovered', 'hls', 'Triggered HLS startLoad() recovery', {
        appInitiated: true,
      })
      return true
    } catch {
      return false
    }
  }

  getSnapshot(): AudioRuntimeSnapshot {
    return {
      currentTime: Number.isFinite(this.audio.currentTime)
        ? Number(this.audio.currentTime.toFixed(2))
        : 0,
      paused: this.audio.paused,
      readyState: this.audio.readyState,
      networkState: this.audio.networkState,
      bufferedRanges: this.readBufferedRanges(),
      audioGeneration: this.audioGeneration,
      activeUrl: this.activeUrl,
      isOnline: typeof navigator === 'undefined' ? true : navigator.onLine,
    }
  }

  async play(station: RadioStation, options?: AudioPlayOptions): Promise<void> {
    const token = ++this.playToken
    this.teardownCurrentStream()

    // Guardian Protocol: strictly validate stream URL scheme & host before touching media element
    const urlCheck = validateExternalUrl(station.streamUrl, { allowHttp: true })
    if (!urlCheck.valid || !urlCheck.sanitizedUrl) {
      throw makeTypedError(
        'Blocked an invalid or unsupported stream URL for safety.',
        'invalid-url',
      )
    }

    if (
      typeof window !== 'undefined' &&
      window.location.protocol === 'https:' &&
      !station.isHttps
    ) {
      throw makeTypedError(
        'Blocked insecure HTTP stream on an HTTPS page. Choose an HTTPS station.',
        'mixed-content',
      )
    }

    const rawUrl = options?.cacheBust
      ? appendCacheBuster(station.streamUrl)
      : station.streamUrl

    this.activeStation = station
    this.activeUrl = rawUrl
    this.attemptStartedAt = Date.now()
    this.hasStartedPlayback = false
    this.hasConfirmedProgress = false
    this.lastLoggedTimeupdateAt = 0
    this.hlsRecoveryCount = 0
    this.userPausePending = false

    const useNativeHls =
      station.isHls &&
      (options?.preferNativeHls ||
        this.audio.canPlayType('application/vnd.apple.mpegurl') !== '')

    if (station.isHls && !useNativeHls) {
      const hlsModule = await import('hls.js')
      if (token !== this.playToken) return

      const Hls = hlsModule.default
      if (!Hls.isSupported()) {
        throw makeTypedError(
          'HLS live streams are not supported in this browser.',
          'codec',
        )
      }

      const hls = new Hls({
        enableWorker: true,
        lowLatencyMode: false,
        backBufferLength: 20,
        manifestLoadingTimeOut: 9000,
        manifestLoadingMaxRetry: 2,
        levelLoadingTimeOut: 9000,
        levelLoadingMaxRetry: 2,
        fragLoadingTimeOut: 12000,
        fragLoadingMaxRetry: 3,
      })
      this.hls = hls

      await new Promise<void>((resolve, reject) => {
        let settled = false

        hls.on(Hls.Events.MANIFEST_LOADING, () => {
          if (token !== this.playToken) return
          this.emitDiag('hls_manifest_loading', 'hls', 'Loading HLS manifest')
          this.callbacks?.onConnected()
        })

        hls.on(Hls.Events.MANIFEST_PARSED, () => {
          if (settled || token !== this.playToken) return
          settled = true
          this.emitDiag('hls_manifest_parsed', 'hls', 'HLS manifest parsed')
          this.callbacks?.onMetadata()
          this.safePlay(token).then(resolve).catch(reject)
        })

        hls.on(Hls.Events.FRAG_LOADED, () => {
          if (token !== this.playToken) return
          this.emitDiag('hls_frag_loaded', 'hls', 'HLS audio segment received')
        })

        hls.on(Hls.Events.ERROR, (_evt: unknown, data: unknown) => {
          if (token !== this.playToken) return
          const info = data as {
            fatal?: boolean
            type?: string
            details?: string
          }
          this.emitDiag(
            'hls_error',
            'hls',
            `HLS ${info?.fatal ? 'fatal' : 'non-fatal'} ${info?.type ?? 'error'}: ${info?.details ?? 'unknown'}`,
          )

          if (!info?.fatal) return

          // Attempt in-place HLS recovery before escalating to fatal error
          if (this.hlsRecoveryCount < 2) {
            this.hlsRecoveryCount += 1
            if (info.type === Hls.ErrorTypes.NETWORK_ERROR) {
              this.emitDiag('hls_recovered', 'hls', `Auto-recovering HLS network error (#${this.hlsRecoveryCount})`, {
                appInitiated: true,
              })
              hls.startLoad()
              return
            }
            if (info.type === Hls.ErrorTypes.MEDIA_ERROR) {
              this.emitDiag('hls_recovered', 'hls', `Auto-recovering HLS media error (#${this.hlsRecoveryCount})`, {
                appInitiated: true,
              })
              hls.recoverMediaError()
              return
            }
          }

          const kind: PlaybackErrorKind =
            info.type === Hls.ErrorTypes.NETWORK_ERROR
              ? 'network'
              : info.type === Hls.ErrorTypes.MEDIA_ERROR
                ? 'codec'
                : 'offline'
          const msg =
            kind === 'network'
              ? 'Could not reach the HLS live radio server.'
              : 'Live HLS radio stream could not be decoded.'

          if (!settled) {
            settled = true
            reject(makeTypedError(msg, kind))
          } else {
            this.callbacks?.onError(msg, kind)
          }
        })

        hls.attachMedia(this.audio)
        hls.loadSource(rawUrl)
      })
      return
    }

    // Direct Icecast/Shoutcast/HTTP or native Safari HLS stream
    this.audio.src = rawUrl
    await this.safePlay(token)
  }

  pause(userInitiated = true): void {
    this.playToken++
    this.userPausePending = userInitiated
    this.audio.pause()
  }

  stop(): void {
    this.playToken++
    this.teardownCurrentStream()
  }

  setVolume(volume: number): void {
    this.volume = Math.max(0, Math.min(1, volume))
    this.audio.volume = this.volume
  }

  setMuted(muted: boolean): void {
    this.muted = muted
    this.audio.muted = muted
  }

  dispose(): void {
    this.stop()
    this.detachAudioListeners?.()
    this.callbacks = null
  }

  private createAudioElement(): HTMLAudioElement {
    const audio = new Audio()
    audio.preload = 'none'
    audio.volume = this.volume
    audio.muted = this.muted
    audio.setAttribute('playsinline', 'true')

    const onLoadStart = () => {
      if (this.isAppTearingDown || !this.activeUrl) return
      this.emitDiag('loadstart', 'audio', 'Media element started loading stream')
      this.callbacks?.onConnected()
    }

    const onLoadedMetadata = () => {
      if (this.isAppTearingDown || !this.activeUrl) return
      this.emitDiag('loadedmetadata', 'audio', 'Stream audio metadata received')
      this.callbacks?.onMetadata()
    }

    const onLoadedData = () => {
      if (this.isAppTearingDown || !this.activeUrl) return
      this.emitDiag('loadeddata', 'audio', 'First audio frame decoded')
    }

    const onCanPlay = () => {
      if (this.isAppTearingDown || !this.activeUrl) return
      this.emitDiag('canplay', 'audio', 'Audio buffer ready for playback')
      this.callbacks?.onMetadata()
    }

    const onPlaying = () => {
      if (this.isAppTearingDown || !this.activeUrl) return
      this.hasStartedPlayback = true
      this.emitDiag('playing', 'audio', 'Playback started')
      this.callbacks?.onPlaying()
    }

    const onTimeUpdate = () => {
      if (this.isAppTearingDown || !this.activeUrl || audio.paused) return
      const now = Date.now()
      if (!this.hasConfirmedProgress && audio.currentTime >= 0.2) {
        this.hasConfirmedProgress = true
        this.emitDiag(
          'timeupdate',
          'audio',
          `Confirmed real audio progression (${audio.currentTime.toFixed(2)}s)`,
        )
        this.callbacks?.onPlaybackConfirmed?.()
        this.lastLoggedTimeupdateAt = now
        return
      }
      // Throttle routine timeupdate telemetry to ~1.5s to keep CPU/memory ultra-light
      if (now - this.lastLoggedTimeupdateAt >= 1500) {
        this.lastLoggedTimeupdateAt = now
        this.emitDiag(
          'timeupdate',
          'audio',
          `Playback advancing (${audio.currentTime.toFixed(1)}s)`,
        )
      }
    }

    const onWaiting = () => {
      if (this.isAppTearingDown || !this.activeUrl || audio.paused) return
      this.emitDiag('waiting', 'audio', 'Playback waiting for audio data')
      if (this.hasStartedPlayback) {
        this.callbacks?.onBuffering()
      }
    }

    const onStalled = () => {
      if (this.isAppTearingDown || !this.activeUrl || audio.paused) return
      this.emitDiag('stalled', 'audio', 'Browser media fetch stalled momentarily')
      // Do NOT treat a momentary stall during initial handshake as fatal!
      if (this.hasStartedPlayback) {
        this.callbacks?.onBuffering()
      }
    }

    const onSuspend = () => {
      if (this.isAppTearingDown || !this.activeUrl) return
      this.emitDiag('suspend', 'audio', 'Browser temporarily suspended media fetch (buffer full)')
    }

    const onPause = () => {
      if (this.isAppTearingDown || !this.activeUrl || audio.ended) return
      const wasUser = this.userPausePending
      this.userPausePending = false
      this.emitDiag(
        'pause',
        'audio',
        wasUser ? 'Paused by user' : 'Audio paused unexpectedly (not initiated by user)',
        { userInitiated: wasUser, appInitiated: false },
      )
      this.callbacks?.onPaused(wasUser)
    }

    const onEnded = () => {
      if (this.isAppTearingDown || !this.activeUrl) return
      this.emitDiag('ended', 'audio', 'Live stream ended unexpectedly (EOF)')
      this.callbacks?.onError(
        'Live broadcast stream disconnected unexpectedly.',
        'offline',
      )
    }

    const onAbort = () => {
      if (this.isAppTearingDown || !this.activeUrl) return
      this.emitDiag('abort', 'audio', 'Stream load aborted')
    }

    const onEmptied = () => {
      if (this.isAppTearingDown || !this.activeUrl) return
      this.emitDiag('emptied', 'audio', 'Media pipeline emptied')
    }

    const onError = () => {
      if (this.isAppTearingDown || !this.activeUrl) return
      const code = audio.error?.code ?? null
      let message = 'This station stream is currently unavailable.'
      let kind: PlaybackErrorKind = 'offline'
      if (code === MediaError.MEDIA_ERR_NETWORK) {
        message = 'Network connection lost while streaming this station.'
        kind = 'network'
      } else if (code === MediaError.MEDIA_ERR_DECODE) {
        message = 'Audio stream codec could not be decoded by this browser.'
        kind = 'codec'
      } else if (code === MediaError.MEDIA_ERR_SRC_NOT_SUPPORTED) {
        message = 'Stream format unsupported, hotlink-blocked, or broadcaster server is offline.'
        kind = 'codec'
      }
      this.emitDiag('error', 'audio', `Audio element error (code=${code ?? 'none'}): ${message}`)
      this.callbacks?.onError(message, kind)
    }

    audio.addEventListener('loadstart', onLoadStart)
    audio.addEventListener('loadedmetadata', onLoadedMetadata)
    audio.addEventListener('loadeddata', onLoadedData)
    audio.addEventListener('canplay', onCanPlay)
    audio.addEventListener('playing', onPlaying)
    audio.addEventListener('timeupdate', onTimeUpdate)
    audio.addEventListener('waiting', onWaiting)
    audio.addEventListener('stalled', onStalled)
    audio.addEventListener('suspend', onSuspend)
    audio.addEventListener('pause', onPause)
    audio.addEventListener('ended', onEnded)
    audio.addEventListener('abort', onAbort)
    audio.addEventListener('emptied', onEmptied)
    audio.addEventListener('error', onError)

    this.detachAudioListeners = () => {
      audio.removeEventListener('loadstart', onLoadStart)
      audio.removeEventListener('loadedmetadata', onLoadedMetadata)
      audio.removeEventListener('loadeddata', onLoadedData)
      audio.removeEventListener('canplay', onCanPlay)
      audio.removeEventListener('playing', onPlaying)
      audio.removeEventListener('timeupdate', onTimeUpdate)
      audio.removeEventListener('waiting', onWaiting)
      audio.removeEventListener('stalled', onStalled)
      audio.removeEventListener('suspend', onSuspend)
      audio.removeEventListener('pause', onPause)
      audio.removeEventListener('ended', onEnded)
      audio.removeEventListener('abort', onAbort)
      audio.removeEventListener('emptied', onEmptied)
      audio.removeEventListener('error', onError)
    }

    return audio
  }

  private async safePlay(token: number): Promise<void> {
    if (token !== this.playToken) return
    try {
      await this.audio.play()
    } catch (err) {
      if (token !== this.playToken) return
      if (err instanceof DOMException && err.name === 'NotAllowedError') {
        this.emitDiag('play_rejected', 'audio', 'Browser autoplay policy blocked playback')
        throw makeTypedError(
          'Browser blocked autoplay. Click Play to start live audio.',
          'autoplay',
        )
      }
      if (err instanceof DOMException && err.name === 'AbortError') {
        this.emitDiag('play_rejected', 'audio', 'play() superseded by newer request', {
          appInitiated: true,
        })
        return
      }
      const errName = err instanceof Error ? err.name : 'Error'
      const errMsg = err instanceof Error ? err.message : String(err)
      this.emitDiag('play_rejected', 'audio', `play() rejected: ${errName} — ${errMsg}`)
      const kind: PlaybackErrorKind =
        errName === 'NotSupportedError' ? 'codec' : 'offline'
      throw makeTypedError(
        kind === 'codec'
          ? 'Stream format unsupported or blocked by broadcaster server.'
          : 'Could not connect to this broadcast stream. Server may be offline or geo-blocked.',
        kind,
      )
    }
  }

  private teardownCurrentStream(): void {
    this.isAppTearingDown = true
    this.activeUrl = null
    this.hasStartedPlayback = false
    this.hasConfirmedProgress = false
    this.userPausePending = false

    if (this.hls) {
      this.hls.destroy()
      this.hls = null
    }
    this.audio.pause()
    this.audio.removeAttribute('src')
    // Properly close any open Icecast HTTP connection while teardown guard suppresses abort/emptied noise
    this.audio.load()
    this.isAppTearingDown = false
  }

  private readBufferedRanges(): Array<[number, number]> {
    const ranges: Array<[number, number]> = []
    try {
      for (let i = 0; i < this.audio.buffered.length; i++) {
        ranges.push([
          Number(this.audio.buffered.start(i).toFixed(2)),
          Number(this.audio.buffered.end(i).toFixed(2)),
        ])
      }
    } catch {
      // Ignore if buffered is inaccessible
    }
    return ranges
  }

  private emitDiag(
    type: DiagnosticEventType,
    source: DiagnosticEvent['source'],
    detail: string,
    flags?: { userInitiated?: boolean; appInitiated?: boolean },
  ): void {
    if (!this.callbacks?.onDiagnosticEvent) return
    const now = Date.now()
    this.callbacks.onDiagnosticEvent({
      timestamp: now,
      elapsedMs: this.attemptStartedAt ? Math.max(0, now - this.attemptStartedAt) : 0,
      type,
      source,
      stationId: this.activeStation?.id ?? null,
      stationName: this.activeStation?.name ?? null,
      streamUrl: this.activeUrl ?? this.activeStation?.streamUrl ?? null,
      codec: this.activeStation?.codec ?? null,
      mimeType: this.activeStation?.isHls ? 'application/vnd.apple.mpegurl' : null,
      currentTime: Number.isFinite(this.audio.currentTime)
        ? Number(this.audio.currentTime.toFixed(2))
        : 0,
      readyState: this.audio.readyState,
      networkState: this.audio.networkState,
      bufferedRanges: this.readBufferedRanges(),
      paused: this.audio.paused,
      audioErrorCode: this.audio.error?.code ?? null,
      userInitiated: flags?.userInitiated ?? false,
      appInitiated: flags?.appInitiated ?? false,
      detail,
    })
  }
}
