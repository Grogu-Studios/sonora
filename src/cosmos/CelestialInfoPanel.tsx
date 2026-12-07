import { Crosshair, Globe, X } from 'lucide-react'
import {
  AU_TO_MILLION_KM,
  CELESTIAL_FACTS,
} from '../core/astronomy/celestialData'
import type {
  CelestialBodyId,
  SolarSystemSnapshot,
} from '../core/astronomy/types'

interface CelestialInfoPanelProps {
  bodyId: CelestialBodyId | null
  ephemeris: SolarSystemSnapshot | null
  onFocusBody: (id: CelestialBodyId) => void
  onReturnToEarth: () => void
  onClose: () => void
}

export function CelestialInfoPanel({
  bodyId,
  ephemeris,
  onFocusBody,
  onReturnToEarth,
  onClose,
}: CelestialInfoPanelProps) {
  if (!bodyId || !ephemeris) return null

  const fact = CELESTIAL_FACTS[bodyId]
  const liveBody = ephemeris.bodies[bodyId]
  const isMoon = bodyId === 'moon'
  const isSun = bodyId === 'sun'
  const distAu = liveBody.distanceFromSunAu
  const distMillionKm = distAu * AU_TO_MILLION_KM

  return (
    <aside
      className="floating-panel celestial-panel"
      aria-label={`${fact.name} astronomical details`}
    >
      <div className="panel-header">
        <div className="panel-title-block">
          <div className="panel-eyebrow">
            <span
              className="live-dot"
              style={{
                background: fact.accentColor,
                boxShadow: `0 0 10px ${fact.accentColor}`,
              }}
            />
            <span>{fact.category.toUpperCase()}</span>
          </div>
          <h2>{fact.name}</h2>
          <p className="panel-sub mono">
            {isSun
              ? 'HELIO-CENTER · AUTHORITATIVE LIGHT SOURCE'
              : isMoon
                ? `${Math.round(ephemeris.moon.distanceFromEarthKm).toLocaleString()} KM FROM EARTH`
                : `${distAu.toFixed(3)} AU · ${distMillionKm.toFixed(1)}M KM FROM SUN`}
          </p>
        </div>
        <button
          type="button"
          className="panel-close-btn"
          onClick={onClose}
          aria-label="Close celestial body panel"
        >
          <X size={16} />
        </button>
      </div>

      <div className="celestial-body-content">
        <p className="celestial-desc">{fact.description}</p>

        <div className="celestial-stats-grid mono">
          <div className="celestial-stat">
            <small>DIAMETER</small>
            <strong>{fact.diameterKm.toLocaleString()} km</strong>
          </div>
          <div className="celestial-stat">
            <small>ORBITAL PERIOD</small>
            <strong>{fact.orbitalPeriodLabel}</strong>
          </div>
          <div className="celestial-stat">
            <small>ROTATION</small>
            <strong>{fact.rotationPeriodLabel}</strong>
          </div>
          <div className="celestial-stat">
            <small>AXIAL TILT</small>
            <strong>{fact.axialTiltDeg.toFixed(2)}°</strong>
          </div>

          {!isSun && (
            <div className="celestial-stat">
              <small>HELIO LONGITUDE</small>
              <strong>{liveBody.eclipticLongitudeDeg.toFixed(1)}°</strong>
            </div>
          )}

          {isMoon ? (
            <div className="celestial-stat">
              <small>LUNAR PHASE</small>
              <strong className="cyan">
                {ephemeris.moon.phaseName} (
                {Math.round(ephemeris.moon.illuminationFraction * 100)}%)
              </strong>
            </div>
          ) : (
            <div className="celestial-stat">
              <small>KNOWN MOONS</small>
              <strong>{fact.moonsCount}</strong>
            </div>
          )}
        </div>

        <div className="celestial-scale-note mono">
          Physical telemetry shown in actual astronomical units; 3D rendering
          uses compressed orbital distances.
        </div>

        <div className="celestial-actions">
          <button
            type="button"
            className="primary-tune-btn"
            onClick={() => onFocusBody(bodyId)}
          >
            <Crosshair size={14} />
            <span>Focus {fact.name}</span>
          </button>
          <button
            type="button"
            className="chip-btn cyan"
            onClick={onReturnToEarth}
          >
            <Globe size={13} />
            <span>Earth</span>
          </button>
        </div>
      </div>
    </aside>
  )
}
