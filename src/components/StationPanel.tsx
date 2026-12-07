import {
  AlertTriangle,
  Clock,
  ExternalLink,
  Flag,
  Heart,
  MapPin,
  Pause,
  Play,
  Radio,
  Signal,
  X,
} from 'lucide-react'
import { formatCoordinates, formatSolarLocalTime } from '../core/geo'
import { validateExternalUrl } from '../core/guardian/security'
import type { PlaybackState, RadioStation, StationCluster } from '../core/types'

interface StationPanelProps {
  cluster: StationCluster | null
  selectedStation: RadioStation | null
  playback: PlaybackState
  favouriteIds: Set<string>
  isStationDeprioritized: (stationId: string) => boolean
  onPlayStation: (station: RadioStation) => void
  onTogglePlayPause: () => void
  onToggleFavourite: (station: RadioStation) => void
  onReportStation?: (station: RadioStation) => void
  onClose: () => void
}

export function StationPanel({
  cluster,
  selectedStation,
  playback,
  favouriteIds,
  isStationDeprioritized,
  onPlayStation,
  onTogglePlayPause,
  onToggleFavourite,
  onReportStation,
  onClose,
}: StationPanelProps) {
  if (!cluster && !selectedStation) return null

  const spotlight = selectedStation ?? cluster?.stations[0] ?? null
  const listStations = cluster?.stations ?? (spotlight ? [spotlight] : [])
  const lat = cluster?.latitude ?? spotlight?.latitude
  const lon = cluster?.longitude ?? spotlight?.longitude
  const locationTitle =
    cluster?.label ||
    spotlight?.city ||
    spotlight?.state ||
    spotlight?.country ||
    'Global Node'
  const countryLabel = cluster?.country || spotlight?.country || 'International'
  const localTime = formatSolarLocalTime(lon)

  const isSpotlightCurrent = Boolean(
    spotlight && playback.station?.id === spotlight.id,
  )
  const isSpotlightBusy =
    isSpotlightCurrent &&
    (playback.status === 'connecting' ||
      playback.status === 'buffering' ||
      playback.status === 'recovering')
  const isSpotlightPlaying = isSpotlightCurrent && playback.status === 'playing'
  const isSpotlightFav = spotlight ? favouriteIds.has(spotlight.id) : false

  return (
    <aside
      className="floating-panel station-panel"
      aria-label="Selected location and station details"
    >
      <div className="panel-header">
        <div className="panel-title-block">
          <div className="panel-eyebrow">
            <span className="live-dot" />
            <span>SIGNAL LOCK</span>
            {localTime && (
              <>
                <span className="sep">·</span>
                <Clock size={10} aria-hidden="true" />
                <span>{localTime}</span>
              </>
            )}
          </div>
          <h2>{locationTitle}</h2>
          <p className="panel-sub">
            <MapPin size={12} aria-hidden="true" />
            <span>{countryLabel}</span>
            <span className="sep">·</span>
            <span className="mono">{formatCoordinates(lat, lon)}</span>
          </p>
        </div>
        <button
          type="button"
          className="panel-close-btn"
          onClick={onClose}
          aria-label="Close station panel"
        >
          <X size={16} />
        </button>
      </div>

      {spotlight && (
        <div className="spotlight-card">
          <div className="spotlight-top">
            <div className="spotlight-meta">
              <span className="spotlight-label">SELECTED FREQUENCY</span>
              <h3>{spotlight.name}</h3>
            </div>
            <button
              type="button"
              className={isSpotlightFav ? 'fav-icon-btn active' : 'fav-icon-btn'}
              onClick={() => onToggleFavourite(spotlight)}
              aria-label={
                isSpotlightFav
                  ? `Remove ${spotlight.name} from favourites`
                  : `Add ${spotlight.name} to favourites`
              }
            >
              <Heart size={16} fill={isSpotlightFav ? 'currentColor' : 'none'} />
            </button>
          </div>

          <div className="spotlight-specs">
            {spotlight.codec && (
              <span className="spec-pill">
                <Signal size={11} aria-hidden="true" />
                {spotlight.codec}
                {spotlight.bitrate ? ` · ${spotlight.bitrate} kbps` : ''}
              </span>
            )}
            {spotlight.isHls && <span className="spec-pill cyan">HLS LIVE</span>}
            {isStationDeprioritized(spotlight.id) && (
              <span className="spec-pill warn">
                <AlertTriangle size={10} /> UNSTABLE
              </span>
            )}
            {spotlight.tags.slice(0, 3).map((tag) => (
              <span key={tag} className="tag-pill">
                #{tag}
              </span>
            ))}
          </div>

          <div className="spotlight-actions">
            <button
              type="button"
              className="primary-tune-btn"
              onClick={() => {
                if (isSpotlightCurrent) {
                  onTogglePlayPause()
                } else {
                  onPlayStation(spotlight)
                }
              }}
            >
              {isSpotlightPlaying || isSpotlightBusy ? (
                <>
                  <Pause size={15} />
                  <span>
                    {isSpotlightBusy
                      ? playback.stage === 'metadata'
                        ? 'Starting Audio…'
                        : 'Connecting…'
                      : 'Pause Broadcast'}
                  </span>
                </>
              ) : (
                <>
                  <Play size={15} />
                  <span>
                    {isSpotlightCurrent && playback.status === 'error'
                      ? 'Retry Broadcast'
                      : 'Tune In Live'}
                  </span>
                </>
              )}
            </button>

            {spotlight.homepage &&
              validateExternalUrl(spotlight.homepage, { allowHttp: false }).valid && (
                <a
                  href={spotlight.homepage}
                  target="_blank"
                  rel="noopener noreferrer"
                  referrerPolicy="no-referrer"
                  className="secondary-link-btn"
                  title="Open broadcaster website"
                  aria-label={`Open ${spotlight.name} website`}
                >
                  <ExternalLink size={14} />
                </a>
              )}

            {onReportStation && (
              <button
                type="button"
                className="secondary-link-btn"
                onClick={() => onReportStation(spotlight)}
                title="Report suspicious or malfunctioning station"
                aria-label={`Report ${spotlight.name}`}
              >
                <Flag size={14} />
              </button>
            )}
          </div>
        </div>
      )}

      <div className="station-list-section">
        <div className="list-section-header">
          <span>BROADCASTING HERE</span>
          <span className="count-pill">{listStations.length}</span>
        </div>

        <div className="station-scroll-list">
          {listStations.map((station) => {
            const isCurrent = playback.station?.id === station.id
            const isActivePlaying = isCurrent && playback.status === 'playing'
            const isFav = favouriteIds.has(station.id)
            const isUnstable = isStationDeprioritized(station.id)

            return (
              <div
                key={station.id}
                className={
                  isCurrent
                    ? 'station-row active'
                    : isUnstable
                      ? 'station-row unstable'
                      : 'station-row'
                }
              >
                <button
                  type="button"
                  className="station-row-main"
                  onClick={() => onPlayStation(station)}
                >
                  <span className="row-status-icon">
                    {isActivePlaying ? (
                      <Radio size={14} className="pulse-icon" />
                    ) : isUnstable ? (
                      <AlertTriangle size={13} />
                    ) : (
                      <Play size={13} />
                    )}
                  </span>
                  <span className="row-text">
                    <strong>{station.name}</strong>
                    <small>
                      {isUnstable
                        ? 'Recently timed out · Tap to retry'
                        : station.tags.slice(0, 2).join(' · ') || station.country}
                      {!isUnstable && station.bitrate ? ` · ${station.bitrate}k` : ''}
                    </small>
                  </span>
                </button>
                <button
                  type="button"
                  className={isFav ? 'row-fav-btn active' : 'row-fav-btn'}
                  onClick={() => onToggleFavourite(station)}
                  aria-label={
                    isFav ? 'Remove from favourites' : 'Save to favourites'
                  }
                >
                  <Heart size={13} fill={isFav ? 'currentColor' : 'none'} />
                </button>
              </div>
            )
          })}
        </div>
      </div>
    </aside>
  )
}
