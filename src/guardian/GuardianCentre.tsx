// SPDX-License-Identifier: MIT OR Apache-2.0
// Copyright (c) 2026 GROGU STUDIOS

import { useEffect, useState } from 'react'
import {
  AlertTriangle,
  CloudOff,
  Database,
  Download,
  Flag,
  History,
  Info,
  Lock,
  RotateCcw,
  Shield,
  ShieldCheck,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react'
import { formatListeningDuration } from '../core/explorer/listeningIntelligence'
import type { ListeningSessionRecord } from '../core/explorer/types'
import { sanitizeReportNotes } from '../core/guardian/security'
import type {
  AnonymousAnalyticsAggregate,
  ExplorerProfile,
  GuardianConsentState,
  StationReportReason,
  StationReportRecord,
  StorageBackendMode,
} from '../core/guardian/types'
import type { RadioStation } from '../core/types'

type GuardianTab = 'privacy' | 'data' | 'history' | 'report' | 'safety'

interface GuardianCentreProps {
  open: boolean
  initialTab?: GuardianTab
  initialReportStation?: RadioStation | null
  profile: ExplorerProfile | null
  consent: GuardianConsentState
  storageBackend: StorageBackendMode
  storageError: string | null
  history: ListeningSessionRecord[]
  reports: StationReportRecord[]
  analyticsAggregate: AnonymousAnalyticsAggregate | null
  currentStation: RadioStation | null
  onClose: () => void
  onUpdateConsent: (next: Partial<GuardianConsentState>) => Promise<void>
  onExportData: () => Promise<void>
  onDeleteHistoryItem: (sessionId: string) => Promise<void>
  onClearHistory: () => Promise<void>
  onResetAppSettings: () => void
  onDeleteProfile: () => Promise<void>
  onSubmitStationReport: (payload: {
    station: RadioStation
    reason: StationReportReason
    notes: string
    hideLocally: boolean
  }) => Promise<void>
  onDeleteStationReport: (reportId: string) => Promise<void>
}

export function GuardianCentre({
  open,
  initialTab = 'privacy',
  initialReportStation = null,
  profile,
  consent,
  storageBackend,
  storageError,
  history,
  reports,
  analyticsAggregate,
  currentStation,
  onClose,
  onUpdateConsent,
  onExportData,
  onDeleteHistoryItem,
  onClearHistory,
  onResetAppSettings,
  onDeleteProfile,
  onSubmitStationReport,
  onDeleteStationReport,
}: GuardianCentreProps) {
  const [activeTab, setActiveTab] = useState<GuardianTab>(initialTab)
  const [confirmKind, setConfirmKind] = useState<
    'clear-history' | 'reset-sonora' | 'delete-profile' | null
  >(null)
  const [statusMessage, setStatusMessage] = useState<string | null>(null)

  // Report station form state
  const [reportReason, setReportReason] =
    useState<StationReportReason>('malfunctioning')
  const [reportNotes, setReportNotes] = useState('')
  const [hideLocally, setHideLocally] = useState(true)

  useEffect(() => {
    if (open) {
      setActiveTab(initialReportStation ? 'report' : initialTab)
      setConfirmKind(null)
      setStatusMessage(null)
    }
  }, [open, initialTab, initialReportStation])

  if (!open) return null

  const targetStation = initialReportStation ?? currentStation

  const handleReportSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!targetStation) return
    await onSubmitStationReport({
      station: targetStation,
      reason: reportReason,
      notes: sanitizeReportNotes(reportNotes),
      hideLocally,
    })
    setReportNotes('')
    setStatusMessage(
      `Report saved locally for "${targetStation.name}".${hideLocally ? ' Station hidden from local recommendations.' : ''}`,
    )
  }

  return (
    <div
      className="terminal-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="SONORA Guardian Centre"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <section className="explorer-terminal-window guardian-window">
        <header className="holo-window-head">
          <div className="holo-head-meta">
            <span className="holo-code">
              <Shield size={13} aria-hidden="true" />
              GUARDIAN PROTOCOL // HYBRID PRIVACY ARCHITECTURE
            </span>
            <h2>SONORA GUARDIAN CENTRE</h2>
            <p>YOUR PRIVACY. YOUR IDENTITY. YOUR CONTROL.</p>
          </div>
          <button
            type="button"
            className="panel-close-btn"
            onClick={onClose}
            aria-label="Close Guardian Centre"
          >
            <X size={16} />
          </button>
        </header>

        <nav className="explorer-subnav" aria-label="Guardian Centre sections">
          <button
            type="button"
            className={
              activeTab === 'privacy'
                ? 'explorer-tab-btn active'
                : 'explorer-tab-btn'
            }
            onClick={() => setActiveTab('privacy')}
          >
            <ShieldCheck size={14} aria-hidden="true" />
            <span>Privacy & Consent</span>
          </button>
          <button
            type="button"
            className={
              activeTab === 'data'
                ? 'explorer-tab-btn active'
                : 'explorer-tab-btn'
            }
            onClick={() => setActiveTab('data')}
          >
            <Database size={14} aria-hidden="true" />
            <span>Explorer Data & Export</span>
          </button>
          <button
            type="button"
            className={
              activeTab === 'history'
                ? 'explorer-tab-btn active'
                : 'explorer-tab-btn'
            }
            onClick={() => setActiveTab('history')}
          >
            <History size={14} aria-hidden="true" />
            <span>Listening History ({history.length})</span>
          </button>
          <button
            type="button"
            className={
              activeTab === 'report'
                ? 'explorer-tab-btn active'
                : 'explorer-tab-btn'
            }
            onClick={() => setActiveTab('report')}
          >
            <Flag size={14} aria-hidden="true" />
            <span>Report a Station</span>
          </button>
          <button
            type="button"
            className={
              activeTab === 'safety'
                ? 'explorer-tab-btn active'
                : 'explorer-tab-btn'
            }
            onClick={() => setActiveTab('safety')}
          >
            <Info size={14} aria-hidden="true" />
            <span>Safety Information</span>
          </button>
        </nav>

        <div className="holo-window-body guardian-body">
          {statusMessage && (
            <div className="guardian-status-toast" role="status">
              <ShieldCheck size={14} aria-hidden="true" />
              <span>{statusMessage}</span>
            </div>
          )}

          {activeTab === 'privacy' && (
            <div className="guardian-stack">
              <article className="guardian-card highlight">
                <div className="guardian-card-head">
                  <div>
                    <span className="mono guardian-eyebrow">PRIVACY SETTINGS</span>
                    <h3>Hybrid Privacy Architecture — Local by Default</h3>
                  </div>
                  <span className="guardian-pill green mono">LOCAL FIRST</span>
                </div>
                <p>
                  Your Explorer callsign, Explorer ID, avatar, listening history,
                  preferences, and achievements stay on your device inside browser
                  IndexedDB. No account is required, and no personal listening
                  profile is transmitted externally.
                </p>
                <p className="guardian-honest-note">
                  <strong>Transparency note:</strong> Browser-local storage
                  (IndexedDB and localStorage) is not encrypted at rest. Avoid
                  entering real names, passwords, or sensitive personal data.
                </p>
              </article>

              {/* Personalisation Toggle */}
              <article className="guardian-card">
                <div className="guardian-toggle-row">
                  <div>
                    <span className="mono guardian-eyebrow">
                      <Sparkles size={11} aria-hidden="true" /> PERSONALISATION
                    </span>
                    <h3>Local Listening Intelligence Recommendations</h3>
                    <p>
                      Computes explainable station suggestions entirely on your
                      device using verified genres and explored regions.
                    </p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={consent.personalisationEnabled}
                    className={
                      consent.personalisationEnabled
                        ? 'guardian-switch on'
                        : 'guardian-switch'
                    }
                    onClick={async () => {
                      await onUpdateConsent({
                        personalisationEnabled: !consent.personalisationEnabled,
                      })
                      setStatusMessage(
                        !consent.personalisationEnabled
                          ? 'Local listening recommendations enabled.'
                          : 'Local listening recommendations paused.',
                      )
                    }}
                  >
                    <span>{consent.personalisationEnabled ? 'ON' : 'OFF'}</span>
                  </button>
                </div>
              </article>

              {/* Analytics Consent (Disabled by Default) */}
              <article className="guardian-card">
                <div className="guardian-toggle-row">
                  <div>
                    <span className="mono guardian-eyebrow">
                      ANALYTICS CONSENT (OPT-IN ONLY)
                    </span>
                    <h3>Optional Anonymous Aggregated Usage Statistics</h3>
                    <p>
                      Disabled by default. When enabled, SONORA records only
                      non-personal aggregated counters (session count, 3D vs 2D
                      view counts, playback starts/failures, and SONORA-01 visits).
                    </p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={consent.analyticsConsent}
                    className={
                      consent.analyticsConsent
                        ? 'guardian-switch on'
                        : 'guardian-switch'
                    }
                    onClick={async () => {
                      const next = !consent.analyticsConsent
                      await onUpdateConsent({
                        analyticsConsent: next,
                        analyticsConsentUpdatedAt: Date.now(),
                      })
                      setStatusMessage(
                        next
                          ? 'Opt-in anonymous aggregate counters enabled locally.'
                          : 'Analytics consent withdrawn and local aggregate buffer erased.',
                      )
                    }}
                  >
                    <span>{consent.analyticsConsent ? 'OPTED IN' : 'DISABLED'}</span>
                  </button>
                </div>

                <div className="guardian-disclosure-grid">
                  <div>
                    <strong className="mono">WHAT IS COLLECTED</strong>
                    <p>
                      Only aggregated totals (sessions, 3D/2D mode, playback
                      starts/failures). Never Explorer names, Explorer IDs, or
                      individual station histories.
                    </p>
                  </div>
                  <div>
                    <strong className="mono">WHY & RETENTION</strong>
                    <p>
                      Helps measure stream stability and renderer usage. In this
                      local build, counters stay in a local inspection buffer and
                      are wiped immediately when you withdraw consent.
                    </p>
                  </div>
                </div>

                {consent.analyticsConsent && analyticsAggregate && (
                  <div className="analytics-buffer-preview mono">
                    <span>LOCAL BUFFER:</span>
                    <span>SESSIONS {analyticsAggregate.sessionCount}</span>
                    <span>PLAYS {analyticsAggregate.playbackStarts}</span>
                    <span>FAILS {analyticsAggregate.playbackFailures}</span>
                    <span>ORBITAL {analyticsAggregate.satelliteVisits}</span>
                  </div>
                )}
              </article>

              {/* Cloud Synchronisation (Honestly Not Implemented) */}
              <article className="guardian-card muted">
                <div className="guardian-toggle-row">
                  <div>
                    <span className="mono guardian-eyebrow">
                      <CloudOff size={11} aria-hidden="true" /> CLOUD SYNCHRONISATION
                    </span>
                    <h3>Optional Multi-Device Cloud Sync</h3>
                    <p>
                      Not implemented in this local SONORA 3.0 release. The
                      Guardian storage layer reserves a clean opt-in provider
                      boundary for future secure infrastructure—SONORA stays
                      100% functional offline and locally without it.
                    </p>
                  </div>
                  <span className="guardian-pill muted mono">NOT AVAILABLE</span>
                </div>
              </article>
            </div>
          )}

          {activeTab === 'data' && (
            <div className="guardian-stack">
              <article className="guardian-card">
                <div className="guardian-card-head">
                  <div>
                    <span className="mono guardian-eyebrow">EXPLORER DATA</span>
                    <h3>Locally Stored Explorer Profile</h3>
                  </div>
                  <span className="guardian-pill cyan mono">
                    {storageBackend === 'indexeddb'
                      ? 'INDEXEDDB ACTIVE'
                      : 'MEMORY FALLBACK'}
                  </span>
                </div>
                {storageError && (
                  <p className="guardian-warn-text">
                    <AlertTriangle size={13} aria-hidden="true" /> {storageError}
                  </p>
                )}
                {profile ? (
                  <div className="id-telemetry-grid mono">
                    <div>
                      <label>EXPLORER CALLSIGN</label>
                      <strong>{profile.name}</strong>
                    </div>
                    <div>
                      <label>EXPLORER ID</label>
                      <strong>{profile.id}</strong>
                    </div>
                    <div>
                      <label>AVATAR ID</label>
                      <strong>{profile.avatarId}</strong>
                    </div>
                    <div>
                      <label>HISTORY ENTRIES</label>
                      <strong>{history.length} verified sessions</strong>
                    </div>
                  </div>
                ) : (
                  <p>No active Explorer profile is currently stored on this device.</p>
                )}
              </article>

              <article className="guardian-card">
                <div className="guardian-card-head">
                  <div>
                    <span className="mono guardian-eyebrow">DATA EXPORT</span>
                    <h3>Download Personal Explorer Archive</h3>
                  </div>
                </div>
                <p>
                  Export your Explorer profile, consent settings, verified
                  listening history, listening intelligence signals, achievements,
                  and local station reports as a readable JSON file.
                </p>
                <div className="guardian-btn-row">
                  <button
                    type="button"
                    className="primary-tune-btn"
                    onClick={async () => {
                      await onExportData()
                      setStatusMessage('Explorer data exported as JSON.')
                    }}
                  >
                    <Download size={14} aria-hidden="true" />
                    <span>Download Explorer Data (.json)</span>
                  </button>
                </div>
              </article>

              <article className="guardian-card danger-zone">
                <span className="mono guardian-eyebrow danger">
                  RESET & DELETION CONTROLS
                </span>
                <h3>Reset SONORA or Permanently Delete Explorer Profile</h3>
                <p>
                  Resetting SONORA restores display, volume, and globe settings
                  while keeping your Explorer profile. Deleting your Explorer
                  profile permanently erases your local profile, history,
                  intelligence state, achievements, and reports.
                </p>

                {confirmKind ? (
                  <div className="destructive-confirm-bar" role="alertdialog">
                    <span>
                      {confirmKind === 'reset-sonora'
                        ? 'Restore all local SONORA application settings to defaults?'
                        : 'Permanently delete your Explorer profile and all local IndexedDB Explorer data? This cannot be undone.'}
                    </span>
                    <div className="destructive-confirm-actions">
                      <button
                        type="button"
                        className="chip-btn danger"
                        onClick={async () => {
                          const k = confirmKind
                          setConfirmKind(null)
                          if (k === 'reset-sonora') {
                            onResetAppSettings()
                            setStatusMessage(
                              'Local SONORA settings restored to defaults.',
                            )
                          } else {
                            await onDeleteProfile()
                          }
                        }}
                      >
                        Confirm Action
                      </button>
                      <button
                        type="button"
                        className="chip-btn"
                        onClick={() => setConfirmKind(null)}
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="guardian-btn-row">
                    <button
                      type="button"
                      className="chip-btn"
                      onClick={() => setConfirmKind('reset-sonora')}
                    >
                      <RotateCcw size={13} aria-hidden="true" />
                      <span>Reset SONORA Settings</span>
                    </button>
                    <button
                      type="button"
                      className="chip-btn danger"
                      onClick={() => setConfirmKind('delete-profile')}
                    >
                      <Trash2 size={13} aria-hidden="true" />
                      <span>Delete Explorer Profile</span>
                    </button>
                  </div>
                )}
              </article>
            </div>
          )}

          {activeTab === 'history' && (
            <div className="guardian-stack">
              <div className="section-banner-row">
                <div>
                  <span className="mono section-eyebrow">LISTENING HISTORY</span>
                  <p className="section-caption">
                    Only verified audio playback sessions are logged here. Delete individual records or clear all history anytime.
                  </p>
                </div>
                {history.length > 0 && confirmKind !== 'clear-history' && (
                  <button
                    type="button"
                    className="chip-btn danger"
                    onClick={() => setConfirmKind('clear-history')}
                  >
                    <Trash2 size={12} aria-hidden="true" />
                    <span>Clear All History</span>
                  </button>
                )}
              </div>

              {confirmKind === 'clear-history' && (
                <div className="destructive-confirm-bar" role="alertdialog">
                  <span>
                    Permanently clear all {history.length} listening history entries and reset listening intelligence?
                  </span>
                  <div className="destructive-confirm-actions">
                    <button
                      type="button"
                      className="chip-btn danger"
                      onClick={async () => {
                        setConfirmKind(null)
                        await onClearHistory()
                        setStatusMessage('Listening history permanently cleared.')
                      }}
                    >
                      Confirm Clear
                    </button>
                    <button
                      type="button"
                      className="chip-btn"
                      onClick={() => setConfirmKind(null)}
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}

              {history.length === 0 ? (
                <div className="guardian-card">
                  <p className="journey-empty">
                    No verified listening sessions stored in IndexedDB yet.
                  </p>
                </div>
              ) : (
                <div className="history-table-list">
                  {history.slice(0, 80).map((entry) => (
                    <div key={entry.id} className="history-entry-row">
                      <div className="history-entry-meta">
                        <strong>{entry.stationName}</strong>
                        <small className="mono">
                          {entry.city
                            ? `${entry.city}, ${entry.country}`
                            : entry.country}{' '}
                          · {formatListeningDuration(entry.verifiedDurationSec)} ·{' '}
                          {new Date(entry.startedAt).toLocaleString()}
                        </small>
                      </div>
                      <button
                        type="button"
                        className="icon-inline-btn"
                        onClick={() => void onDeleteHistoryItem(entry.id)}
                        aria-label={`Delete ${entry.stationName} session`}
                        title="Delete session"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === 'report' && (
            <div className="guardian-stack">
              <article className="guardian-card">
                <span className="mono guardian-eyebrow">REPORT A STATION</span>
                <h3>Flag Suspicious, Inappropriate, or Broken Broadcasts</h3>
                <p>
                  Reports are stored locally on your device so you can keep
                  troublesome stations out of your recommendations and export
                  audit logs. No personal Explorer information is sent to any
                  broadcaster.
                </p>

                {targetStation ? (
                  <form
                    className="report-form"
                    onSubmit={(e) => void handleReportSubmit(e)}
                  >
                    <div className="report-target-pill">
                      <strong>{targetStation.name}</strong>
                      <span className="mono">
                        {targetStation.country} · {targetStation.codec || 'AUDIO'}
                      </span>
                    </div>

                    <label className="report-label">
                      <span className="mono">ISSUE CATEGORY</span>
                      <select
                        value={reportReason}
                        onChange={(e) =>
                          setReportReason(e.target.value as StationReportReason)
                        }
                      >
                        <option value="malfunctioning">
                          Malfunctioning or silent stream
                        </option>
                        <option value="suspicious_url">
                          Suspicious stream URL or metadata
                        </option>
                        <option value="inappropriate">
                          Inappropriate or harmful broadcast content
                        </option>
                        <option value="mislabelled_location">
                          Mislabelled geographic location
                        </option>
                        <option value="other">Other safety concern</option>
                      </select>
                    </label>

                    <label className="report-label">
                      <span className="mono">NOTES (OPTIONAL, SANITISED)</span>
                      <textarea
                        value={reportNotes}
                        onChange={(e) => setReportNotes(e.target.value)}
                        rows={3}
                        maxLength={400}
                        placeholder="Describe what happened (avoid personal information)…"
                      />
                    </label>

                    <label className="report-checkbox">
                      <input
                        type="checkbox"
                        checked={hideLocally}
                        onChange={(e) => setHideLocally(e.target.checked)}
                      />
                      <span>
                        Exclude this station from my local personalised recommendations
                      </span>
                    </label>

                    <button type="submit" className="primary-tune-btn">
                      <Flag size={14} aria-hidden="true" />
                      <span>Save Local Station Report</span>
                    </button>
                  </form>
                ) : (
                  <p className="journey-empty">
                    Select or tune into a station on Earth first, or tap the flag
                    icon on any Station Panel to report it directly.
                  </p>
                )}
              </article>

              {reports.length > 0 && (
                <article className="guardian-card">
                  <span className="mono guardian-eyebrow">
                    STORED LOCAL REPORTS ({reports.length})
                  </span>
                  <div className="history-table-list">
                    {reports.map((rep) => (
                      <div key={rep.id} className="history-entry-row">
                        <div className="history-entry-meta">
                          <strong>{rep.stationName}</strong>
                          <small className="mono">
                            {rep.reason.toUpperCase()} · {rep.country} ·{' '}
                            {new Date(rep.reportedAt).toLocaleDateString()}
                          </small>
                          {rep.notes && <p className="report-note-text">{rep.notes}</p>}
                        </div>
                        <button
                          type="button"
                          className="icon-inline-btn"
                          onClick={() => void onDeleteStationReport(rep.id)}
                          aria-label={`Delete report for ${rep.stationName}`}
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    ))}
                  </div>
                </article>
              )}
            </div>
          )}

          {activeTab === 'safety' && (
            <div className="guardian-stack">
              <article className="guardian-card">
                <span className="mono guardian-eyebrow">
                  <Lock size={11} aria-hidden="true" /> SAFETY INFORMATION
                </span>
                <h3>How SONORA Guardian Protocol Protects Explorers</h3>
                <ul className="safety-bullets">
                  <li>
                    <strong>Untrusted External Content Sanitisation:</strong> All
                    external Radio Browser directory fields (station names,
                    countries, tags, homepages, favicons) are stripped of HTML,
                    control characters, and Unicode spoofing characters before
                    rendering.
                  </li>
                  <li>
                    <strong>Strict Stream URL Validation:</strong> Only public
                    <code>https://</code> (and validated <code>http://</code>{' '}
                    streams when allowed) are accepted. Dangerous schemes
                    (<code>javascript:</code>, <code>data:</code>,{' '}
                    <code>file:</code>, <code>vbscript:</code>), embedded URL
                    credentials, and loopback/private network targets are blocked.
                  </li>
                  <li>
                    <strong>Zero Unnecessary Browser Permissions:</strong> SONORA
                    never requests microphone, camera, or GPS geolocation
                    permissions. No background recording, no hidden tracking, no
                    pop-ups.
                  </li>
                  <li>
                    <strong>No Broadcaster Leakage:</strong> External broadcaster
                    links open with <code>rel="noopener noreferrer"</code> and{' '}
                    <code>referrerPolicy="no-referrer"</code>. Your Explorer
                    callsign and Explorer ID are never sent to broadcasters.
                  </li>
                </ul>
              </article>

              <article className="guardian-card">
                <span className="mono guardian-eyebrow">PRIVACY ARCHITECTURE MAP</span>
                <div className="privacy-matrix-wrap">
                  <table className="privacy-matrix">
                    <thead>
                      <tr>
                        <th>Data</th>
                        <th>Storage</th>
                        <th>External Access</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr>
                        <td>Explorer callsign, ID & avatar</td>
                        <td>Browser IndexedDB</td>
                        <td>None</td>
                      </tr>
                      <tr>
                        <td>Listening history, intelligence & achievements</td>
                        <td>Browser IndexedDB</td>
                        <td>None</td>
                      </tr>
                      <tr>
                        <td>Application settings & favourites</td>
                        <td>Browser localStorage</td>
                        <td>None</td>
                      </tr>
                      <tr>
                        <td>Radio directory metadata</td>
                        <td>Public Radio Browser API</td>
                        <td>Read-only HTTPS lookup</td>
                      </tr>
                      <tr>
                        <td>Anonymous usage aggregates</td>
                        <td>Local opt-in buffer (disabled by default)</td>
                        <td>Opt-in only (no remote endpoint in local build)</td>
                      </tr>
                      <tr>
                        <td>Cloud synchronisation</td>
                        <td>Not implemented</td>
                        <td>Disabled (requires future secure backend)</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </article>
            </div>
          )}
        </div>
      </section>
    </div>
  )
}
