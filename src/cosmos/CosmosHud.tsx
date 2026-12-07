import {
  Clock,
  Eye,
  EyeOff,
  Globe,
  Orbit,
  Pause,
  Play,
  RotateCcw,
} from 'lucide-react'
import { formatAstronomicalUtc } from '../core/astronomy/timeController'
import type {
  CelestialBodyId,
  TimeRatePreset,
  ZoomScaleZone,
} from '../core/astronomy/types'
import type { CosmosUiSnapshot } from '../components/Globe3D'

interface CosmosHudProps {
  cosmos: CosmosUiSnapshot | null
  showOrbits: boolean
  showLabels: boolean
  selectedBodyId: CelestialBodyId | null
  onSelectBody: (id: CelestialBodyId) => void
  onReturnToEarth: () => void
  onZoomToZone: (zone: ZoomScaleZone) => void
  onSetTimeRate: (rate: TimeRatePreset) => void
  onToggleTimePause: () => void
  onResetTimeToNow: () => void
  onToggleOrbits: () => void
  onToggleLabels: () => void
}

const RATE_BUTTONS: Array<{ rate: TimeRatePreset; label: string }> = [
  { rate: 1, label: '1×' },
  { rate: 3600, label: '1h/s' },
  { rate: 86400, label: '1d/s' },
  { rate: 604800, label: '7d/s' },
  { rate: 2592000, label: '30d/s' },
]

function getZoneLabel(zone: ZoomScaleZone): string {
  switch (zone) {
    case 'lunar-orbit':
      return 'EARTH–MOON ORBIT'
    case 'inner-system':
      return 'INNER SOLAR SYSTEM'
    case 'wider-system':
      return 'WIDER SOLAR SYSTEM'
    default:
      return 'ORBITAL VIEW'
  }
}

export function CosmosHud({
  cosmos,
  showOrbits,
  showLabels,
  selectedBodyId,
  onSelectBody,
  onReturnToEarth,
  onZoomToZone,
  onSetTimeRate,
  onToggleTimePause,
  onResetTimeToNow,
  onToggleOrbits,
  onToggleLabels,
}: CosmosHudProps) {
  if (
    !cosmos ||
    cosmos.zoomZone === 'close-earth' ||
    cosmos.zoomZone === 'earth-orbit'
  ) {
    return null
  }

  const { timeState, ephemeris, labels, zoomZone } = cosmos

  return (
    <>
      {/* Projected interactive astronomical labels */}
      {showLabels && (
        <div className="cosmos-label-layer" aria-label="Celestial body labels">
          {labels.map((lbl) => (
            <button
              key={lbl.id}
              type="button"
              className={
                selectedBodyId === lbl.id
                  ? 'celestial-tag selected'
                  : 'celestial-tag'
              }
              style={{
                transform: `translate3d(${lbl.x}px, ${lbl.y}px, 0) translate(-50%, -100%)`,
                opacity: lbl.opacity,
              }}
              onClick={() => onSelectBody(lbl.id)}
            >
              <span
                className="celestial-tag-dot"
                style={{
                  background: lbl.accentColor,
                  boxShadow: `0 0 8px ${lbl.accentColor}`,
                }}
              />
              <span>{lbl.name}</span>
            </button>
          ))}
        </div>
      )}

      {/* Compact Solar System Navigation & Astronomical Time Dock */}
      <aside
        className="cosmos-hud-bar"
        aria-label="Solar System Navigation and Time Controls"
      >
        <div className="cosmos-hud-row top">
          <div className="cosmos-scale-badge">
            <span className="live-dot" />
            <div>
              <strong>SOLAR SYSTEM VIEW · {getZoneLabel(zoomZone)}</strong>
              <small className="mono">
                DISTANCES AND SIZES VISUALLY COMPRESSED · JPL J2000 KEPLERIAN
              </small>
            </div>
          </div>

          <div className="cosmos-clock-block mono">
            <Clock size={12} />
            <span>{formatAstronomicalUtc(timeState.simulatedUtcMs)}</span>
            <em
              className={
                timeState.isSimulated
                  ? 'time-mode-pill simulated'
                  : 'time-mode-pill live'
              }
            >
              {timeState.isPaused
                ? 'PAUSED'
                : timeState.isSimulated
                  ? 'SIMULATED'
                  : 'REAL TIME'}
            </em>
          </div>

          <button
            type="button"
            className="return-earth-pill"
            onClick={onReturnToEarth}
          >
            <Globe size={13} />
            <span>RETURN TO EARTH</span>
          </button>
        </div>

        <div className="cosmos-hud-row bottom">
          <div className="cosmos-control-group" role="group" aria-label="Time acceleration">
            <button
              type="button"
              className={timeState.isPaused ? 'cosmos-mini-btn active' : 'cosmos-mini-btn'}
              onClick={onToggleTimePause}
              title={timeState.isPaused ? 'Resume astronomical time' : 'Pause astronomical time'}
              aria-label={timeState.isPaused ? 'Resume time' : 'Pause time'}
            >
              {timeState.isPaused ? <Play size={11} /> : <Pause size={11} />}
            </button>

            {RATE_BUTTONS.map((btn) => (
              <button
                key={btn.rate}
                type="button"
                className={
                  !timeState.isPaused && timeState.rate === btn.rate
                    ? 'cosmos-mini-btn active'
                    : 'cosmos-mini-btn'
                }
                onClick={() => onSetTimeRate(btn.rate)}
              >
                {btn.label}
              </button>
            ))}

            {timeState.isSimulated && (
              <button
                type="button"
                className="cosmos-mini-btn accent"
                onClick={onResetTimeToNow}
                title="Reset astronomical time to current UTC"
              >
                <RotateCcw size={11} />
                <span>NOW</span>
              </button>
            )}
          </div>

          <div className="cosmos-control-group" role="group" aria-label="Scale views and overlays">
            <button
              type="button"
              className={zoomZone === 'lunar-orbit' ? 'cosmos-mini-btn active' : 'cosmos-mini-btn'}
              onClick={() => onZoomToZone('lunar-orbit')}
            >
              Moon
            </button>
            <button
              type="button"
              className={zoomZone === 'inner-system' ? 'cosmos-mini-btn active' : 'cosmos-mini-btn'}
              onClick={() => onZoomToZone('inner-system')}
            >
              Inner
            </button>
            <button
              type="button"
              className={zoomZone === 'wider-system' ? 'cosmos-mini-btn active' : 'cosmos-mini-btn'}
              onClick={() => onZoomToZone('wider-system')}
            >
              Outer
            </button>

            <span className="cosmos-sep" aria-hidden="true" />

            <button
              type="button"
              className={showOrbits ? 'cosmos-mini-btn active' : 'cosmos-mini-btn'}
              onClick={onToggleOrbits}
              title="Toggle orbital trajectories"
            >
              <Orbit size={11} />
              <span>Orbits</span>
            </button>
            <button
              type="button"
              className={showLabels ? 'cosmos-mini-btn active' : 'cosmos-mini-btn'}
              onClick={onToggleLabels}
              title="Toggle astronomical labels"
            >
              {showLabels ? <Eye size={11} /> : <EyeOff size={11} />}
              <span>Labels</span>
            </button>
          </div>

          <div className="cosmos-solar-readout mono">
            <span>
              MOON: {ephemeris.moon.phaseName.toUpperCase()} (
              {Math.round(ephemeris.moon.illuminationFraction * 100)}%)
            </span>
          </div>
        </div>
      </aside>
    </>
  )
}
