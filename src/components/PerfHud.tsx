import { Activity, X } from 'lucide-react'
import type { GraphicsProfile, PerformanceMetrics } from '../core/types'

interface PerfHudProps {
  visible: boolean
  shiftedRight?: boolean
  metrics: PerformanceMetrics | null
  profile: GraphicsProfile
  webglAvailable: boolean
  markerCount: number
  totalSignals: number
  onClose: () => void
}

export function PerfHud({
  visible,
  shiftedRight = false,
  metrics,
  profile,
  webglAvailable,
  markerCount,
  totalSignals,
  onClose,
}: PerfHudProps) {
  if (!visible) return null

  const fps = metrics?.fps ?? 0
  const fpsTier =
    fps >= 110 ? 'perf-good' : fps >= 55 ? 'perf-mid' : 'perf-low'

  return (
    <aside
      className={shiftedRight ? 'perf-hud shifted' : 'perf-hud'}
      aria-label="Developer performance overlay"
    >
      <div className="perf-hud-head">
        <span className="perf-hud-title">
          <Activity size={12} />
          <span>TELEMETRY · PERF</span>
        </span>
        <button
          type="button"
          className="perf-close-btn"
          onClick={onClose}
          aria-label="Hide performance overlay"
        >
          <X size={12} />
        </button>
      </div>

      <div className="perf-grid">
        <div className="perf-metric">
          <small>FPS</small>
          <strong className={fpsTier}>{metrics ? `${metrics.fps}` : '—'}</strong>
        </div>
        <div className="perf-metric">
          <small>AVG FPS</small>
          <strong>{metrics ? `${metrics.avgFps}` : '—'}</strong>
        </div>
        <div className="perf-metric">
          <small>FRAME</small>
          <strong>{metrics ? `${metrics.frameTimeMs} ms` : '—'}</strong>
        </div>
        <div className="perf-metric">
          <small>WORST</small>
          <strong>{metrics ? `${metrics.maxFrameTimeMs} ms` : '—'}</strong>
        </div>
      </div>

      <div className="perf-rows">
        <div className="perf-row">
          <span>BUFFER</span>
          <b>
            {metrics
              ? `${metrics.renderWidth} × ${metrics.renderHeight}`
              : '2D Mode'}
          </b>
        </div>
        <div className="perf-row">
          <span>DPR / EFF</span>
          <b>
            {metrics
              ? `${metrics.dpr}x / ${metrics.effectiveDpr}x`
              : `${(window.devicePixelRatio || 1).toFixed(2)}x`}
          </b>
        </div>
        <div className="perf-row">
          <span>PROFILE</span>
          <b className="cyan">{profile.toUpperCase()}</b>
        </div>
        <div className="perf-row">
          <span>MARKERS</span>
          <b>
            {metrics ? metrics.visibleMarkers : markerCount} hubs (
            {metrics ? metrics.totalSignals : totalSignals})
          </b>
        </div>
        <div className="perf-row">
          <span>WEBGL</span>
          <b className={webglAvailable ? 'perf-good' : 'perf-low'}>
            {webglAvailable ? 'ACTIVE' : 'FALLBACK'}
          </b>
        </div>
        {metrics?.gpuRenderer && (
          <div className="perf-row gpu">
            <span>GPU</span>
            <b title={metrics.gpuRenderer}>{metrics.gpuRenderer}</b>
          </div>
        )}
      </div>
    </aside>
  )
}

