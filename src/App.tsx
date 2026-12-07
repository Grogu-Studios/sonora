// SPDX-License-Identifier: MIT OR Apache-2.0
// Copyright (c) 2026 GROGU STUDIOS

import {
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import {
  BrainCircuit,
  Compass,
  Heart,
  History,
  Radio,
  Shield,
} from 'lucide-react'
import { BrowserAudioAdapter } from './adapters/browserAudioAdapter'
import { LocalStorageAdapter } from './adapters/localStorageAdapter'
import { BootOverlay } from './components/BootOverlay'
import { ExploreDrawer, type DrawerTab } from './components/ExploreDrawer'
import type {
  CosmosUiSnapshot,
  Globe3DHandle,
  OrbitalViewPhase,
} from './components/Globe3D'
import { GlobeControls } from './components/GlobeControls'
import { GlobeFallback2D } from './components/GlobeFallback2D'
import { IntelligenceConsole } from './components/IntelligenceConsole'
import { PerfHud } from './components/PerfHud'
import { PlayerBar } from './components/PlayerBar'
import { SearchBar } from './components/SearchBar'
import { StationPanel } from './components/StationPanel'
import type {
  CelestialBodyId,
  TimeRatePreset,
  ZoomScaleZone,
} from './core/astronomy/types'
import { getAvatarById } from './core/avatars/catalog'
import { ListeningIntelligenceEngine } from './core/explorer/listeningIntelligence'
import type {
  AchievementRecord,
  ListeningSessionRecord,
  ListeningSummarySnapshot,
} from './core/explorer/types'
import { CURATED_FALLBACK_STATIONS } from './core/fallbackStations'
import { clusterStations, findNearestCluster } from './core/geo'
import { generateExplorerId } from './core/guardian/security'
import {
  DEFAULT_GUARDIAN_CONSENT,
  ExplorerStorage,
} from './core/guardian/storage'
import type {
  AnonymousAnalyticsAggregate,
  ExplorerProfile,
  GuardianConsentState,
  StationReportReason,
  StationReportRecord,
  StorageBackendMode,
} from './core/guardian/types'
import { RadioIntelligenceEngine } from './core/intelligence/engine'
import { StationIntelligenceDatabase } from './core/intelligence/stationDatabase'
import type { IntelligenceSnapshot } from './core/intelligence/types'
import { LibraryStore } from './core/libraryStore'
import { PlaybackController } from './core/playbackController'
import { RadioService } from './core/radioService'
import { CelestialInfoPanel } from './cosmos/CelestialInfoPanel'
import { CosmosHud } from './cosmos/CosmosHud'
import { AchievementToast } from './explorer/AchievementToast'
import { ExplorerOnboardingModal } from './explorer/ExplorerOnboardingModal'
import { WelcomeBackBanner } from './explorer/WelcomeBackBanner'
import type {
  GraphicsProfile,
  PerformanceMetrics,
  PlaybackState,
  RadioStation,
  RecentPlayEntry,
  StationCluster,
  UserPreferences,
} from './core/types'
import {
  isSoftwareWebGL,
  isWebGLAvailable,
  prefersReducedMotion,
} from './utils/webgl'

const LazyGlobe3D = lazy(() =>
  import('./components/Globe3D').then((m) => ({ default: m.Globe3D })),
)

const LazySpacecraftCabin = lazy(() =>
  import('./satellite/SpacecraftCabin').then((m) => ({
    default: m.SpacecraftCabin,
  })),
)

const LazyExplorerProfileTerminal = lazy(() =>
  import('./explorer/ExplorerProfileTerminal').then((m) => ({
    default: m.ExplorerProfileTerminal,
  })),
)

const LazyGuardianCentre = lazy(() =>
  import('./guardian/GuardianCentre').then((m) => ({
    default: m.GuardianCentre,
  })),
)

declare global {
  interface Window {
    __SONORA_ORBIT__?: {
      getSatelliteScreenPoint: () => {
        x: number
        y: number
        visible: boolean
      } | null
      enterSatellite: () => void
      zoomToZone: (zone: ZoomScaleZone) => void
      focusCelestialBody: (id: CelestialBodyId) => void
      setTimeRate: (rate: TimeRatePreset) => void
      resetTimeToNow: () => void
    }
  }
}

export default function App() {
  const globeRef = useRef<Globe3DHandle | null>(null)

  const storageAdapter = useMemo(() => new LocalStorageAdapter(), [])
  const radioService = useMemo(
    () => new RadioService({ preferHttpsOnly: true }),
    [],
  )
  const libraryStore = useMemo(
    () => new LibraryStore(storageAdapter),
    [storageAdapter],
  )
  const stationDb = useMemo(
    () => new StationIntelligenceDatabase(storageAdapter),
    [storageAdapter],
  )
  const explorerStorage = useMemo(() => new ExplorerStorage(), [])

  // SONORA 3.0 Explorer Universe & Guardian Protocol state
  const [explorerReady, setExplorerReady] = useState(false)
  const [storageBackend, setStorageBackend] =
    useState<StorageBackendMode>('indexeddb')
  const [storageError, setStorageError] = useState<string | null>(null)
  const [explorerProfile, setExplorerProfile] =
    useState<ExplorerProfile | null>(null)
  const [guardianConsent, setGuardianConsent] = useState<GuardianConsentState>(
    DEFAULT_GUARDIAN_CONSENT,
  )
  const [listeningHistory, setListeningHistory] = useState<
    ListeningSessionRecord[]
  >([])
  const [stationReports, setStationReports] = useState<StationReportRecord[]>(
    [],
  )
  const [analyticsAggregate, setAnalyticsAggregate] =
    useState<AnonymousAnalyticsAggregate | null>(null)
  const [showOnboarding, setShowOnboarding] = useState(false)
  const [showWelcomeBack, setShowWelcomeBack] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)
  const [guardianOpen, setGuardianOpen] = useState(false)
  const [reportTargetStation, setReportTargetStation] =
    useState<RadioStation | null>(null)
  const [unlockedToast, setUnlockedToast] = useState<AchievementRecord | null>(
    null,
  )
  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator === 'undefined' ? true : navigator.onLine,
  )

  const [dbVersion, setDbVersion] = useState(0)
  const [webglAvailable, setWebglAvailable] = useState<boolean>(() =>
    isWebGLAvailable(),
  )
  const [prefs, setPrefs] = useState<UserPreferences>(() => {
    const saved = libraryStore.getPreferences()
    if (!isWebGLAvailable()) {
      return { ...saved, viewMode: '2d' }
    }
    if (!libraryStore.hasSavedPreferences() && isSoftwareWebGL()) {
      return { ...saved, graphicsProfile: 'performance' }
    }
    return saved
  })

  const [stations, setStations] = useState<RadioStation[]>(() =>
    CURATED_FALLBACK_STATIONS.map((s) => ({ ...s, isCurated: true })),
  )
  const [directorySource, setDirectorySource] = useState<
    'loading' | 'live-api' | 'cache' | 'fallback'
  >('loading')
  const [favourites, setFavourites] = useState<RadioStation[]>(() =>
    libraryStore.getFavourites(),
  )
  const [recent, setRecent] = useState<RecentPlayEntry[]>(() =>
    libraryStore.getRecent(),
  )

  const [selectedClusterId, setSelectedClusterId] = useState<string | null>(
    null,
  )
  const [selectedStation, setSelectedStation] = useState<RadioStation | null>(
    null,
  )

  const [drawerOpen, setDrawerOpen] = useState(false)
  const [drawerTab, setDrawerTab] = useState<DrawerTab>('discover')
  const [intelOpen, setIntelOpen] = useState(false)
  const [isTestingUrl, setIsTestingUrl] = useState(false)

  // SONORA-01 Orbital Experience state (completely independent of radio playback lifecycle!)
  const [orbitalPhase, setOrbitalPhase] = useState<OrbitalViewPhase>('planet')

  // SONORA Cosmos (Dynamic Solar System) state
  const [cosmosState, setCosmosState] = useState<CosmosUiSnapshot | null>(null)
  const [selectedCelestialId, setSelectedCelestialId] =
    useState<CelestialBodyId | null>(null)
  const [showOrbits, setShowOrbits] = useState(true)
  const [showCelestialLabels, setShowCelestialLabels] = useState(true)

  const [searchQuery, setSearchQuery] = useState('')
  const [remoteSearchResults, setRemoteSearchResults] = useState<RadioStation[]>(
    [],
  )
  const [isSearchingRemote, setIsSearchingRemote] = useState(false)
  const [perfMetrics, setPerfMetrics] = useState<PerformanceMetrics | null>(null)
  const [showBoot, setShowBoot] = useState<boolean>(() => !prefersReducedMotion())

  // Persistent audio & intelligence refs — NEVER recreated during planetary/orbital transitions
  const controllerRef = useRef<PlaybackController | null>(null)
  if (controllerRef.current === null) {
    const initialPrefs = libraryStore.getPreferences()
    controllerRef.current = new PlaybackController(new BrowserAudioAdapter(), {
      initialVolume: initialPrefs.volume,
      initialMuted: initialPrefs.muted,
      onStationPlayed: (station) => {
        setRecent(libraryStore.recordPlay(station))
      },
    })
  }
  const playbackController = controllerRef.current

  const intelligenceRef = useRef<RadioIntelligenceEngine | null>(null)
  if (intelligenceRef.current === null) {
    intelligenceRef.current = new RadioIntelligenceEngine(
      playbackController,
      stationDb,
      {
        onDatabaseUpdated: () => setDbVersion((v) => v + 1),
      },
    )
  }
  const intelligenceEngine = intelligenceRef.current

  const listeningEngineRef = useRef<ListeningIntelligenceEngine | null>(null)
  if (listeningEngineRef.current === null) {
    listeningEngineRef.current = new ListeningIntelligenceEngine({
      onSessionCommit: (session) => {
        void explorerStorage.saveListeningSession(session)
        setListeningHistory((prev) => [
          session,
          ...prev.filter((item) => item.id !== session.id),
        ])
      },
      onPersist: (nextState, nextAchievements) => {
        void explorerStorage.saveIntelligenceState(nextState)
        void explorerStorage.saveAchievements(nextAchievements)
      },
      onAchievementUnlocked: (achievement) => {
        setUnlockedToast(achievement)
      },
    })
  }
  const listeningEngine = listeningEngineRef.current

  const [listeningSummary, setListeningSummary] =
    useState<ListeningSummarySnapshot>(() => listeningEngine.getSummary())

  const [playback, setPlayback] = useState<PlaybackState>(() =>
    playbackController.getState(),
  )
  const [intelSnapshot, setIntelSnapshot] = useState<IntelligenceSnapshot>(() =>
    intelligenceEngine.getSnapshot(),
  )

  // Hydrate SONORA 3.0 Explorer Profile, Listening Intelligence & Guardian Consent from IndexedDB
  useEffect(() => {
    let cancelled = false
    async function hydrateExplorer() {
      const mode = await explorerStorage.init()
      const [
        savedProfile,
        savedConsent,
        savedHistory,
        savedIntelState,
        savedAchievements,
        savedReports,
        savedAnalytics,
      ] = await Promise.all([
        explorerStorage.getProfile(),
        explorerStorage.getConsent(),
        explorerStorage.getListeningHistory(),
        explorerStorage.getIntelligenceState(),
        explorerStorage.getAchievements(),
        explorerStorage.getStationReports(),
        explorerStorage.getAnonymousAnalytics(),
      ])

      if (cancelled) return
      setStorageBackend(mode)
      setStorageError(explorerStorage.getLastError())
      setGuardianConsent(savedConsent)
      setListeningHistory(savedHistory)
      setStationReports(savedReports)
      setAnalyticsAggregate(savedAnalytics)
      listeningEngine.hydrate(savedIntelState, savedAchievements)

      if (savedProfile) {
        setExplorerProfile(savedProfile)
        setShowOnboarding(false)
        setShowWelcomeBack(true)
      } else {
        setExplorerProfile(null)
        setShowOnboarding(true)
      }
      setExplorerReady(true)

      if (savedConsent.analyticsConsent) {
        await explorerStorage.incrementAnonymousMetric('sessionCount')
        await explorerStorage.incrementAnonymousMetric(
          isWebGLAvailable() ? 'globe3dSessions' : 'map2dSessions',
        )
        const updatedAgg = await explorerStorage.getAnonymousAnalytics()
        if (!cancelled) setAnalyticsAggregate(updatedAgg)
      }
    }
    void hydrateExplorer()
    return () => {
      cancelled = true
    }
  }, [explorerStorage, listeningEngine])

  const isPlanetMode = orbitalPhase === 'planet'
  const welcomeBackVisible =
    explorerReady &&
    showWelcomeBack &&
    !showOnboarding &&
    !showBoot &&
    isPlanetMode

  useEffect(() => {
    if (!welcomeBackVisible) return
    const timer = window.setTimeout(() => setShowWelcomeBack(false), 5200)
    return () => window.clearTimeout(timer)
  }, [welcomeBackVisible])

  // Preload lazy Explorer & Guardian modal bundles when browser is idle after initial boot
  useEffect(() => {
    if (!explorerReady || showOnboarding) return
    const timer = window.setTimeout(() => {
      void import('./explorer/ExplorerProfileTerminal')
      void import('./guardian/GuardianCentre')
    }, 250)
    return () => window.clearTimeout(timer)
  }, [explorerReady, showOnboarding])

  useEffect(() => {
    if (!unlockedToast) return
    const timer = window.setTimeout(() => setUnlockedToast(null), 5600)
    return () => window.clearTimeout(timer)
  }, [unlockedToast])

  useEffect(() => {
    const unsubListening = listeningEngine.subscribe(setListeningSummary)
    const onUnload = () => {
      listeningEngine.flushActiveSession('completed')
    }
    window.addEventListener('beforeunload', onUnload)
    return () => {
      window.removeEventListener('beforeunload', onUnload)
      unsubListening()
    }
  }, [listeningEngine])

  // Forward playback transitions & optional opt-in aggregate counts to Listening Intelligence
  const prevPlaybackStatusRef = useRef<PlaybackState['status']>('idle')
  useEffect(() => {
    listeningEngine.handlePlaybackState(
      playback,
      playbackController.getAudioSnapshot(),
    )
    const prev = prevPlaybackStatusRef.current
    prevPlaybackStatusRef.current = playback.status
    if (guardianConsent.analyticsConsent && prev !== playback.status) {
      if (playback.status === 'playing') {
        void explorerStorage
          .incrementAnonymousMetric('playbackStarts')
          .then(() => explorerStorage.getAnonymousAnalytics())
          .then(setAnalyticsAggregate)
      } else if (playback.status === 'error') {
        void explorerStorage
          .incrementAnonymousMetric('playbackFailures')
          .then(() => explorerStorage.getAnonymousAnalytics())
          .then(setAnalyticsAggregate)
      }
    }
  }, [
    explorerStorage,
    guardianConsent.analyticsConsent,
    listeningEngine,
    playback,
    playbackController,
  ])

  // Strictly verified 1-second playback clock (only active while stream is playing!)
  useEffect(() => {
    if (playback.status !== 'playing') return
    const interval = window.setInterval(() => {
      listeningEngine.tickVerifiedListening(
        playbackController.getState(),
        playbackController.getAudioSnapshot(),
      )
    }, 1000)
    return () => window.clearInterval(interval)
  }, [listeningEngine, playback.status, playbackController])

  useEffect(() => {
    playbackController.attach()
    const unsubPlayback = playbackController.subscribe(setPlayback)
    const unsubIntel = intelligenceEngine.subscribe(setIntelSnapshot)

    const onVisibility = () => {
      intelligenceEngine.setTabHidden(document.hidden)
    }
    document.addEventListener('visibilitychange', onVisibility)

    return () => {
      document.removeEventListener('visibilitychange', onVisibility)
      unsubPlayback()
      unsubIntel()
    }
  }, [intelligenceEngine, playbackController])

  const handleRequestEnterSatellite = useCallback(() => {
    if (orbitalPhase !== 'planet') return
    setDrawerOpen(false)
    setIntelOpen(false)
    setOrbitalPhase('entering')
    globeRef.current?.enterSatellite()
  }, [orbitalPhase])

  const handleSatelliteEntered = useCallback(() => {
    setOrbitalPhase('cabin')
    if (guardianConsent.analyticsConsent) {
      void explorerStorage
        .incrementAnonymousMetric('satelliteVisits')
        .then(() => explorerStorage.getAnonymousAnalytics())
        .then(setAnalyticsAggregate)
    }
  }, [explorerStorage, guardianConsent.analyticsConsent])

  const handleReturnToPlanet = useCallback(() => {
    if (orbitalPhase !== 'cabin') return
    setOrbitalPhase('exiting')
    globeRef.current?.exitSatellite()
  }, [orbitalPhase])

  const handleSatelliteExited = useCallback(() => {
    setOrbitalPhase('planet')
  }, [])

  useEffect(() => {
    window.__SONORA_ORBIT__ = {
      getSatelliteScreenPoint: () =>
        globeRef.current?.getSatelliteScreenPoint() ?? null,
      enterSatellite: handleRequestEnterSatellite,
      zoomToZone: (zone) => globeRef.current?.zoomToZone(zone),
      focusCelestialBody: (id) => {
        setSelectedCelestialId(id)
        globeRef.current?.focusCelestialBody(id)
      },
      setTimeRate: (rate) => globeRef.current?.setTimeRate(rate),
      resetTimeToNow: () => globeRef.current?.resetTimeToNow(),
    }
    return () => {
      delete window.__SONORA_ORBIT__
    }
  }, [handleRequestEnterSatellite])

  useEffect(() => {
    const onOnline = () => setIsOnline(true)
    const onOffline = () => setIsOnline(false)
    window.addEventListener('online', onOnline)
    window.addEventListener('offline', onOffline)
    return () => {
      window.removeEventListener('online', onOnline)
      window.removeEventListener('offline', onOffline)
    }
  }, [])

  // Keyboard shortcuts: Escape (close modals/panels), Shift+P (Performance HUD), Shift+I (Radio Intelligence Console)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (guardianOpen) {
          setGuardianOpen(false)
          setReportTargetStation(null)
          return
        }
        if (profileOpen) {
          setProfileOpen(false)
          return
        }
        if (intelOpen) {
          setIntelOpen(false)
          return
        }
        if (drawerOpen) {
          setDrawerOpen(false)
          return
        }
        if (selectedClusterId || selectedStation) {
          setSelectedClusterId(null)
          setSelectedStation(null)
          return
        }
        if (selectedCelestialId) {
          setSelectedCelestialId(null)
          return
        }
      }
      if (
        document.activeElement?.tagName === 'INPUT' ||
        document.activeElement?.tagName === 'TEXTAREA'
      ) {
        return
      }
      if (e.shiftKey && e.key.toLowerCase() === 'p') {
        e.preventDefault()
        setPrefs((prev) => {
          const next = { ...prev, showPerfHud: !prev.showPerfHud }
          libraryStore.savePreferences(next)
          return next
        })
      } else if (e.shiftKey && e.key.toLowerCase() === 'i') {
        e.preventDefault()
        if (orbitalPhase === 'planet') {
          setIntelOpen((prev) => !prev)
        }
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [
    drawerOpen,
    guardianOpen,
    intelOpen,
    libraryStore,
    orbitalPhase,
    profileOpen,
    selectedCelestialId,
    selectedClusterId,
    selectedStation,
  ])

  useEffect(() => {
    if (!showBoot) return
    const timer = setTimeout(() => setShowBoot(false), 1600)
    return () => clearTimeout(timer)
  }, [showBoot])

  useEffect(() => {
    let cancelled = false
    radioService.loadGlobalStations(1500).then((res) => {
      if (cancelled) return
      setStations(res.stations)
      setDirectorySource(res.source)
    })
    return () => {
      cancelled = true
    }
  }, [radioService])

  const clusters = useMemo(
    () => clusterStations(stations, 1.15, stationDb),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [stations, stationDb, dbVersion],
  )

  const selectedCluster = useMemo(() => {
    if (!selectedClusterId) return null
    const found = clusters.find((c) => c.id === selectedClusterId)
    if (found) return found
    if (
      selectedStation &&
      typeof selectedStation.latitude === 'number' &&
      typeof selectedStation.longitude === 'number'
    ) {
      return {
        id: selectedClusterId,
        label:
          selectedStation.city ||
          selectedStation.state ||
          selectedStation.country,
        country: selectedStation.country,
        countryCode: selectedStation.countryCode,
        latitude: selectedStation.latitude,
        longitude: selectedStation.longitude,
        stations: [selectedStation],
      }
    }
    return null
  }, [clusters, selectedClusterId, selectedStation])

  const featuredStations = useMemo(
    () => radioService.getFeaturedStations(stations, stationDb),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [radioService, stations, stationDb, dbVersion],
  )

  const favouriteIds = useMemo(
    () => new Set(favourites.map((s) => s.id)),
    [favourites],
  )

  const isStationDeprioritized = useCallback(
    (stationId: string) => stationDb.isDeprioritized(stationId),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [stationDb, dbVersion],
  )

  const currentAlternatives = useMemo(() => {
    const target = playback.station ?? selectedStation
    if (!target) return null
    return radioService.getRecoverySuggestions(
      target,
      stations,
      clusters,
      stationDb,
    )
  }, [clusters, playback.station, radioService, selectedStation, stationDb, stations])

  const playerRecoverySuggestions = useMemo(() => {
    if (
      !playback.station ||
      (playback.status !== 'error' && playback.status !== 'interrupted')
    ) {
      return null
    }
    return currentAlternatives
  }, [currentAlternatives, playback.station, playback.status])

  useEffect(() => {
    const trimmed = searchQuery.trim()
    if (trimmed.length < 2) {
      setRemoteSearchResults([])
      setIsSearchingRemote(false)
      return
    }

    let cancelled = false
    setIsSearchingRemote(true)

    const timer = setTimeout(() => {
      radioService.searchRemote({ query: trimmed, limit: 40 }).then((remote) => {
        if (cancelled) return
        setRemoteSearchResults(remote)
        setIsSearchingRemote(false)
      })
    }, 320)

    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [radioService, searchQuery])

  const combinedSearchResults = useMemo(() => {
    const trimmed = searchQuery.trim()
    if (!trimmed) return []
    const local = radioService.searchLocal(stations, trimmed, 30, stationDb)
    if (remoteSearchResults.length === 0) return local
    const seen = new Set(local.map((s) => s.id))
    const merged = [...local]
    for (const s of remoteSearchResults) {
      if (!seen.has(s.id)) {
        seen.add(s.id)
        merged.push(s)
      }
    }
    return merged.slice(0, 45)
  }, [radioService, remoteSearchResults, searchQuery, stationDb, stations])

  const updatePrefs = useCallback(
    (partial: Partial<UserPreferences>) => {
      setPrefs((prev) => {
        const next = { ...prev, ...partial }
        libraryStore.savePreferences(next)
        return next
      })
    },
    [libraryStore],
  )

  const flyToCoordinates = useCallback((lat?: number, lon?: number) => {
    if (typeof lat === 'number' && typeof lon === 'number') {
      globeRef.current?.flyTo(lat, lon, 1.92)
    }
  }, [])

  const handleSelectStation = useCallback(
    (station: RadioStation, shouldFly = true) => {
      setSelectedStation(station)
      if (
        typeof station.latitude === 'number' &&
        typeof station.longitude === 'number'
      ) {
        const matchingCluster =
          clusters.find((c) => c.stations.some((s) => s.id === station.id)) ??
          findNearestCluster(clusters, station.latitude, station.longitude, 320)
        setSelectedClusterId(
          matchingCluster ? matchingCluster.id : `single-${station.id}`,
        )
        if (shouldFly && orbitalPhase === 'planet') {
          flyToCoordinates(station.latitude, station.longitude)
        }
      } else {
        setSelectedClusterId(null)
      }

      if (prefs.autoRotate) {
        updatePrefs({ autoRotate: false })
      }
      void playbackController.tuneTo(station)
    },
    [
      clusters,
      flyToCoordinates,
      orbitalPhase,
      playbackController,
      prefs.autoRotate,
      updatePrefs,
    ],
  )

  const handleSelectCluster = useCallback(
    (cluster: StationCluster) => {
      setSelectedClusterId(cluster.id)
      const lead =
        cluster.stations.find((s) => !stationDb.isDeprioritized(s.id)) ??
        cluster.stations[0]
      if (lead) {
        setSelectedStation(lead)
        if (prefs.autoRotate) {
          updatePrefs({ autoRotate: false })
        }
        flyToCoordinates(cluster.latitude, cluster.longitude)
        void playbackController.tuneTo(lead)
      }
    },
    [flyToCoordinates, playbackController, prefs.autoRotate, stationDb, updatePrefs],
  )

  const handleToggleFavourite = useCallback(
    (station: RadioStation) => {
      const wasFav = libraryStore.isFavourite(station.id)
      setFavourites(libraryStore.toggleFavourite(station))
      listeningEngine.recordFavouriteSignal(station, !wasFav)
    },
    [libraryStore, listeningEngine],
  )

  // ---- SONORA 3.0 Explorer & Guardian Handlers ----

  const handleCompleteOnboarding = useCallback(
    async (name: string, avatarId: string) => {
      const now = Date.now()
      const nextProfile: ExplorerProfile = {
        id: generateExplorerId(),
        name,
        avatarId,
        createdAt: now,
        updatedAt: now,
        totalVerifiedListeningSec: 0,
        stationsDiscoveredIds: [],
        countriesExplored: [],
        continentsExplored: [],
        favouriteGenres: [],
        recentDestinations: [],
      }
      await explorerStorage.saveProfile(nextProfile)
      setExplorerProfile(nextProfile)
      setShowBoot(false)
      // Wait for at least two painted frames before starting the dismissal countdown
      await new Promise<void>((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
      )
      await new Promise<void>((resolve) => window.setTimeout(resolve, 1250))
      setShowOnboarding(false)
    },
    [explorerStorage],
  )

  const handleUpdateExplorerName = useCallback(
    async (newName: string) => {
      if (!explorerProfile) return
      const updated: ExplorerProfile = {
        ...explorerProfile,
        name: newName,
        updatedAt: Date.now(),
      }
      await explorerStorage.saveProfile(updated)
      setExplorerProfile(updated)
    },
    [explorerProfile, explorerStorage],
  )

  const handleUpdateExplorerAvatar = useCallback(
    async (newAvatarId: string) => {
      if (!explorerProfile) return
      const updated: ExplorerProfile = {
        ...explorerProfile,
        avatarId: newAvatarId,
        updatedAt: Date.now(),
      }
      await explorerStorage.saveProfile(updated)
      setExplorerProfile(updated)
    },
    [explorerProfile, explorerStorage],
  )

  const handleUpdateConsent = useCallback(
    async (partial: Partial<GuardianConsentState>) => {
      const saved = await explorerStorage.saveConsent({
        ...guardianConsent,
        ...partial,
      })
      setGuardianConsent(saved)
      const agg = await explorerStorage.getAnonymousAnalytics()
      setAnalyticsAggregate(agg)
    },
    [explorerStorage, guardianConsent],
  )

  const handleResetListeningHistory = useCallback(async () => {
    await explorerStorage.clearListeningHistory()
    await explorerStorage.clearIntelligenceState()
    await explorerStorage.clearAchievements()
    setListeningHistory([])
    setRecent(libraryStore.clearRecent())
    listeningEngine.resetHistoryAndIntelligence()
  }, [explorerStorage, libraryStore, listeningEngine])

  const handleDeleteHistoryItem = useCallback(
    async (sessionId: string) => {
      await explorerStorage.deleteListeningSession(sessionId)
      setListeningHistory((prev) => prev.filter((item) => item.id !== sessionId))
    },
    [explorerStorage],
  )

  const handleExportExplorerData = useCallback(async () => {
    const payload = await explorerStorage.exportExplorerData()
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json;charset=utf-8',
    })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `sonora-explorer-${(explorerProfile?.id ?? 'profile').toLowerCase()}.json`
    document.body.appendChild(link)
    link.click()
    link.remove()
    window.setTimeout(() => URL.revokeObjectURL(url), 1000)
  }, [explorerProfile?.id, explorerStorage])

  const handleResetAppSettings = useCallback(() => {
    const defaults = libraryStore.resetPreferences()
    setPrefs(isWebGLAvailable() ? defaults : { ...defaults, viewMode: '2d' })
    playbackController.setVolume(defaults.volume)
  }, [libraryStore, playbackController])

  const handleDeleteExplorerProfile = useCallback(async () => {
    await explorerStorage.deleteExplorerProfileAndData()
    listeningEngine.resetHistoryAndIntelligence()
    setExplorerProfile(null)
    setListeningHistory([])
    setStationReports([])
    setAnalyticsAggregate(null)
    setGuardianConsent({ ...DEFAULT_GUARDIAN_CONSENT })
    setProfileOpen(false)
    setGuardianOpen(false)
    setShowWelcomeBack(false)
    setShowOnboarding(true)
  }, [explorerStorage, listeningEngine])

  const handleSubmitStationReport = useCallback(
    async (payload: {
      station: RadioStation
      reason: StationReportReason
      notes: string
      hideLocally: boolean
    }) => {
      const record: StationReportRecord = {
        id: `rep-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        stationId: payload.station.id,
        stationName: payload.station.name,
        streamUrl: payload.station.streamUrl,
        country: payload.station.country,
        reason: payload.reason,
        notes: payload.notes,
        reportedAt: Date.now(),
        hideLocally: payload.hideLocally,
        status: 'stored_locally',
      }
      const next = await explorerStorage.addStationReport(record)
      setStationReports(next)
    },
    [explorerStorage],
  )

  const handleDeleteStationReport = useCallback(
    async (reportId: string) => {
      const next = await explorerStorage.deleteStationReport(reportId)
      setStationReports(next)
    },
    [explorerStorage],
  )

  const hiddenReportedStationIds = useMemo(
    () =>
      new Set(
        stationReports.filter((r) => r.hideLocally).map((r) => r.stationId),
      ),
    [stationReports],
  )

  const explorerRecommendations = useMemo(() => {
    if (!guardianConsent.personalisationEnabled) {
      return { headline: null, items: [] }
    }
    return listeningEngine.getRecommendations(stations, favouriteIds, {
      limit: 4,
      currentStationId: playback.station?.id ?? null,
      health: stationDb,
      excludedStationIds: hiddenReportedStationIds,
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    favouriteIds,
    guardianConsent.personalisationEnabled,
    hiddenReportedStationIds,
    listeningEngine,
    listeningSummary,
    playback.station?.id,
    stationDb,
    stations,
  ])

  const activeAvatar = useMemo(
    () => getAvatarById(explorerProfile?.avatarId),
    [explorerProfile?.avatarId],
  )

  const handleVolumeChange = useCallback(
    (volume: number) => {
      playbackController.setVolume(volume)
      updatePrefs({ volume, muted: volume === 0 })
    },
    [playbackController, updatePrefs],
  )

  const handleToggleMute = useCallback(() => {
    playbackController.toggleMute()
    updatePrefs({ muted: !playback.muted })
  }, [playback.muted, playbackController, updatePrefs])

  const activeQueue = useMemo(() => {
    if (selectedCluster && selectedCluster.stations.length > 1) {
      return selectedCluster.stations
    }
    return featuredStations.length > 0 ? featuredStations : stations
  }, [selectedCluster, featuredStations, stations])

  const handleStepStation = useCallback(
    (direction: 1 | -1) => {
      if (activeQueue.length === 0) return
      const healthyQueue = activeQueue.filter(
        (s) => !stationDb.isDeprioritized(s.id),
      )
      const queue = healthyQueue.length > 0 ? healthyQueue : activeQueue
      const currentId = playback.station?.id ?? selectedStation?.id
      const idx = queue.findIndex((s) => s.id === currentId)
      const nextIdx =
        idx === -1 ? 0 : (idx + direction + queue.length) % queue.length
      handleSelectStation(queue[nextIdx], true)
    },
    [
      activeQueue,
      handleSelectStation,
      playback.station?.id,
      selectedStation?.id,
      stationDb,
    ],
  )

  // Media Session API integration for OS media keys, lock-screen, and Bluetooth controls
  useEffect(() => {
    if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) return
    const ms = navigator.mediaSession
    if (playback.station) {
      try {
        if (typeof MediaMetadata !== 'undefined') {
          ms.metadata = new MediaMetadata({
            title: playback.station.name,
            artist: playback.station.city
              ? `${playback.station.city}, ${playback.station.country}`
              : playback.station.country,
            album: 'SONORA Planetary Radio Network',
          })
        }
        ms.playbackState =
          playback.status === 'playing'
            ? 'playing'
            : playback.status === 'paused'
              ? 'paused'
              : 'none'
      } catch {
        // Ignore browser-specific MediaSession quirks
      }
    }
    try {
      ms.setActionHandler('play', () => {
        if (playbackController.getState().status !== 'playing') {
          void playbackController.togglePlayPause()
        }
      })
      ms.setActionHandler('pause', () => {
        playbackController.pause(true)
      })
      ms.setActionHandler('previoustrack', () => handleStepStation(-1))
      ms.setActionHandler('nexttrack', () => handleStepStation(1))
    } catch {
      // Some mobile browsers throw on unsupported action names
    }
    return () => {
      try {
        ms.setActionHandler('play', null)
        ms.setActionHandler('pause', null)
        ms.setActionHandler('previoustrack', null)
        ms.setActionHandler('nexttrack', null)
      } catch {
        // Ignore cleanup errors
      }
    }
  }, [handleStepStation, playback.station, playback.status, playbackController])

  const handleRandomStation = useCallback(() => {
    const healthyGeo = stations.filter(
      (s) =>
        typeof s.latitude === 'number' &&
        typeof s.longitude === 'number' &&
        s.id !== playback.station?.id &&
        !stationDb.isDeprioritized(s.id),
    )
    const source = healthyGeo.length > 0 ? healthyGeo : stations
    if (source.length === 0) return
    const topSlice = source.slice(0, Math.min(200, source.length))
    const picked = topSlice[Math.floor(Math.random() * topSlice.length)]
    handleSelectStation(picked, true)
  }, [handleSelectStation, playback.station?.id, stationDb, stations])

  const handleRunConnectionTest = useCallback(async () => {
    const target = playback.station ?? selectedStation
    if (!target) return
    setIsTestingUrl(true)
    try {
      await intelligenceEngine.runConnectionTest(target)
    } finally {
      setIsTestingUrl(false)
    }
  }, [intelligenceEngine, playback.station, selectedStation])

  const openDrawerTo = (tab: DrawerTab) => {
    if (drawerOpen && drawerTab === tab) {
      setDrawerOpen(false)
    } else {
      setDrawerTab(tab)
      setDrawerOpen(true)
      // Keep bottom-sheet panels mutually exclusive on compact mobile screens
      if (typeof window !== 'undefined' && window.innerWidth <= 860) {
        setSelectedClusterId(null)
        setSelectedStation(null)
        setSelectedCelestialId(null)
        setIntelOpen(false)
      }
    }
  }

  const handleGlobeReady = useCallback(() => {
    setTimeout(() => setShowBoot(false), 320)
  }, [])

  const handleWebGLError = useCallback(() => {
    setWebglAvailable(false)
    updatePrefs({ viewMode: '2d' })
    setShowBoot(false)
  }, [updatePrefs])

  const activeStationCoords = useMemo(() => {
    const s = playback.station ?? selectedStation
    if (s && typeof s.latitude === 'number' && typeof s.longitude === 'number') {
      return { latitude: s.latitude, longitude: s.longitude }
    }
    return null
  }, [playback.station, selectedStation])

  const effectiveViewMode = webglAvailable ? prefs.viewMode : '2d'
  const isTransitioningOrbit =
    orbitalPhase === 'entering' || orbitalPhase === 'exiting'
  const isModalPaused = showOnboarding || profileOpen || guardianOpen

  return (
    <div className="sonora-viewport">
      <a href="#sonora-main" className="skip-link">
        Skip to planetary globe
      </a>

      {!isOnline && (
        <div
          className="network-offline-banner"
          role="alert"
          aria-live="assertive"
        >
          <span className="mono">OFFLINE MODE</span>
          <span>
            Connection interrupted — local Explorer profile & saved stations stay accessible; live streaming resumes once online.
          </span>
        </div>
      )}

      {/* Persistent 3D NASA Earth + SONORA-01 Satellite (or 2D Fallback) */}
      <main id="sonora-main" className="globe-layer" tabIndex={-1}>
        {effectiveViewMode === '3d' ? (
          <Suspense
            fallback={
              <div className="globe-loading-fallback">
                <div className="boot-ring" />
                <span>LOADING 3D EARTH…</span>
              </div>
            }
          >
            <LazyGlobe3D
              ref={globeRef}
              clusters={clusters}
              totalSignals={stations.length}
              selectedClusterId={selectedCluster?.id ?? null}
              activeStationCoords={activeStationCoords}
              isPlaying={playback.status === 'playing'}
              autoRotate={prefs.autoRotate}
              dayNightLighting={prefs.dayNightLighting}
              showClouds={prefs.showClouds}
              showOrbits={showOrbits}
              showCelestialLabels={showCelestialLabels}
              graphicsProfile={prefs.graphicsProfile}
              adaptiveResolution={prefs.adaptiveResolution}
              showPerfHud={prefs.showPerfHud}
              paused={isModalPaused}
              orbitalPhase={orbitalPhase}
              onSelectCluster={handleSelectCluster}
              onSelectCelestialBody={(id) => {
                setSelectedCelestialId(id)
                if (id) {
                  setSelectedClusterId(null)
                  setSelectedStation(null)
                  setIntelOpen(false)
                }
              }}
              onCosmosUpdate={setCosmosState}
              onRequestEnterSatellite={handleRequestEnterSatellite}
              onSatelliteEntered={handleSatelliteEntered}
              onSatelliteExited={handleSatelliteExited}
              onPerfMetrics={setPerfMetrics}
              onReady={handleGlobeReady}
              onWebGLError={handleWebGLError}
            />
          </Suspense>
        ) : (
          <GlobeFallback2D
            clusters={clusters}
            selectedClusterId={selectedCluster?.id ?? null}
            webglUnavailable={!webglAvailable}
            onSelectCluster={handleSelectCluster}
            onSwitchTo3D={
              webglAvailable ? () => updatePrefs({ viewMode: '3d' }) : undefined
            }
          />
        )}
      </main>

      {/* Luminous Airlock Aperture Transition Overlay during Satellite Entry / Exit */}
      {isTransitioningOrbit && (
        <div
          className={`airlock-transition ${orbitalPhase}`}
          aria-live="polite"
        >
          <div className="airlock-telemetry mono">
            <span className="live-dot" />
            <span>
              {orbitalPhase === 'entering'
                ? 'DOCKING WITH SONORA-01 // ENTERING OBSERVATION CABIN…'
                : 'UNDOCKING FROM SONORA-01 // RETURNING TO PLANETARY ORBIT…'}
            </span>
          </div>
        </div>
      )}

      {/* Lazy-Loaded SONORA-01 Spacecraft Interior (floats over live rotating Earth!) */}
      {orbitalPhase === 'cabin' && (
        <Suspense fallback={null}>
          <LazySpacecraftCabin
            visible={orbitalPhase === 'cabin'}
            playback={playback}
            onReturnToPlanet={handleReturnToPlanet}
          />
        </Suspense>
      )}

      {/* Planetary Communications HUD (visible in Planet Mode) */}
      {isPlanetMode && (
        <>
          <header className="top-hud">
            <div className="brand-cluster">
              <button
                type="button"
                className="brand-pill"
                onClick={() => globeRef.current?.resetView()}
                aria-label="SONORA — Reset globe view"
              >
                <span className="brand-orb">S</span>
                <span className="brand-title">SONORA</span>
              </button>

              <div
                className="telemetry-pill"
                title={
                  directorySource === 'live-api'
                    ? 'Connected to Radio Browser live HTTPS global directory'
                    : directorySource === 'fallback'
                      ? 'Using curated verified global stations'
                      : 'Scanning global radio directory'
                }
              >
                <span className="live-dot" />
                <span>
                  {stations.length.toLocaleString()} SIGNALS · {clusters.length} HUBS
                </span>
              </div>
            </div>

            <SearchBar
              query={searchQuery}
              onQueryChange={setSearchQuery}
              results={combinedSearchResults}
              isSearchingRemote={isSearchingRemote}
              activeStationId={playback.station?.id ?? null}
              onSelectStation={(station) => handleSelectStation(station, true)}
            />

            <nav className="hud-nav" aria-label="Library and intelligence">
              <button
                type="button"
                className={
                  drawerOpen &&
                  (drawerTab === 'discover' || drawerTab === 'countries')
                    ? 'nav-pill active'
                    : 'nav-pill'
                }
                onClick={() => openDrawerTo('discover')}
                aria-label="Explore radio stations"
                title="Explore radio stations"
              >
                <Compass size={14} aria-hidden="true" />
                <span>Explore</span>
              </button>
              <button
                type="button"
                className={
                  drawerOpen && drawerTab === 'favourites'
                    ? 'nav-pill active'
                    : 'nav-pill'
                }
                onClick={() => openDrawerTo('favourites')}
                aria-label="Saved favourite stations"
                title="Saved favourite stations"
              >
                <Heart size={14} aria-hidden="true" />
                <span>Saved</span>
                {favourites.length > 0 && (
                  <span className="nav-badge">{favourites.length}</span>
                )}
              </button>
              <button
                type="button"
                className={
                  drawerOpen && drawerTab === 'recent'
                    ? 'nav-pill active'
                    : 'nav-pill'
                }
                onClick={() => openDrawerTo('recent')}
                aria-label="Recently played stations"
                title="Recently played stations"
              >
                <History size={14} aria-hidden="true" />
                <span>Recent</span>
              </button>
              <button
                type="button"
                className={
                  intelOpen
                    ? 'nav-pill intel-nav-btn active'
                    : 'nav-pill intel-nav-btn'
                }
                onClick={() => {
                  setIntelOpen((v) => {
                    const next = !v
                    if (next && typeof window !== 'undefined' && window.innerWidth <= 860) {
                      setDrawerOpen(false)
                    }
                    return next
                  })
                }}
                title="Radio Intelligence Console (Shift+I)"
                aria-label="Toggle Radio Intelligence Console"
                aria-pressed={intelOpen}
              >
                <BrainCircuit size={15} />
                <span
                  className={`intel-dot ${intelSnapshot.signalHealth}`}
                  aria-hidden="true"
                />
              </button>
              <button
                type="button"
                className={
                  guardianOpen
                    ? 'nav-pill guardian-nav-btn active'
                    : 'nav-pill guardian-nav-btn'
                }
                onClick={() => {
                  setReportTargetStation(null)
                  setGuardianOpen(true)
                }}
                title="SONORA Guardian Centre — Privacy & Safety"
                aria-label="Open SONORA Guardian Centre"
              >
                <Shield size={14} />
              </button>
              {explorerProfile && (
                <button
                  type="button"
                  className={
                    profileOpen
                      ? 'nav-pill explorer-hud-pill active'
                      : 'nav-pill explorer-hud-pill'
                  }
                  onClick={() => setProfileOpen(true)}
                  title={`Explorer ${explorerProfile.name} (${explorerProfile.id})`}
                  aria-label={`Open Explorer Profile for ${explorerProfile.name}`}
                >
                  <img
                    src={activeAvatar.assetPath}
                    alt={activeAvatar.name}
                    width={22}
                    height={22}
                    className="explorer-hud-avatar"
                  />
                  <span className="explorer-hud-name">
                    {explorerProfile.name}
                  </span>
                </button>
              )}
            </nav>
          </header>

          {!selectedCluster &&
            !selectedStation &&
            !selectedCelestialId &&
            !drawerOpen &&
            !intelOpen &&
            !showBoot &&
            (!cosmosState ||
              cosmosState.zoomZone === 'close-earth' ||
              cosmosState.zoomZone === 'earth-orbit') && (
              <div className="globe-hint-pill" aria-live="polite">
                <Radio size={13} />
                <span>
                  Drag to spin Earth · Click neon nodes for radio · Zoom out to explore the Solar System
                </span>
              </div>
            )}

          <CosmosHud
            cosmos={cosmosState}
            showOrbits={showOrbits}
            showLabels={showCelestialLabels}
            selectedBodyId={selectedCelestialId}
            onSelectBody={(id) => {
              setSelectedCelestialId(id)
              setSelectedClusterId(null)
              setSelectedStation(null)
              setIntelOpen(false)
            }}
            onReturnToEarth={() => {
              setSelectedCelestialId(null)
              globeRef.current?.returnToEarth()
            }}
            onZoomToZone={(zone) => globeRef.current?.zoomToZone(zone)}
            onSetTimeRate={(rate) => globeRef.current?.setTimeRate(rate)}
            onToggleTimePause={() => globeRef.current?.toggleTimePause()}
            onResetTimeToNow={() => globeRef.current?.resetTimeToNow()}
            onToggleOrbits={() => setShowOrbits((v) => !v)}
            onToggleLabels={() => setShowCelestialLabels((v) => !v)}
          />

          {!intelOpen && selectedCelestialId && (
            <CelestialInfoPanel
              bodyId={selectedCelestialId}
              ephemeris={cosmosState?.ephemeris ?? null}
              onFocusBody={(id) => globeRef.current?.focusCelestialBody(id)}
              onReturnToEarth={() => {
                setSelectedCelestialId(null)
                globeRef.current?.returnToEarth()
              }}
              onClose={() => setSelectedCelestialId(null)}
            />
          )}

          <ExploreDrawer
            open={drawerOpen}
            activeTab={drawerTab}
            onTabChange={setDrawerTab}
            onClose={() => setDrawerOpen(false)}
            stations={stations}
            featuredStations={featuredStations}
            favourites={favourites}
            recent={recent}
            playback={playback}
            favouriteIds={favouriteIds}
            isStationDeprioritized={isStationDeprioritized}
            onSelectStation={(station) => {
              handleSelectStation(station, true)
              if (window.innerWidth < 860) {
                setDrawerOpen(false)
              }
            }}
            onToggleFavourite={handleToggleFavourite}
            onClearRecent={() => setRecent(libraryStore.clearRecent())}
          />

          {!intelOpen && (
            <StationPanel
              cluster={selectedCluster}
              selectedStation={selectedStation}
              playback={playback}
              favouriteIds={favouriteIds}
              isStationDeprioritized={isStationDeprioritized}
              onPlayStation={(station) => handleSelectStation(station, false)}
              onTogglePlayPause={() => void playbackController.togglePlayPause()}
              onToggleFavourite={handleToggleFavourite}
              onReportStation={(station) => {
                setReportTargetStation(station)
                setGuardianOpen(true)
              }}
              onClose={() => {
                setSelectedClusterId(null)
                setSelectedStation(null)
              }}
            />
          )}

          <IntelligenceConsole
            open={intelOpen}
            snapshot={intelSnapshot}
            alternatives={currentAlternatives}
            isRunningTest={isTestingUrl}
            onClose={() => setIntelOpen(false)}
            onRetry={() => void intelligenceEngine.manualRetry()}
            onDiagnose={() => intelligenceEngine.diagnoseNow()}
            onRunConnectionTest={() => void handleRunConnectionTest()}
            onSelectAlternative={(station) => handleSelectStation(station, true)}
          />

          <GlobeControls
            viewMode={effectiveViewMode}
            webglAvailable={webglAvailable}
            autoRotate={prefs.autoRotate}
            dayNightLighting={prefs.dayNightLighting}
            showClouds={prefs.showClouds}
            graphicsProfile={prefs.graphicsProfile}
            adaptiveResolution={prefs.adaptiveResolution}
            showPerfHud={prefs.showPerfHud}
            onZoomIn={() => globeRef.current?.zoomIn()}
            onZoomOut={() => globeRef.current?.zoomOut()}
            onResetView={() => globeRef.current?.resetView()}
            onRandomStation={handleRandomStation}
            onToggleAutoRotate={() =>
              updatePrefs({ autoRotate: !prefs.autoRotate })
            }
            onToggleDayNight={() =>
              updatePrefs({ dayNightLighting: !prefs.dayNightLighting })
            }
            onToggleClouds={() => updatePrefs({ showClouds: !prefs.showClouds })}
            onToggleViewMode={() =>
              updatePrefs({ viewMode: effectiveViewMode === '3d' ? '2d' : '3d' })
            }
            onChangeGraphicsProfile={(graphicsProfile: GraphicsProfile) =>
              updatePrefs({ graphicsProfile })
            }
            onToggleAdaptiveResolution={() =>
              updatePrefs({ adaptiveResolution: !prefs.adaptiveResolution })
            }
            onTogglePerfHud={() =>
              updatePrefs({ showPerfHud: !prefs.showPerfHud })
            }
          />
        </>
      )}

      {/* Optional Developer Performance Overlay (remains available in both Planet & Orbital Cabin!) */}
      <PerfHud
        visible={prefs.showPerfHud}
        shiftedRight={isPlanetMode && drawerOpen}
        metrics={effectiveViewMode === '3d' ? perfMetrics : null}
        profile={prefs.graphicsProfile}
        webglAvailable={webglAvailable}
        markerCount={clusters.length}
        totalSignals={stations.length}
        onClose={() => updatePrefs({ showPerfHud: false })}
      />

      {/* Persistent Floating Spacecraft Audio Capsule (stays live across Planet & SONORA-01 Cabin!) */}
      <PlayerBar
        playback={playback}
        isFavourite={
          playback.station ? favouriteIds.has(playback.station.id) : false
        }
        recovery={playerRecoverySuggestions}
        onTogglePlayPause={() => void playbackController.togglePlayPause()}
        onPrevious={() => handleStepStation(-1)}
        onNext={() => handleStepStation(1)}
        onRandom={handleRandomStation}
        onRetry={() => void intelligenceEngine.manualRetry()}
        onSelectAlternative={(station) => handleSelectStation(station, true)}
        onToggleFavourite={handleToggleFavourite}
        onLocate={(station) => {
          if (orbitalPhase === 'cabin') {
            handleReturnToPlanet()
          }
          flyToCoordinates(station.latitude, station.longitude)
          setSelectedStation(station)
        }}
        onVolumeChange={handleVolumeChange}
        onToggleMute={handleToggleMute}
      />

      <BootOverlay
        visible={showBoot && !showOnboarding}
        stationCount={stations.length}
        onSkip={() => setShowBoot(false)}
      />

      {/* SONORA 3.0 First-Time Explorer Onboarding Sequence */}
      {explorerReady && showOnboarding && (
        <ExplorerOnboardingModal
          open={showOnboarding}
          onComplete={handleCompleteOnboarding}
        />
      )}

      {/* Returning Explorer Greeting */}
      <WelcomeBackBanner
        profile={explorerProfile}
        visible={welcomeBackVisible}
        onDismiss={() => setShowWelcomeBack(false)}
        onOpenProfile={() => {
          setShowWelcomeBack(false)
          setProfileOpen(true)
        }}
      />

      {/* Real-Time Achievement Unlock Toast */}
      <AchievementToast
        achievement={unlockedToast}
        onDismiss={() => setUnlockedToast(null)}
        onOpenProfile={() => {
          setUnlockedToast(null)
          setProfileOpen(true)
        }}
      />

      {/* Lazy-Loaded Personal Spacecraft Explorer Profile Terminal */}
      {profileOpen && (
        <Suspense fallback={null}>
          <LazyExplorerProfileTerminal
            open={profileOpen}
            profile={explorerProfile}
            summary={listeningSummary}
            favourites={favourites}
            recommendations={explorerRecommendations}
            consent={guardianConsent}
            storageBackend={storageBackend}
            onClose={() => setProfileOpen(false)}
            onUpdateName={handleUpdateExplorerName}
            onUpdateAvatar={handleUpdateExplorerAvatar}
            onSelectStation={(station) => handleSelectStation(station, true)}
            onResetHistory={handleResetListeningHistory}
            onExportData={handleExportExplorerData}
            onDeleteProfile={handleDeleteExplorerProfile}
            onOpenGuardian={() => {
              setReportTargetStation(null)
              setGuardianOpen(true)
            }}
          />
        </Suspense>
      )}

      {/* Lazy-Loaded SONORA Guardian Centre */}
      {guardianOpen && (
        <Suspense fallback={null}>
          <LazyGuardianCentre
            open={guardianOpen}
            initialReportStation={reportTargetStation}
            profile={explorerProfile}
            consent={guardianConsent}
            storageBackend={storageBackend}
            storageError={storageError}
            history={listeningHistory}
            reports={stationReports}
            analyticsAggregate={analyticsAggregate}
            currentStation={playback.station ?? selectedStation}
            onClose={() => {
              setGuardianOpen(false)
              setReportTargetStation(null)
            }}
            onUpdateConsent={handleUpdateConsent}
            onExportData={handleExportExplorerData}
            onDeleteHistoryItem={handleDeleteHistoryItem}
            onClearHistory={handleResetListeningHistory}
            onResetAppSettings={handleResetAppSettings}
            onDeleteProfile={handleDeleteExplorerProfile}
            onSubmitStationReport={handleSubmitStationReport}
            onDeleteStationReport={handleDeleteStationReport}
          />
        </Suspense>
      )}
    </div>
  )
}
