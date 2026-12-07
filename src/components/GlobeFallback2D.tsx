import { useState } from 'react'
import { formatCoordinates } from '../core/geo'
import type { StationCluster } from '../core/types'

interface GlobeFallback2DProps {
  clusters: StationCluster[]
  selectedClusterId: string | null
  webglUnavailable: boolean
  onSelectCluster: (cluster: StationCluster) => void
  onSwitchTo3D?: () => void
}

export function GlobeFallback2D({
  clusters,
  selectedClusterId,
  webglUnavailable,
  onSelectCluster,
  onSwitchTo3D,
}: GlobeFallback2DProps) {
  const [hovered, setHovered] = useState<StationCluster | null>(null)

  return (
    <div className="map2d-wrap" role="region" aria-label="2D Global Radio Signal Map">
      <div className="map2d-stage">
        <div className="map2d-canvas">
          <img
            src="/textures/earth_day.jpg"
            alt="NASA Blue Marble world map"
            className="map2d-earth-img"
            draggable={false}
          />
          <div className="map2d-grid-overlay" aria-hidden="true" />

          {clusters.map((cluster) => {
            const left = ((cluster.longitude + 180) / 360) * 100
            const top = ((90 - cluster.latitude) / 180) * 100
            const isSelected = cluster.id === selectedClusterId
            const size = Math.min(13, 6 + Math.log2(cluster.stations.length + 1) * 1.8)

            return (
              <button
                key={cluster.id}
                type="button"
                className={isSelected ? 'map2d-pin selected' : 'map2d-pin'}
                style={{
                  left: `${left}%`,
                  top: `${top}%`,
                  width: `${size}px`,
                  height: `${size}px`,
                }}
                aria-label={`${cluster.label}, ${cluster.country} — ${cluster.stations.length} stations`}
                onClick={() => onSelectCluster(cluster)}
                onMouseEnter={() => setHovered(cluster)}
                onMouseLeave={() => setHovered((curr) => (curr?.id === cluster.id ? null : curr))}
                onFocus={() => setHovered(cluster)}
                onBlur={() => setHovered((curr) => (curr?.id === cluster.id ? null : curr))}
              />
            )
          })}

          {hovered && (
            <div className="map2d-hover-readout">
              <span className="live-dot" />
              <strong>{hovered.label}</strong>
              <span>{hovered.country}</span>
              <em>
                {hovered.stations.length}{' '}
                {hovered.stations.length === 1 ? 'STATION' : 'STATIONS'} ·{' '}
                {formatCoordinates(hovered.latitude, hovered.longitude)}
              </em>
            </div>
          )}
        </div>

        <div className="map2d-status-bar">
          <span>
            {webglUnavailable
              ? '2D FALLBACK MODE · WebGL unavailable on this device — all radio discovery and streaming remain active.'
              : '2D SATELLITE MAP MODE · Click any neon signal node to tune in.'}
          </span>
          {!webglUnavailable && onSwitchTo3D && (
            <button type="button" className="chip-btn active" onClick={onSwitchTo3D}>
              Switch to 3D Globe
            </button>
          )}
        </div>
      </div>
    </div>
  )
}

