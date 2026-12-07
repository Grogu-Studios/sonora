import { useState } from 'react'
import {
  Activity,
  AlertTriangle,
  BrainCircuit,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Compass,
  Cpu,
  Loader2,
  Play,
  Radio,
  RefreshCw,
  Stethoscope,
  Wifi,
  X,
} from 'lucide-react'
import type {
  IntelligenceSnapshot,
} from '../core/intelligence/types'
import type { RadioStation, RecoverySuggestions } from '../core/types'

interface IntelligenceConsoleProps {
  open: boolean
  snapshot: IntelligenceSnapshot
  alternatives: RecoverySuggestions | null
  isRunningTest: boolean
  onClose: () => void
  onRetry: () => void
  onDiagnose: () => void
  onRunConnectionTest: () => void
  onSelectAlternative: (station: RadioStation) => void
}

function formatDuration(sec: number): string {
  const m = Math.floor(sec / 60)
  const s = sec % 60
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}

export function IntelligenceConsole({
  open,
  snapshot,
  alternatives,
  isRunningTest,
  onClose,
  onRetry,
  onDiagnose,
  onRunConnectionTest,
  onSelectAlternative,
}: IntelligenceConsoleProps) {
  const [timelineExpanded, setTimelineExpanded] = useState(false)
  const [showAlternatives, setShowAlternatives] = useState(false)

  if (!open) return null

  const {
    engineStatus,
    signalHealth,
    activeStation,
    playbackDurationSec,
    connection,
    audio,
    application,
    diagnosis,
    recovery,
    stationRecord,
    lastConnectionTest,
    timeline,
  } = snapshot

  const reliability = stationRecord?.reliabilityScore ?? 72
  const recoveryRate =
    stationRecord && stationRecord.recoveryAttempts > 0
      ? Math.round(
          (stationRecord.recoverySuccesses / stationRecord.recoveryAttempts) * 100,
        )
      : null

  return (
    <aside
      className="floating-panel intel-console"
      aria-label="SONORA Radio Intelligence Console"
    >
      <div className="panel-header compact">
        <div className="intel-header-left">
          <BrainCircuit size={16} className="intel-brain-icon" />
          <div>
            <div className="intel-title-row">
              <strong>RADIO INTELLIGENCE</strong>
              <span className={`health-badge ${signalHealth}`}>
                {signalHealth.toUpperCase()}
              </span>
            </div>
            <small className="intel-sub">
              ENGINE: {engineStatus.replace(/_/g, ' ').toUpperCase()}
            </small>
          </div>
        </div>
        <button
          type="button"
          className="panel-close-btn"
          onClick={onClose}
          aria-label="Close Radio Intelligence Console"
        >
          <X size={15} />
        </button>
      </div>

      <div className="intel-body">
        {/* Current Station & Reliability Bar */}
        <section className="intel-card">
          <div className="intel-card-top">
            <span className="intel-label">ACTIVE SIGNAL</span>
            <span className="mono intel-timer">
              {formatDuration(playbackDurationSec)}
            </span>
          </div>
          <div className="intel-station-name">
            {activeStation ? (
              <>
                <strong>{activeStation.name}</strong>
                <small>
                  {[activeStation.city || activeStation.state, activeStation.country]
                    .filter(Boolean)
                    .join(' · ')}
                  {activeStation.codec ? ` · ${activeStation.codec}` : ''}
                </small>
              </>
            ) : (
              <span className="intel-muted">No station tuned yet</span>
            )}
          </div>

          {activeStation && (
            <div className="reliability-block">
              <div className="reliability-row">
                <span>STATION RELIABILITY</span>
                <b
                  className={
                    reliability >= 70
                      ? 'perf-good'
                      : reliability >= 45
                        ? 'perf-mid'
                        : 'perf-low'
                  }
                >
                  {reliability}%
                </b>
              </div>
              <div className="reliability-track" aria-hidden="true">
                <div
                  className="reliability-fill"
                  style={{ width: `${reliability}%` }}
                />
              </div>
              <div className="reliability-stats mono">
                <span>
                  OK {stationRecord?.successCount ?? 0} / FAIL{' '}
                  {stationRecord?.failureCount ?? 0}
                </span>
                <span>
                  {stationRecord?.avgConnectionTimeMs
                    ? `AVG ${stationRecord.avgConnectionTimeMs}ms`
                    : 'NO LATENCY YET'}
                </span>
                {recoveryRate !== null && <span>REC {recoveryRate}%</span>}
              </div>
            </div>
          )}
        </section>

        {/* Three Independent Monitors */}
        <div className="monitors-grid">
          <div className="monitor-tile">
            <div className="monitor-head">
              <Wifi size={12} />
              <span>CONNECTION</span>
            </div>
            <strong className={`mon-state ${connection.status}`}>
              {connection.status.toUpperCase()}
            </strong>
            <small title={connection.summary}>{connection.summary}</small>
          </div>

          <div className="monitor-tile">
            <div className="monitor-head">
              <Radio size={12} />
              <span>AUDIO CLOCK</span>
            </div>
            <strong className={`mon-state ${audio.status}`}>
              {audio.status.replace(/_/g, ' ').toUpperCase()}
            </strong>
            <small title={audio.summary}>{audio.summary}</small>
          </div>

          <div className="monitor-tile full">
            <div className="monitor-head">
              <Cpu size={12} />
              <span>APPLICATION LIFECYCLE</span>
              <span className="mono mon-gen">
                GEN {application.audioElementGeneration}
              </span>
            </div>
            <small>{application.summary}</small>
          </div>
        </div>

        {/* Detected Problem & Recovery Status */}
        <section
          className={
            diagnosis.classification !== 'none'
              ? 'intel-card alert'
              : 'intel-card'
          }
        >
          <div className="intel-card-top">
            <span className="intel-label">
              {diagnosis.classification !== 'none' ? (
                <>
                  <AlertTriangle size={11} /> DETECTED PROBLEM
                </>
              ) : (
                <>
                  <CheckCircle2 size={11} /> SIGNAL DIAGNOSTICS
                </>
              )}
            </span>
            <span className="mono intel-attempts">
              RECOVERY {recovery.attempts}/{recovery.maxAttempts}
            </span>
          </div>

          <p className="intel-diagnosis-text">{diagnosis.likelyRootCause}</p>

          {(recovery.active || recovery.lastOutcome) && (
            <div className="intel-recovery-meta mono">
              {recovery.active ? (
                <span className="cyan">
                  <Loader2 size={11} className="spin" /> Running{' '}
                  {recovery.strategy.replace(/_/g, ' ')}…
                </span>
              ) : (
                <span>{recovery.lastOutcome}</span>
              )}
            </div>
          )}

          {lastConnectionTest &&
            lastConnectionTest.stationId === activeStation?.id && (
              <div className="intel-test-result mono">
                TEST [{lastConnectionTest.reachable.toUpperCase()}]:{' '}
                {lastConnectionTest.detail}
              </div>
            )}
        </section>

        {/* Action Controls */}
        <div className="intel-actions">
          <button
            type="button"
            className="chip-btn active"
            onClick={onRetry}
            disabled={!activeStation}
          >
            <RefreshCw size={12} />
            <span>Retry</span>
          </button>
          <button
            type="button"
            className="chip-btn cyan"
            onClick={onDiagnose}
            disabled={!activeStation}
          >
            <Stethoscope size={12} />
            <span>Diagnose</span>
          </button>
          <button
            type="button"
            className="chip-btn"
            onClick={onRunConnectionTest}
            disabled={!activeStation || isRunningTest}
          >
            {isRunningTest ? (
              <Loader2 size={12} className="spin" />
            ) : (
              <Activity size={12} />
            )}
            <span>Test URL</span>
          </button>
          <button
            type="button"
            className={showAlternatives ? 'chip-btn active' : 'chip-btn'}
            onClick={() => setShowAlternatives((v) => !v)}
            disabled={!activeStation}
          >
            <Compass size={12} />
            <span>Alternative</span>
          </button>
        </div>

        {/* Inline Suggested Alternatives */}
        {showAlternatives && alternatives && (
          <section className="intel-card">
            <div className="intel-card-top">
              <span className="intel-label">HEALTHY ALTERNATIVES</span>
            </div>
            <div className="intel-alt-list">
              {alternatives.sameCity.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  className="intel-alt-row"
                  onClick={() => {
                    onSelectAlternative(s)
                    setShowAlternatives(false)
                  }}
                >
                  <Play size={11} />
                  <span>
                    <b>{s.name}</b> · Same city
                  </span>
                </button>
              ))}
              {alternatives.nearby.map(({ station: s, distanceKm }) => (
                <button
                  key={s.id}
                  type="button"
                  className="intel-alt-row"
                  onClick={() => {
                    onSelectAlternative(s)
                    setShowAlternatives(false)
                  }}
                >
                  <Play size={11} />
                  <span>
                    <b>{s.name}</b> · {s.country} ({distanceKm} km)
                  </span>
                </button>
              ))}
              {alternatives.sameCity.length === 0 &&
                alternatives.nearby.length === 0 &&
                alternatives.fallback && (
                  <button
                    type="button"
                    className="intel-alt-row"
                    onClick={() => {
                      onSelectAlternative(alternatives.fallback!)
                      setShowAlternatives(false)
                    }}
                  >
                    <Play size={11} />
                    <span>
                      <b>{alternatives.fallback.name}</b> · Verified global fallback
                    </span>
                  </button>
                )}
            </div>
          </section>
        )}

        {/* Expandable Diagnostic Event Timeline */}
        <section className="intel-timeline-section">
          <button
            type="button"
            className="timeline-toggle-btn"
            onClick={() => setTimelineExpanded((v) => !v)}
            aria-expanded={timelineExpanded}
          >
            <span>DIAGNOSTIC TIMELINE ({timeline.length})</span>
            {timelineExpanded ? (
              <ChevronUp size={14} />
            ) : (
              <ChevronDown size={14} />
            )}
          </button>

          {timelineExpanded && (
            <div className="timeline-list mono">
              {timeline.length === 0 ? (
                <div className="timeline-empty">
                  Tune into any station to capture live diagnostic telemetry.
                </div>
              ) : (
                timeline.slice(0, 40).map((ev) => (
                  <div key={ev.id} className="timeline-row">
                    <span className="tl-ms">+{ev.elapsedMs}ms</span>
                    <span className={`tl-src ${ev.source}`}>
                      {ev.source.slice(0, 4).toUpperCase()}
                    </span>
                    <span className="tl-type">{ev.type}</span>
                    <span className="tl-meta">
                      ct={ev.currentTime}s rs={ev.readyState} ns={ev.networkState}
                    </span>
                    <div className="tl-detail">{ev.detail}</div>
                  </div>
                ))
              )}
            </div>
          )}
        </section>
      </div>
    </aside>
  )
}
