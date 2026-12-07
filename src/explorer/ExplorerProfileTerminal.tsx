// SPDX-License-Identifier: MIT OR Apache-2.0
// Copyright (c) 2026 GROGU STUDIOS

import { useMemo, useState } from 'react'
import {
  Award,
  Check,
  Clock,
  Compass,
  Download,
  Edit3,
  Globe2,
  Heart,
  Play,
  Radio,
  RotateCcw,
  Shield,
  Sparkles,
  Trash2,
  UserCheck,
  X,
} from 'lucide-react'
import { getAvatarById } from '../core/avatars/catalog'
import { formatListeningDuration } from '../core/explorer/listeningIntelligence'
import {
  ALL_CONTINENTS,
  type ListeningRecommendation,
  type ListeningSummarySnapshot,
} from '../core/explorer/types'
import { validateExplorerName } from '../core/guardian/security'
import type {
  ExplorerProfile,
  GuardianConsentState,
  StorageBackendMode,
} from '../core/guardian/types'
import type { RadioStation } from '../core/types'
import { AvatarChamber } from './AvatarChamber'

interface ExplorerProfileTerminalProps {
  open: boolean
  profile: ExplorerProfile | null
  summary: ListeningSummarySnapshot
  favourites: RadioStation[]
  recommendations: { headline: string | null; items: ListeningRecommendation[] }
  consent: GuardianConsentState
  storageBackend: StorageBackendMode
  onClose: () => void
  onUpdateName: (newName: string) => Promise<void>
  onUpdateAvatar: (newAvatarId: string) => Promise<void>
  onSelectStation: (station: RadioStation) => void
  onResetHistory: () => Promise<void>
  onExportData: () => Promise<void>
  onDeleteProfile: () => Promise<void>
  onOpenGuardian: () => void
}

function formatDate(ts: number): string {
  try {
    return new Date(ts).toLocaleDateString(undefined, {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    })
  } catch {
    return 'Unknown'
  }
}

export function ExplorerProfileTerminal({
  open,
  profile,
  summary,
  favourites,
  recommendations,
  consent,
  storageBackend,
  onClose,
  onUpdateName,
  onUpdateAvatar,
  onSelectStation,
  onResetHistory,
  onExportData,
  onDeleteProfile,
  onOpenGuardian,
}: ExplorerProfileTerminalProps) {
  const [activeTab, setActiveTab] = useState<
    'overview' | 'achievements' | 'avatar'
  >('overview')
  const [editingName, setEditingName] = useState(false)
  const [draftName, setDraftName] = useState('')
  const [nameError, setNameError] = useState<string | null>(null)
  const [confirmAction, setConfirmAction] = useState<
    'reset-history' | 'delete-profile' | null
  >(null)

  const avatar = useMemo(
    () => getAvatarById(profile?.avatarId),
    [profile?.avatarId],
  )

  if (!open || !profile) return null

  const { state, personality, achievements, topGenres, topStations } = summary
  const uniqueStationsCount = Object.keys(state.stationStats).length
  const maxHourSec = Math.max(1, ...state.hourlyDistribution)
  const maxGenreScore = Math.max(1, topGenres[0]?.score ?? 1)
  const unlockedCount = achievements.filter((a) => a.unlocked).length

  const startEditName = () => {
    setDraftName(profile.name)
    setNameError(null)
    setEditingName(true)
  }

  const commitName = async () => {
    const check = validateExplorerName(draftName)
    if (!check.valid) {
      setNameError(check.error ?? 'Invalid callsign.')
      return
    }
    await onUpdateName(check.sanitized)
    setEditingName(false)
    setNameError(null)
  }

  return (
    <div
      className="terminal-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Explorer Profile Terminal"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <section className="explorer-terminal-window">
        <header className="holo-window-head">
          <div className="holo-head-meta">
            <span className="holo-code">
              <UserCheck size={13} aria-hidden="true" />
              EXPLORER IDENTIFICATION // PERSONAL SPACECRAFT TERMINAL
            </span>
            <h2>EXPLORER {profile.name.toUpperCase()}</h2>
            <p>
              EXPLORER ID: {profile.id} · STATUS: ACTIVE EXPLORER · MEMBER SINCE:{' '}
              {formatDate(profile.createdAt).toUpperCase()}
            </p>
          </div>
          <div className="terminal-head-actions">
            <button
              type="button"
              className="chip-btn"
              onClick={() => {
                onClose()
                onOpenGuardian()
              }}
            >
              <Shield size={13} aria-hidden="true" />
              <span>Guardian Centre</span>
            </button>
            <button
              type="button"
              className="panel-close-btn"
              onClick={onClose}
              aria-label="Close Explorer Profile Terminal"
            >
              <X size={16} />
            </button>
          </div>
        </header>

        {/* Sub-Navigation Tabs */}
        <nav className="explorer-subnav" aria-label="Explorer terminal sections">
          <button
            type="button"
            className={
              activeTab === 'overview'
                ? 'explorer-tab-btn active'
                : 'explorer-tab-btn'
            }
            onClick={() => setActiveTab('overview')}
          >
            <Compass size={14} aria-hidden="true" />
            <span>Identification & Telemetry</span>
          </button>
          <button
            type="button"
            className={
              activeTab === 'achievements'
                ? 'explorer-tab-btn active'
                : 'explorer-tab-btn'
            }
            onClick={() => setActiveTab('achievements')}
          >
            <Award size={14} aria-hidden="true" />
            <span>
              Missions & Achievements ({unlockedCount}/{achievements.length})
            </span>
          </button>
          <button
            type="button"
            className={
              activeTab === 'avatar'
                ? 'explorer-tab-btn active'
                : 'explorer-tab-btn'
            }
            onClick={() => setActiveTab('avatar')}
          >
            <Sparkles size={14} aria-hidden="true" />
            <span>Avatar Chamber (100)</span>
          </button>
        </nav>

        <div className="holo-window-body explorer-terminal-body">
          {activeTab === 'avatar' ? (
            <AvatarChamber
              selectedAvatarId={profile.avatarId}
              confirmLabel="UPDATE EXPLORER AVATAR"
              onSelect={async (picked) => {
                await onUpdateAvatar(picked.id)
                setActiveTab('overview')
              }}
              onCancel={() => setActiveTab('overview')}
            />
          ) : activeTab === 'achievements' ? (
            <div className="achievements-view">
              <div className="section-banner-row">
                <div>
                  <span className="mono section-eyebrow">
                    EXPLORER MISSIONS & ACHIEVEMENTS
                  </span>
                  <p className="section-caption">
                    Progress updates strictly from verified live radio playback. Failed or silent streams never count.
                  </p>
                </div>
                <span className="mono achievement-summary-pill">
                  {unlockedCount} / {achievements.length} UNLOCKED
                </span>
              </div>

              <div className="achievements-grid">
                {achievements.map((ach) => {
                  const pct = Math.min(
                    100,
                    Math.round((ach.progress / Math.max(1, ach.target)) * 100),
                  )
                  const progressLabel =
                    ach.id === 'deep_space_listener'
                      ? `${(ach.progress / 3600).toFixed(1)}h / 100h`
                      : `${ach.progress} / ${ach.target} ${ach.unit}`

                  return (
                    <article
                      key={ach.id}
                      className={
                        ach.unlocked
                          ? 'achievement-card unlocked'
                          : 'achievement-card'
                      }
                    >
                      <div className="achievement-card-top">
                        <span className="achievement-medal" aria-hidden="true">
                          <Award size={18} />
                        </span>
                        <div>
                          <h3>{ach.title}</h3>
                          <span className="mono achievement-status-tag">
                            {ach.unlocked && ach.unlockedAt
                              ? `UNLOCKED · ${formatDate(ach.unlockedAt).toUpperCase()}`
                              : 'IN PROGRESS'}
                          </span>
                        </div>
                      </div>
                      <p>{ach.description}</p>
                      <div className="achievement-bar-wrap">
                        <div className="achievement-bar-track">
                          <div
                            className="achievement-bar-fill"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <span className="mono achievement-bar-label">
                          {progressLabel} ({pct}%)
                        </span>
                      </div>
                    </article>
                  )
                })}
              </div>
            </div>
          ) : (
            <div className="explorer-overview-layout">
              {/* Identity Hero Card */}
              <div className="explorer-id-card">
                <div className="explorer-id-avatar-col">
                  <div className="explorer-id-avatar-frame">
                    <img
                      src={avatar.assetPath}
                      alt={`${avatar.name} — ${avatar.designation}`}
                      width={116}
                      height={116}
                    />
                  </div>
                  <button
                    type="button"
                    className="chip-btn"
                    onClick={() => setActiveTab('avatar')}
                  >
                    <Sparkles size={12} aria-hidden="true" />
                    <span>Change Avatar</span>
                  </button>
                </div>

                <div className="explorer-id-details">
                  <span className="mono id-card-eyebrow">
                    EXPLORER IDENTIFICATION
                  </span>

                  {editingName ? (
                    <div className="inline-name-editor">
                      <input
                        type="text"
                        value={draftName}
                        onChange={(e) => {
                          setDraftName(e.target.value)
                          setNameError(null)
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') void commitName()
                          if (e.key === 'Escape') setEditingName(false)
                        }}
                        maxLength={24}
                        aria-label="Edit Explorer callsign"
                        autoFocus
                      />
                      <button
                        type="button"
                        className="chip-btn active"
                        onClick={() => void commitName()}
                      >
                        <Check size={13} /> Save
                      </button>
                      <button
                        type="button"
                        className="chip-btn"
                        onClick={() => setEditingName(false)}
                      >
                        Cancel
                      </button>
                      {nameError && (
                        <span className="inline-error">{nameError}</span>
                      )}
                    </div>
                  ) : (
                    <div className="id-name-row">
                      <h3>EXPLORER {profile.name.toUpperCase()}</h3>
                      <button
                        type="button"
                        className="icon-inline-btn"
                        onClick={startEditName}
                        title="Edit Explorer callsign"
                        aria-label="Edit Explorer callsign"
                      >
                        <Edit3 size={14} />
                      </button>
                    </div>
                  )}

                  <div className="id-telemetry-grid mono">
                    <div>
                      <label>EXPLORER ID</label>
                      <strong>{profile.id}</strong>
                    </div>
                    <div>
                      <label>STATUS</label>
                      <strong className="green-text">ACTIVE EXPLORER</strong>
                    </div>
                    <div>
                      <label>MEMBER SINCE</label>
                      <strong>{formatDate(profile.createdAt)}</strong>
                    </div>
                    <div>
                      <label>AVATAR</label>
                      <strong>
                        {avatar.name} · {avatar.categoryLabel}
                      </strong>
                    </div>
                  </div>
                </div>

                {/* Listening Personality Card */}
                <div className="personality-panel">
                  <span className="mono personality-eyebrow">
                    LISTENING PERSONALITY
                  </span>
                  {personality ? (
                    <>
                      <strong className="personality-title">
                        {personality.title}
                      </strong>
                      <em className="personality-sub">{personality.subtitle}</em>
                      <p className="personality-evidence">
                        {personality.evidence}
                      </p>
                    </>
                  ) : (
                    <>
                      <strong className="personality-title muted">
                        CALIBRATING SIGNAL PROFILE
                      </strong>
                      <p className="personality-evidence">
                        Listen to verified live broadcasts for at least 30 seconds to reveal your observable listening identity.
                      </p>
                    </>
                  )}
                </div>
              </div>

              {/* Core Exploration Statistics */}
              <div className="explorer-stats-strip">
                <div className="stat-metric-tile">
                  <span className="mono stat-label">
                    <Clock size={11} aria-hidden="true" />
                    VERIFIED LISTENING TIME
                  </span>
                  <strong>
                    {formatListeningDuration(state.totalVerifiedSec)}
                  </strong>
                  <small>
                    {summary.isCurrentlyVerifying
                      ? 'Live audio verified now'
                      : 'Failed streams excluded'}
                  </small>
                </div>

                <div className="stat-metric-tile">
                  <span className="mono stat-label">
                    <Radio size={11} aria-hidden="true" />
                    STATIONS DISCOVERED
                  </span>
                  <strong>{uniqueStationsCount}</strong>
                  <small>{state.totalVerifiedSessions} verified sessions</small>
                </div>

                <div className="stat-metric-tile">
                  <span className="mono stat-label">
                    <Globe2 size={11} aria-hidden="true" />
                    COUNTRIES EXPLORED
                  </span>
                  <strong>{state.countriesExplored.length}</strong>
                  <small>{state.continentsExplored.length} / 7 continents</small>
                </div>

                <div className="stat-metric-tile">
                  <span className="mono stat-label">
                    <Heart size={11} aria-hidden="true" />
                    FAVOURITE SIGNALS
                  </span>
                  <strong>{favourites.length}</strong>
                  <small>
                    {unlockedCount} / {achievements.length} achievements
                  </small>
                </div>
              </div>

              {/* Visual Journey Telemetry */}
              <div className="explorer-visual-grid">
                <div className="journey-card">
                  <span className="mono journey-card-title">
                    PLANETARY COVERAGE · 7 CONTINENTS
                  </span>
                  <div className="continent-chips">
                    {ALL_CONTINENTS.map((c) => {
                      const reached = state.continentsExplored.includes(c.id)
                      return (
                        <span
                          key={c.id}
                          className={
                            reached
                              ? 'continent-chip reached'
                              : 'continent-chip'
                          }
                        >
                          <i className="continent-dot" aria-hidden="true" />
                          {c.label}
                        </span>
                      )
                    })}
                  </div>

                  <span className="mono journey-card-title spaced">
                    24-HOUR LISTENING RHYTHM (LOCAL TIME)
                  </span>
                  <div
                    className="hourly-rhythm-bars"
                    aria-label="Hourly verified listening distribution"
                  >
                    {state.hourlyDistribution.map((sec, hour) => {
                      const pct = sec > 0 ? Math.max(10, Math.round((sec / maxHourSec) * 100)) : 4
                      const isNight = hour >= 22 || hour < 5
                      return (
                        <div
                          key={hour}
                          className="rhythm-bar-col"
                          title={`${String(hour).padStart(2, '0')}:00 — ${formatListeningDuration(sec)}`}
                        >
                          <div
                            className={
                              sec > 0
                                ? isNight
                                  ? 'rhythm-bar night active'
                                  : 'rhythm-bar active'
                                : 'rhythm-bar'
                            }
                            style={{ height: `${pct}%` }}
                          />
                        </div>
                      )
                    })}
                  </div>
                  <div className="hourly-axis mono">
                    <span>00h</span>
                    <span>06h</span>
                    <span>12h</span>
                    <span>18h</span>
                    <span>23h</span>
                  </div>
                </div>

                <div className="journey-card">
                  <span className="mono journey-card-title">
                    FAVOURITE GENRES & FREQUENCIES
                  </span>
                  {topGenres.length > 0 ? (
                    <div className="genre-bars-list">
                      {topGenres.map((g) => (
                        <div key={g.genre} className="genre-bar-row">
                          <span className="mono">#{g.genre}</span>
                          <div className="genre-bar-track">
                            <div
                              className="genre-bar-fill"
                              style={{
                                width: `${Math.max(12, Math.round((g.score / maxGenreScore) * 100))}%`,
                              }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="journey-empty">
                      Tune into stations or save favourites to map your genre spectrum.
                    </p>
                  )}

                  <span className="mono journey-card-title spaced">
                    RECENTLY EXPLORED DESTINATIONS
                  </span>
                  {state.recentDestinations.length > 0 ? (
                    <div className="destination-chips">
                      {state.recentDestinations.slice(0, 6).map((d, i) => (
                        <span key={`${d.country}-${i}`} className="dest-chip">
                          {d.city ? `${d.city}, ${d.country}` : d.country}
                        </span>
                      ))}
                    </div>
                  ) : (
                    <p className="journey-empty">
                      No verified destinations logged yet.
                    </p>
                  )}
                </div>
              </div>

              {/* Personalised Frequency Recommendations */}
              <div className="journey-card recommendations-card">
                <div className="rec-header-row">
                  <span className="mono journey-card-title">
                    <Sparkles size={12} aria-hidden="true" />
                    SONORA LISTENING INTELLIGENCE · RECOMMENDED FREQUENCIES
                  </span>
                  <span className="mono rec-mode-tag">
                    {consent.personalisationEnabled
                      ? 'LOCAL INTELLIGENCE ACTIVE'
                      : 'PAUSED IN GUARDIAN CENTRE'}
                  </span>
                </div>

                {!consent.personalisationEnabled ? (
                  <p className="journey-empty">
                    Personalised recommendations are disabled in your Guardian Centre settings.
                  </p>
                ) : recommendations.items.length > 0 ? (
                  <>
                    {recommendations.headline && (
                      <p className="rec-headline">“{recommendations.headline}”</p>
                    )}
                    <div className="rec-grid">
                      {recommendations.items.map((rec) => (
                        <div key={rec.station.id} className="rec-station-card">
                          <div className="rec-station-info">
                            <strong>{rec.station.name}</strong>
                            <small className="mono">
                              {rec.station.city
                                ? `${rec.station.city}, ${rec.station.country}`
                                : rec.station.country}
                            </small>
                            <p>{rec.reason}</p>
                          </div>
                          <button
                            type="button"
                            className="chip-btn active"
                            onClick={() => {
                              onSelectStation(rec.station)
                              onClose()
                            }}
                          >
                            <Play size={12} /> Tune
                          </button>
                        </div>
                      ))}
                    </div>
                  </>
                ) : (
                  <p className="journey-empty">
                    Explore a few broadcasts or favourite stations to unlock explainable local frequency recommendations.
                  </p>
                )}
              </div>

              {/* Top Stations & Favourites */}
              {(topStations.length > 0 || favourites.length > 0) && (
                <div className="explorer-visual-grid">
                  <div className="journey-card">
                    <span className="mono journey-card-title">
                      MOST LISTENED STATIONS
                    </span>
                    {topStations.length > 0 ? (
                      <ul className="compact-stat-list">
                        {topStations.map((st) => (
                          <li key={st.stationId}>
                            <span>
                              <strong>{st.name}</strong> · {st.country}
                            </span>
                            <em className="mono">
                              {formatListeningDuration(st.verifiedSec)}
                            </em>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="journey-empty">No verified plays yet.</p>
                    )}
                  </div>

                  <div className="journey-card">
                    <span className="mono journey-card-title">
                      FAVOURITE STATIONS
                    </span>
                    {favourites.length > 0 ? (
                      <ul className="compact-stat-list">
                        {favourites.slice(0, 6).map((st) => (
                          <li key={st.id}>
                            <button
                              type="button"
                              className="inline-station-link"
                              onClick={() => {
                                onSelectStation(st)
                                onClose()
                              }}
                            >
                              <strong>{st.name}</strong> · {st.country}
                            </button>
                            <Play size={11} aria-hidden="true" />
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="journey-empty">
                        Tap the heart icon on any station to save it here.
                      </p>
                    )}
                  </div>
                </div>
              )}

              {/* Profile Data Controls with Explicit Confirmations */}
              <div className="profile-controls-footer">
                <div className="mono storage-status-note">
                  LOCAL STORAGE:{' '}
                  {storageBackend === 'indexeddb'
                    ? 'INDEXEDDB (DEVICE-LOCAL)'
                    : 'MEMORY FALLBACK (SESSION-ONLY)'}
                </div>

                {confirmAction ? (
                  <div className="destructive-confirm-bar" role="alertdialog">
                    <span>
                      {confirmAction === 'reset-history'
                        ? 'Reset all listening history, telemetry, and achievement progress?'
                        : 'Permanently delete your Explorer profile and all local Explorer data?'}
                    </span>
                    <div className="destructive-confirm-actions">
                      <button
                        type="button"
                        className="chip-btn danger"
                        onClick={async () => {
                          const act = confirmAction
                          setConfirmAction(null)
                          if (act === 'reset-history') {
                            await onResetHistory()
                          } else {
                            await onDeleteProfile()
                          }
                        }}
                      >
                        Confirm Permanent Action
                      </button>
                      <button
                        type="button"
                        className="chip-btn"
                        onClick={() => setConfirmAction(null)}
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="profile-action-row">
                    <button
                      type="button"
                      className="chip-btn"
                      onClick={() => void onExportData()}
                    >
                      <Download size={13} aria-hidden="true" />
                      <span>Export Explorer Data</span>
                    </button>
                    <button
                      type="button"
                      className="chip-btn"
                      onClick={() => setConfirmAction('reset-history')}
                    >
                      <RotateCcw size={13} aria-hidden="true" />
                      <span>Reset Listening History</span>
                    </button>
                    <button
                      type="button"
                      className="chip-btn danger"
                      onClick={() => setConfirmAction('delete-profile')}
                    >
                      <Trash2 size={13} aria-hidden="true" />
                      <span>Delete Explorer Profile</span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  )
}
