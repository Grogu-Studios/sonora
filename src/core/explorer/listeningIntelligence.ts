// SPDX-License-Identifier: MIT OR Apache-2.0
// Copyright (c) 2026 GROGU STUDIOS

import type {
  AudioRuntimeSnapshot,
  PlaybackState,
  RadioStation,
  StationReliabilityProvider,
} from '../types'
import { detectLocalRegionCode, resolveContinent } from './continentMap'
import type {
  AchievementDefinition,
  AchievementRecord,
  ListeningIntelligenceState,
  ListeningPersonality,
  ListeningRecommendation,
  ListeningSessionRecord,
  ListeningSummarySnapshot,
  PlaybackSignalType,
  SessionOutcome,
} from './types'

export const ACHIEVEMENT_DEFINITIONS: AchievementDefinition[] = [
  {
    id: 'first_contact',
    title: 'FIRST CONTACT',
    description: 'Listen to a verified broadcast from another country.',
    target: 1,
    unit: 'international link',
  },
  {
    id: 'orbital_explorer',
    title: 'ORBITAL EXPLORER',
    description: 'Discover verified radio stations from 10 different countries.',
    target: 10,
    unit: 'countries',
  },
  {
    id: 'night_transmission',
    title: 'NIGHT TRANSMISSION',
    description: 'Listen to verified broadcasts during late-night hours (22:00–05:00).',
    target: 1,
    unit: 'night session',
  },
  {
    id: 'frequency_hunter',
    title: 'FREQUENCY HUNTER',
    description: 'Discover 25 unique radio stations with verified audio.',
    target: 25,
    unit: 'stations',
  },
  {
    id: 'world_citizen',
    title: 'WORLD CITIZEN',
    description: 'Explore verified broadcasts across all seven continents.',
    target: 7,
    unit: 'continents',
  },
  {
    id: 'deep_space_listener',
    title: 'DEEP SPACE LISTENER',
    description: 'Accumulate 100 hours of verified radio listening.',
    target: 360000,
    unit: 'seconds',
  },
]

const QUICK_SKIP_THRESHOLD_SEC = 15
const MIN_VERIFIED_FOR_DISCOVERY_SEC = 3
const MAX_RECENT_SIGNALS = 60

export function createEmptyIntelligenceState(): ListeningIntelligenceState {
  return {
    totalVerifiedSec: 0,
    totalVerifiedSessions: 0,
    longestSessionSec: 0,
    lateNightVerifiedSec: 0,
    quickSkipCount: 0,
    stationStats: {},
    genreScores: {},
    countryVerifiedSec: {},
    countriesExplored: [],
    continentsExplored: [],
    hourlyDistribution: new Array<number>(24).fill(0),
    homeCountryCode: detectLocalRegionCode(),
    recentSignals: [],
    recentDestinations: [],
  }
}

export function createInitialAchievements(): AchievementRecord[] {
  return ACHIEVEMENT_DEFINITIONS.map((def) => ({
    id: def.id,
    title: def.title,
    description: def.description,
    progress: 0,
    target: def.target,
    unit: def.unit,
    unlocked: false,
    unlockedAt: null,
  }))
}

interface ActiveTrackingSession {
  id: string
  station: RadioStation
  startedAt: number
  verifiedSec: number
  wasVerified: boolean
  localHour: number
  lastAudioTime: number
  lastTickAt: number
  discoveryCounted: boolean
}

type SummaryListener = (snapshot: ListeningSummarySnapshot) => void
type SessionCommitCallback = (session: ListeningSessionRecord) => void
type StatePersistCallback = (
  state: ListeningIntelligenceState,
  achievements: AchievementRecord[],
) => void
type AchievementUnlockCallback = (achievement: AchievementRecord) => void

export function isLateNightHour(hour: number): boolean {
  return hour >= 22 || hour < 5
}

/**
 * Framework-independent SONORA 3.0 Listening Intelligence Engine.
 * Tracks strictly verified playback seconds (ignoring failed/connecting/paused/frozen streams),
 * builds explainable offline station recommendations, identifies observable listening personalities,
 * and evaluates accurate achievement progress.
 */
export class ListeningIntelligenceEngine {
  private state: ListeningIntelligenceState
  private achievements: AchievementRecord[]
  private activeSession: ActiveTrackingSession | null = null
  private lastPlaybackStatus: PlaybackState['status'] = 'idle'
  private lastStationId: string | null = null
  private listeners = new Set<SummaryListener>()
  private onSessionCommit?: SessionCommitCallback
  private onPersist?: StatePersistCallback
  private onAchievementUnlocked?: AchievementUnlockCallback
  private persistDirty = false
  private lastPersistAt = 0

  constructor(options?: {
    initialState?: ListeningIntelligenceState | null
    initialAchievements?: AchievementRecord[]
    onSessionCommit?: SessionCommitCallback
    onPersist?: StatePersistCallback
    onAchievementUnlocked?: AchievementUnlockCallback
  }) {
    this.state = options?.initialState
      ? {
          ...createEmptyIntelligenceState(),
          ...options.initialState,
          hourlyDistribution:
            Array.isArray(options.initialState.hourlyDistribution) &&
            options.initialState.hourlyDistribution.length === 24
              ? [...options.initialState.hourlyDistribution]
              : new Array<number>(24).fill(0),
        }
      : createEmptyIntelligenceState()
    this.achievements = this.mergeAchievements(options?.initialAchievements ?? [])
    this.onSessionCommit = options?.onSessionCommit
    this.onPersist = options?.onPersist
    this.onAchievementUnlocked = options?.onAchievementUnlocked
    this.evaluateAchievements(false)
  }

  hydrate(
    state: ListeningIntelligenceState | null,
    achievements: AchievementRecord[],
  ): void {
    this.state = state
      ? {
          ...createEmptyIntelligenceState(),
          ...state,
          hourlyDistribution:
            Array.isArray(state.hourlyDistribution) &&
            state.hourlyDistribution.length === 24
              ? [...state.hourlyDistribution]
              : new Array<number>(24).fill(0),
        }
      : createEmptyIntelligenceState()
    this.achievements = this.mergeAchievements(achievements)
    this.evaluateAchievements(false)
    this.emitSummary()
  }

  resetHistoryAndIntelligence(): void {
    this.activeSession = null
    this.state = createEmptyIntelligenceState()
    this.achievements = createInitialAchievements()
    this.persistDirty = false
    this.onPersist?.(this.cloneState(), [...this.achievements])
    this.emitSummary()
  }

  subscribe(listener: SummaryListener): () => void {
    this.listeners.add(listener)
    listener(this.getSummary())
    return () => {
      this.listeners.delete(listener)
    }
  }

  /**
   * Call whenever PlaybackController emits a new PlaybackState.
   * Cleanly distinguishes selection, connection, verification, interruption, pause, and failure.
   */
  handlePlaybackState(
    playback: PlaybackState,
    audioSnap?: AudioRuntimeSnapshot,
    nowMs = Date.now(),
  ): void {
    const station = playback.station
    const stationId = station?.id ?? null

    // 1. Station switched or cleared
    if (stationId !== this.lastStationId) {
      if (this.activeSession) {
        const outcome: SessionOutcome =
          this.activeSession.wasVerified &&
          this.activeSession.verifiedSec < QUICK_SKIP_THRESHOLD_SEC
            ? 'skipped'
            : 'switched'
        this.finalizeActiveSession(outcome, nowMs)
      }

      this.lastStationId = stationId
      if (station) {
        this.recordSignal('station_selected', station, nowMs)
        this.activeSession = {
          id: `ls-${nowMs}-${Math.random().toString(36).slice(2, 7)}`,
          station,
          startedAt: nowMs,
          verifiedSec: 0,
          wasVerified: false,
          localHour: new Date(nowMs).getHours(),
          lastAudioTime: audioSnap?.currentTime ?? 0,
          lastTickAt: nowMs,
          discoveryCounted: false,
        }
      }
    }

    // 2. Status transitions for current station
    if (station && playback.status !== this.lastPlaybackStatus) {
      if (
        playback.status === 'connecting' ||
        playback.status === 'buffering'
      ) {
        if (playback.stage === 'connected' || playback.stage === 'metadata') {
          this.recordSignal('connection_established', station, nowMs)
        }
      } else if (playback.status === 'playing' && playback.playbackConfirmed) {
        this.recordSignal('audio_verified', station, nowMs)
        if (this.activeSession) {
          this.activeSession.wasVerified = true
          this.activeSession.lastTickAt = nowMs
          if (audioSnap) {
            this.activeSession.lastAudioTime = audioSnap.currentTime
          }
        }
      } else if (playback.status === 'paused') {
        this.recordSignal('user_paused', station, nowMs)
        if (this.activeSession && this.activeSession.wasVerified) {
          this.finalizeActiveSession('paused', nowMs)
          // Prepare clean session bucket if user resumes later
          this.activeSession = null
          this.lastStationId = null
        }
      } else if (playback.status === 'interrupted') {
        this.recordSignal('playback_interrupted', station, nowMs)
      } else if (playback.status === 'error') {
        this.recordSignal('unexpected_failure', station, nowMs)
        if (this.activeSession) {
          this.finalizeActiveSession('failed', nowMs)
          this.activeSession = null
        }
      }
    }

    // Handle confirmation flag flipping true while already in 'playing' status
    if (
      station &&
      playback.status === 'playing' &&
      playback.playbackConfirmed &&
      this.activeSession &&
      !this.activeSession.wasVerified
    ) {
      this.activeSession.wasVerified = true
      this.activeSession.lastTickAt = nowMs
      if (audioSnap) {
        this.activeSession.lastAudioTime = audioSnap.currentTime
      }
      this.recordSignal('audio_verified', station, nowMs)
    }

    this.lastPlaybackStatus = playback.status
    this.emitSummary()
  }

  /**
   * Periodic 1-second verification tick.
   * ONLY credits listening time when:
   * - playback.status === 'playing'
   * - playback.playbackConfirmed === true
   * - audio element is NOT paused
   * - audio currentTime has actually progressed since the previous tick (proving live audio!)
   */
  tickVerifiedListening(
    playback: PlaybackState,
    audioSnap: AudioRuntimeSnapshot,
    nowMs = Date.now(),
  ): boolean {
    const station = playback.station
    if (
      !station ||
      playback.status !== 'playing' ||
      !playback.playbackConfirmed ||
      audioSnap.paused
    ) {
      return false
    }

    // Re-open session if user resumed after a pause on the same station
    if (!this.activeSession || this.activeSession.station.id !== station.id) {
      this.activeSession = {
        id: `ls-${nowMs}-${Math.random().toString(36).slice(2, 7)}`,
        station,
        startedAt: nowMs,
        verifiedSec: 0,
        wasVerified: true,
        localHour: new Date(nowMs).getHours(),
        lastAudioTime: audioSnap.currentTime,
        lastTickAt: nowMs,
        discoveryCounted: false,
      }
      this.lastStationId = station.id
    }

    const session = this.activeSession
    const timeDelta = audioSnap.currentTime - session.lastAudioTime
    const wallDeltaSec = Math.min(
      5,
      Math.max(0, (nowMs - session.lastTickAt) / 1000),
    )

    // Require genuine audio clock advancement (> 0.15s) to prevent crediting frozen/stalled buffers
    const audioProgressed = timeDelta > 0.15
    session.lastAudioTime = audioSnap.currentTime
    session.lastTickAt = nowMs

    if (!audioProgressed || wallDeltaSec < 0.25) {
      return false
    }

    const creditSec = Math.round(Math.min(Math.max(1, wallDeltaSec), 3))
    session.wasVerified = true
    session.verifiedSec += creditSec

    // Update verified totals
    this.state.totalVerifiedSec += creditSec
    if (session.verifiedSec > this.state.longestSessionSec) {
      this.state.longestSessionSec = session.verifiedSec
    }

    const hour = new Date(nowMs).getHours()
    this.state.hourlyDistribution[hour] =
      (this.state.hourlyDistribution[hour] || 0) + creditSec
    if (isLateNightHour(hour)) {
      this.state.lateNightVerifiedSec += creditSec
    }

    // Update station verified metrics
    const prevStat = this.state.stationStats[station.id]
    const isNewSessionPlay = !session.discoveryCounted &&
      session.verifiedSec >= MIN_VERIFIED_FOR_DISCOVERY_SEC
    if (isNewSessionPlay) {
      session.discoveryCounted = true
      this.state.totalVerifiedSessions += 1
    }

    this.state.stationStats[station.id] = {
      name: station.name,
      country: station.country,
      countryCode: station.countryCode,
      plays: (prevStat?.plays ?? 0) + (isNewSessionPlay ? 1 : 0),
      verifiedSec: (prevStat?.verifiedSec ?? 0) + creditSec,
      lastPlayedAt: nowMs,
    }

    // Country & Continent tracking (only after verified audio!)
    const countryName = station.country || 'International'
    this.state.countryVerifiedSec[countryName] =
      (this.state.countryVerifiedSec[countryName] || 0) + creditSec
    if (
      countryName !== 'International' &&
      !this.state.countriesExplored.includes(countryName)
    ) {
      this.state.countriesExplored = [...this.state.countriesExplored, countryName]
    }

    const continent = resolveContinent(
      station.countryCode,
      station.country,
      station.latitude,
      station.longitude,
    )
    if (continent && !this.state.continentsExplored.includes(continent)) {
      this.state.continentsExplored = [...this.state.continentsExplored, continent]
    }

    // Genre affinity weighting (verified listening seconds)
    for (const tag of station.tags) {
      const key = tag.trim().toLowerCase()
      if (!key) continue
      this.state.genreScores[key] = (this.state.genreScores[key] || 0) + creditSec * 0.25
    }

    // Recent destinations
    if (countryName !== 'International') {
      this.state.recentDestinations = [
        {
          country: countryName,
          countryCode: station.countryCode,
          city: station.city || station.state,
          lastVisitedAt: nowMs,
        },
        ...this.state.recentDestinations.filter(
          (d) => !(d.country === countryName && d.city === (station.city || station.state)),
        ),
      ].slice(0, 12)
    }

    this.evaluateAchievements(true, nowMs)
    this.persistDirty = true

    // Throttle IndexedDB writes to every 5s during active playback to stay zero-jank
    if (nowMs - this.lastPersistAt >= 5000) {
      this.flushPersist(nowMs)
    }

    this.emitSummary()
    return true
  }

  /**
   * Incorporates explicit Explorer favourite actions into genre & station affinity signals.
   */
  recordFavouriteSignal(station: RadioStation, added: boolean): void {
    const delta = added ? 18 : -10
    for (const tag of station.tags) {
      const key = tag.trim().toLowerCase()
      if (!key) continue
      const next = Math.max(0, (this.state.genreScores[key] || 0) + delta)
      if (next === 0) {
        delete this.state.genreScores[key]
      } else {
        this.state.genreScores[key] = next
      }
    }
    this.flushPersist(Date.now())
    this.emitSummary()
  }

  flushActiveSession(outcome: SessionOutcome = 'completed', nowMs = Date.now()): void {
    if (this.activeSession) {
      this.finalizeActiveSession(outcome, nowMs)
      this.activeSession = null
    }
    if (this.persistDirty) {
      this.flushPersist(nowMs)
    }
  }

  /**
   * Computes an observable Listening Personality only once genuine verified listening
   * patterns exist (minimum 30s verified listening & >= 1 verified session).
   */
  computePersonality(): ListeningPersonality | null {
    const s = this.state
    const uniqueStations = Object.keys(s.stationStats).length
    if (s.totalVerifiedSec < 30 || uniqueStations < 1) {
      return null
    }

    const totalPlays = Object.values(s.stationStats).reduce(
      (sum, st) => sum + Math.max(1, st.plays),
      0,
    )
    const maxStationPlays = Object.values(s.stationStats).reduce(
      (max, st) => Math.max(max, st.plays),
      0,
    )
    const nightShare =
      s.totalVerifiedSec > 0 ? s.lateNightVerifiedSec / s.totalVerifiedSec : 0
    const avgSessionSec =
      s.totalVerifiedSessions > 0
        ? s.totalVerifiedSec / s.totalVerifiedSessions
        : s.totalVerifiedSec

    const candidates: Array<{ score: number; personality: ListeningPersonality }> = [
      {
        score:
          (s.continentsExplored.length >= 3 ? 45 : s.continentsExplored.length * 10) +
          s.countriesExplored.length * 4,
        personality: {
          id: 'cosmopolitan',
          title: 'THE COSMOPOLITAN',
          subtitle: 'Cross-cultural planetary listener',
          evidence: `Explored verified broadcasts across ${s.countriesExplored.length} ${s.countriesExplored.length === 1 ? 'country' : 'countries'} and ${s.continentsExplored.length} ${s.continentsExplored.length === 1 ? 'continent' : 'continents'}.`,
        },
      },
      {
        score: nightShare >= 0.45 && s.lateNightVerifiedSec >= 30 ? 75 + nightShare * 25 : 0,
        personality: {
          id: 'night_owl',
          title: 'THE NIGHT OWL',
          subtitle: 'Late-night frequency navigator',
          evidence: `${Math.round(nightShare * 100)}% of verified listening occurred during late-night hours.`,
        },
      },
      {
        score:
          maxStationPlays >= 3 && totalPlays > 0
            ? 50 + (maxStationPlays / totalPlays) * 45
            : 0,
        personality: {
          id: 'archivist',
          title: 'THE ARCHIVIST',
          subtitle: 'Devoted keeper of favourite signals',
          evidence: `Frequently returns to trusted favourite frequencies (${maxStationPlays} repeat sessions on top station).`,
        },
      },
      {
        score: avgSessionSec >= 300 || s.longestSessionSec >= 600 ? 68 : 0,
        personality: {
          id: 'deep_listener',
          title: 'THE DEEP LISTENER',
          subtitle: 'Long-form broadcast immersion',
          evidence: `Sustained sessions averaging ${Math.round(avgSessionSec / 60)} min (longest ${Math.round(s.longestSessionSec / 60)} min).`,
        },
      },
      {
        score: s.countriesExplored.length >= 3 ? 40 + s.countriesExplored.length * 6 : 20,
        personality: {
          id: 'voyager',
          title: 'THE VOYAGER',
          subtitle: 'Borderless radio explorer',
          evidence: `Continuously tunes across new countries (${s.countriesExplored.length} explored so far).`,
        },
      },
      {
        score: uniqueStations >= 4 ? 38 + uniqueStations * 3 : 22,
        personality: {
          id: 'frequency_hunter',
          title: 'THE FREQUENCY HUNTER',
          subtitle: 'Seeker of distinctive broadcasts',
          evidence: `Discovered ${uniqueStations} distinct radio stations across the globe.`,
        },
      },
    ]

    candidates.sort((a, b) => b.score - a.score)
    return candidates[0].personality
  }

  /**
   * Generates explainable, 100% local/offline station recommendations grounded in
   * genuine behavioural signals (verified genres, explored countries, favourites, reliability).
   */
  getRecommendations(
    allStations: RadioStation[],
    favouriteIds: Set<string>,
    options?: {
      limit?: number
      currentStationId?: string | null
      health?: StationReliabilityProvider
      excludedStationIds?: Set<string>
    },
  ): {
    headline: string | null
    items: ListeningRecommendation[]
  } {
    const limit = options?.limit ?? 4
    const topGenres = this.getTopGenres(4)
    const topCountries = this.getTopCountries(3)

    if (topGenres.length === 0 && topCountries.length === 0) {
      return { headline: null, items: [] }
    }

    const genreWeightMap = new Map(topGenres.map((g) => [g.genre, g.score]))
    const countrySet = new Set(topCountries.map((c) => c.country.toLowerCase()))
    const playedIds = new Set(Object.keys(this.state.stationStats))

    const scored: ListeningRecommendation[] = []

    for (const station of allStations) {
      if (station.id === options?.currentStationId) continue
      if (options?.excludedStationIds?.has(station.id)) continue
      if (options?.health?.isDeprioritized(station.id)) continue
      // Prefer fresh discoveries over already-favourited stations
      if (favouriteIds.has(station.id)) continue

      const matchedGenres: string[] = []
      let score = 0

      for (const tag of station.tags) {
        const lower = tag.toLowerCase()
        const weight = genreWeightMap.get(lower)
        if (weight && weight > 0) {
          matchedGenres.push(lower)
          score += Math.min(45, 16 + weight * 0.4)
        }
      }

      const isFromExploredCountry = countrySet.has(station.country.toLowerCase())
      if (isFromExploredCountry && matchedGenres.length > 0) {
        score += 14
      } else if (!isFromExploredCountry && matchedGenres.length > 0) {
        // Cross-border discovery bonus for matching favourite genre in a new country!
        score += 18
      }

      if (score <= 0) continue

      // Mild preference for stations not yet played
      if (!playedIds.has(station.id)) {
        score += 12
      }
      if (station.isCurated) score += 8
      if (options?.health) {
        score += options.health.getReliabilityRank(station) * 0.25
      }

      const matchedSignals: string[] = []
      if (matchedGenres.length > 0) {
        matchedSignals.push(`#${matchedGenres[0]}`)
      }
      if (!isFromExploredCountry) {
        matchedSignals.push(`New horizon: ${station.country}`)
      } else {
        matchedSignals.push(station.country)
      }

      const reason =
        matchedGenres.length > 0
          ? !isFromExploredCountry
            ? `Matches your taste for ${matchedGenres.slice(0, 2).join(' & ')} from a new destination (${station.country}).`
            : `Aligns with your ${station.country} ${matchedGenres[0]} listening sessions.`
          : `Curated high-reliability broadcast near your explored regions.`

      scored.push({
        station,
        reason,
        matchedSignals,
        score,
      })
    }

    scored.sort((a, b) => b.score - a.score)

    // Diversify countries in top recommendations
    const picked: ListeningRecommendation[] = []
    const usedCountries = new Set<string>()
    for (const rec of scored) {
      if (picked.length >= limit) break
      if (usedCountries.has(rec.station.country) && picked.length < limit - 1) {
        continue
      }
      picked.push(rec)
      usedCountries.add(rec.station.country)
    }

    if (picked.length === 0) {
      return { headline: null, items: [] }
    }

    // Craft explainable narrative headline referencing actual genres & countries
    const primaryGenre = topGenres[0]?.genre
    const secondaryGenre = topGenres[1]?.genre
    const firstCountry = topCountries[0]?.country
    const secondCountry = topCountries[1]?.country

    let headline =
      'Explorer, your verified listening patterns point toward new frequencies worth tuning.'
    if (firstCountry && primaryGenre && secondCountry && secondaryGenre) {
      headline = `Explorer, your recent journeys through ${firstCountry} ${primaryGenre} and ${secondCountry} ${secondaryGenre} suggest another frequency worth discovering.`
    } else if (firstCountry && primaryGenre) {
      headline = `Explorer, your recent ${firstCountry} ${primaryGenre} sessions suggest these frequencies worth discovering.`
    } else if (primaryGenre) {
      headline = `Explorer, your interest in ${primaryGenre} broadcasts points to these live frequencies.`
    }

    return { headline, items: picked }
  }

  getSummary(): ListeningSummarySnapshot {
    const topGenres = this.getTopGenres(6)
    const topCountries = this.getTopCountries(6)
    const topStations = Object.entries(this.state.stationStats)
      .map(([stationId, st]) => ({
        stationId,
        name: st.name,
        country: st.country,
        plays: st.plays,
        verifiedSec: st.verifiedSec,
      }))
      .sort((a, b) => b.verifiedSec - a.verifiedSec)
      .slice(0, 6)

    return {
      state: this.cloneState(),
      personality: this.computePersonality(),
      achievements: this.achievements.map((a) => ({ ...a })),
      topGenres,
      topCountries,
      topStations,
      isCurrentlyVerifying: Boolean(this.activeSession?.wasVerified),
      activeSessionVerifiedSec: this.activeSession?.verifiedSec ?? 0,
    }
  }

  private getTopGenres(limit: number): Array<{ genre: string; score: number }> {
    return Object.entries(this.state.genreScores)
      .filter(([, score]) => score > 0)
      .map(([genre, score]) => ({ genre, score: Math.round(score) }))
      .sort((a, b) => b.score - a.score)
      .slice(0, limit)
  }

  private getTopCountries(
    limit: number,
  ): Array<{ country: string; verifiedSec: number }> {
    return Object.entries(this.state.countryVerifiedSec)
      .filter(([country, sec]) => country !== 'International' && sec > 0)
      .map(([country, verifiedSec]) => ({ country, verifiedSec }))
      .sort((a, b) => b.verifiedSec - a.verifiedSec)
      .slice(0, limit)
  }

  private finalizeActiveSession(outcome: SessionOutcome, nowMs: number): void {
    const session = this.activeSession
    if (!session) return

    const wasSkippedQuickly =
      outcome === 'skipped' ||
      (outcome === 'switched' &&
        session.wasVerified &&
        session.verifiedSec < QUICK_SKIP_THRESHOLD_SEC)

    if (wasSkippedQuickly) {
      this.state.quickSkipCount += 1
      // Gently reduce affinity for quickly skipped tags so recommendations stay accurate
      for (const tag of session.station.tags) {
        const key = tag.trim().toLowerCase()
        if (!key || !this.state.genreScores[key]) continue
        this.state.genreScores[key] = Math.max(0, this.state.genreScores[key] - 2)
      }
    }

    // Only commit history entries that had verified audio OR explicit failure/skip telemetry
    if (session.wasVerified && session.verifiedSec > 0) {
      const record: ListeningSessionRecord = {
        id: session.id,
        stationId: session.station.id,
        stationName: session.station.name,
        country: session.station.country,
        countryCode: session.station.countryCode,
        city: session.station.city || session.station.state,
        continent: resolveContinent(
          session.station.countryCode,
          session.station.country,
          session.station.latitude,
          session.station.longitude,
        ),
        tags: session.station.tags,
        startedAt: session.startedAt,
        endedAt: nowMs,
        verifiedDurationSec: session.verifiedSec,
        wasVerified: true,
        wasSkippedQuickly,
        outcome: wasSkippedQuickly ? 'skipped' : outcome,
        localHour: session.localHour,
      }
      this.onSessionCommit?.(record)
    }

    this.flushPersist(nowMs)
  }

  private recordSignal(
    type: PlaybackSignalType,
    station: RadioStation,
    timestamp: number,
  ): void {
    this.state.recentSignals = [
      {
        type,
        stationId: station.id,
        stationName: station.name,
        timestamp,
      },
      ...this.state.recentSignals,
    ].slice(0, MAX_RECENT_SIGNALS)
  }

  private evaluateAchievements(notify: boolean, nowMs = Date.now()): void {
    const s = this.state
    const uniqueStations = Object.keys(s.stationStats).length
    const uniqueCountries = s.countriesExplored.length

    // FIRST CONTACT: verified listening in a country outside local region, OR >= 2 distinct countries
    const hasForeignCountry = Object.values(s.stationStats).some(
      (st) =>
        st.verifiedSec >= MIN_VERIFIED_FOR_DISCOVERY_SEC &&
        st.countryCode &&
        s.homeCountryCode &&
        st.countryCode.toUpperCase() !== s.homeCountryCode.toUpperCase(),
    )
    const firstContactProgress =
      hasForeignCountry || uniqueCountries >= 2 ? 1 : 0

    const progressMap: Record<AchievementRecord['id'], number> = {
      first_contact: firstContactProgress,
      orbital_explorer: uniqueCountries,
      night_transmission: s.lateNightVerifiedSec >= 15 ? 1 : 0,
      frequency_hunter: uniqueStations,
      world_citizen: s.continentsExplored.length,
      deep_space_listener: s.totalVerifiedSec,
    }

    for (const ach of this.achievements) {
      const nextProgress = Math.min(ach.target, progressMap[ach.id] ?? 0)
      ach.progress = nextProgress
      if (!ach.unlocked && nextProgress >= ach.target) {
        ach.unlocked = true
        ach.unlockedAt = nowMs
        if (notify) {
          this.onAchievementUnlocked?.({ ...ach })
        }
      }
    }
  }

  private mergeAchievements(stored: AchievementRecord[]): AchievementRecord[] {
    const map = new Map(stored.map((a) => [a.id, a]))
    return ACHIEVEMENT_DEFINITIONS.map((def) => {
      const prev = map.get(def.id)
      return {
        id: def.id,
        title: def.title,
        description: def.description,
        progress: prev?.progress ?? 0,
        target: def.target,
        unit: def.unit,
        unlocked: prev?.unlocked ?? false,
        unlockedAt: prev?.unlockedAt ?? null,
      }
    })
  }

  private flushPersist(nowMs: number): void {
    this.lastPersistAt = nowMs
    this.persistDirty = false
    this.onPersist?.(this.cloneState(), this.achievements.map((a) => ({ ...a })))
  }

  private cloneState(): ListeningIntelligenceState {
    return {
      ...this.state,
      stationStats: { ...this.state.stationStats },
      genreScores: { ...this.state.genreScores },
      countryVerifiedSec: { ...this.state.countryVerifiedSec },
      countriesExplored: [...this.state.countriesExplored],
      continentsExplored: [...this.state.continentsExplored],
      hourlyDistribution: [...this.state.hourlyDistribution],
      recentSignals: [...this.state.recentSignals],
      recentDestinations: [...this.state.recentDestinations],
    }
  }

  private emitSummary(): void {
    const snap = this.getSummary()
    for (const listener of this.listeners) {
      listener(snap)
    }
  }
}

export function formatListeningDuration(totalSec: number): string {
  const sec = Math.max(0, Math.floor(totalSec))
  if (sec < 60) return `${sec}s`
  const mins = Math.floor(sec / 60)
  if (mins < 60) {
    const remSec = sec % 60
    return remSec > 0 ? `${mins}m ${remSec}s` : `${mins}m`
  }
  const hrs = Math.floor(mins / 60)
  const remMin = mins % 60
  return remMin > 0 ? `${hrs}h ${remMin}m` : `${hrs}h`
}
