import {
  AlertTriangle,
  Crosshair,
  Heart,
  Loader2,
  MapPin,
  Pause,
  Play,
  RefreshCw,
  Shuffle,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
} from 'lucide-react'
import type {
  PlaybackState,
  RadioStation,
  RecoverySuggestions,
} from '../core/types'

interface PlayerBarProps {
  playback: PlaybackState
  isFavourite: boolean
  recovery: RecoverySuggestions | null
  onTogglePlayPause: () => void
  onPrevious: () => void
  onNext: () => void
  onRandom: () => void
  onRetry: () => void
  onSelectAlternative: (station: RadioStation) => void
  onToggleFavourite: (station: RadioStation) => void
  onLocate: (station: RadioStation) => void
  onVolumeChange: (volume: number) => void
  onToggleMute: () => void
}

function getStageLabel(playback: PlaybackState): string {
  switch (playback.status) {
    case 'playing':
      return playback.playbackConfirmed
        ? 'LIVE SIGNAL'
        : 'PLAYING · VERIFYING AUDIO…'
    case 'connecting':
      return playback.stage === 'connected'
        ? 'CONNECTED · READING STREAM…'
        : 'INITIATING CONNECTION…'
    case 'buffering':
      return playback.stage === 'metadata'
        ? 'METADATA RECEIVED · STARTING AUDIO…'
        : 'BUFFERING LIVE AUDIO…'
    case 'recovering':
      return 'RECOVERING SIGNAL…'
    case 'interrupted':
      return 'PLAYBACK INTERRUPTED'
    case 'error':
      return 'STREAM UNAVAILABLE'
    case 'paused':
      return 'PAUSED'
    default:
      return 'STANDBY'
  }
}

export function PlayerBar({
  playback,
  isFavourite,
  recovery,
  onTogglePlayPause,
  onPrevious,
  onNext,
  onRandom,
  onRetry,
  onSelectAlternative,
  onToggleFavourite,
  onLocate,
  onVolumeChange,
  onToggleMute,
}: PlayerBarProps) {
  const { station, status, volume, muted, errorMessage, attemptCount } = playback
  const isPlaying = status === 'playing'
  const isBusy =
    status === 'connecting' || status === 'buffering' || status === 'recovering'
  const isProblem = status === 'error' || status === 'interrupted'

  const locationText = station
    ? [station.city || station.state, station.country].filter(Boolean).join(' · ')
    : 'Explore the globe or press Surprise Me'

  const statusLabel = getStageLabel(playback)
  const sameCityAlt = recovery?.sameCity[0] ?? null
  const nearbyAlt = recovery?.nearby[0] ?? null

  return (
    <footer className="player-dock" role="region" aria-label="Radio audio player">
      {isProblem && errorMessage && (
        <div className="player-recovery-card" role="alert">
          <div className="recovery-top">
            <AlertTriangle size={14} className="recovery-icon" aria-hidden="true" />
            <div className="recovery-copy">
              <strong>
                {status === 'interrupted'
                  ? 'Signal Interrupted'
                  : 'Station Stream Unavailable'}
                {attemptCount > 1 ? ` (Attempt ${attemptCount})` : ''}
              </strong>
              <span>{errorMessage}</span>
            </div>
          </div>

          <div className="recovery-actions">
            <button type="button" className="chip-btn active" onClick={onRetry}>
              <RefreshCw size={11} />
              <span>Retry</span>
            </button>

            {sameCityAlt && (
              <button
                type="button"
                className="chip-btn cyan"
                onClick={() => onSelectAlternative(sameCityAlt)}
                title={`Switch to ${sameCityAlt.name} in the same city`}
              >
                <Play size={11} />
                <span>Same City: {sameCityAlt.name}</span>
              </button>
            )}

            {nearbyAlt && (
              <button
                type="button"
                className="chip-btn"
                onClick={() => onSelectAlternative(nearbyAlt.station)}
                title={`Switch to nearby station ${nearbyAlt.station.name}`}
              >
                <MapPin size={11} />
                <span>
                  Nearby: {nearbyAlt.station.name} ({nearbyAlt.distanceKm} km)
                </span>
              </button>
            )}

            <button type="button" className="chip-btn" onClick={onRandom}>
              <Shuffle size={11} />
              <span>Skip Signal</span>
            </button>
          </div>
        </div>
      )}

      <div
        className={
          isPlaying
            ? 'player-dock-inner is-live'
            : isBusy
              ? 'player-dock-inner is-busy'
              : 'player-dock-inner'
        }
      >
        <div className="player-station-info">
          <div
            className={isPlaying ? 'player-emblem active' : 'player-emblem'}
            aria-hidden="true"
          >
            {station?.favicon ? (
              <img
                src={station.favicon}
                alt=""
                onError={(e) => {
                  ;(e.currentTarget as HTMLImageElement).style.display = 'none'
                }}
              />
            ) : null}
            <span>{station ? station.name.slice(0, 2).toUpperCase() : 'SN'}</span>
          </div>

          <div className="player-text">
            <div className="player-status-line">
              <span
                className={
                  isPlaying
                    ? 'status-dot live'
                    : isBusy
                      ? 'status-dot loading'
                      : isProblem
                        ? 'status-dot error'
                        : 'status-dot'
                }
              />
              <span>{statusLabel}</span>
              {station?.bitrate && isPlaying && (
                <span className="bitrate-tag">
                  · {station.codec || 'AUDIO'} {station.bitrate}k
                </span>
              )}
            </div>
            <strong title={station?.name ?? 'Select a frequency'}>
              {station ? station.name : 'Select any signal on Earth'}
            </strong>
            <small title={locationText}>{locationText}</small>
          </div>
        </div>

        <div className="player-transport">
          <button
            type="button"
            className="transport-icon-btn"
            onClick={onPrevious}
            aria-label="Previous station"
            title="Previous station"
          >
            <SkipBack size={16} />
          </button>

          <button
            type="button"
            className={isPlaying ? 'play-main-btn playing' : 'play-main-btn'}
            onClick={station ? onTogglePlayPause : onRandom}
            aria-label={
              isPlaying
                ? 'Pause live stream'
                : isBusy
                  ? 'Cancel connecting stream'
                  : 'Play live stream'
            }
          >
            {isBusy ? (
              <Loader2 size={19} className="spin" />
            ) : isPlaying ? (
              <Pause size={19} fill="currentColor" />
            ) : (
              <Play size={19} fill="currentColor" style={{ marginLeft: 2 }} />
            )}
          </button>

          <button
            type="button"
            className="transport-icon-btn"
            onClick={onNext}
            aria-label="Next station"
            title="Next station"
          >
            <SkipForward size={16} />
          </button>

          <button
            type="button"
            className="transport-icon-btn accent"
            onClick={onRandom}
            aria-label="Tune to random global station"
            title="Surprise me — random global frequency"
          >
            <Shuffle size={15} />
          </button>

          <div
            className={isPlaying ? 'waveform active' : 'waveform'}
            aria-hidden="true"
          >
            <i />
            <i />
            <i />
            <i />
            <i />
            <i />
            <i />
            <i />
            <i />
            <i />
          </div>
        </div>

        <div className="player-utilities">
          {station && (
            <>
              <button
                type="button"
                className={isFavourite ? 'util-btn active' : 'util-btn'}
                onClick={() => onToggleFavourite(station)}
                aria-label={
                  isFavourite ? 'Remove from favourites' : 'Save to favourites'
                }
                title={isFavourite ? 'Saved in favourites' : 'Save to favourites'}
              >
                <Heart size={15} fill={isFavourite ? 'currentColor' : 'none'} />
              </button>
              <button
                type="button"
                className="util-btn"
                onClick={() => onLocate(station)}
                aria-label="Locate station on globe"
                title="Fly to station on Earth"
              >
                <Crosshair size={15} />
              </button>
            </>
          )}

          <div className="volume-wrap">
            <button
              type="button"
              className="util-btn"
              onClick={onToggleMute}
              aria-label={muted ? 'Unmute audio' : 'Mute audio'}
              title={muted ? 'Unmute' : 'Mute'}
            >
              {muted || volume === 0 ? <VolumeX size={16} /> : <Volume2 size={16} />}
            </button>
            <input
              type="range"
              min={0}
              max={1}
              step={0.02}
              value={muted ? 0 : volume}
              onChange={(e) => onVolumeChange(Number(e.target.value))}
              aria-label="Volume"
              className="volume-slider"
            />
          </div>
        </div>
      </div>
    </footer>
  )
}
