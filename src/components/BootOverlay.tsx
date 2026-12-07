interface BootOverlayProps {
  visible: boolean
  stationCount: number
  onSkip: () => void
}

export function BootOverlay({ visible, stationCount, onSkip }: BootOverlayProps) {
  if (!visible) return null

  return (
    <div
      className="boot-overlay"
      role="dialog"
      aria-label="Loading SONORA Global Radio"
      onClick={onSkip}
    >
      <div className="boot-card">
        <div className="boot-ring" aria-hidden="true">
          <span className="boot-mark">S</span>
        </div>
        <p className="boot-eyebrow">SONORA · ORBITAL RECEIVER</p>
        <h1>The world is broadcasting.</h1>
        <p className="boot-status">
          {stationCount > 0
            ? `ACQUIRING ${stationCount.toLocaleString()} LIVE FREQUENCIES…`
            : 'INITIALIZING SATELLITE EARTH TELEMETRY…'}
        </p>
        <button type="button" className="boot-skip-btn" onClick={onSkip}>
          Enter Immediately
        </button>
      </div>
    </div>
  )
}

