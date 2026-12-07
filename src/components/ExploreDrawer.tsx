import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  Compass,
  Globe2,
  Heart,
  History,
  Play,
  Radio,
  Trash2,
  X,
} from 'lucide-react'
import type { PlaybackState, RadioStation, RecentPlayEntry } from '../core/types'

export type DrawerTab = 'discover' | 'countries' | 'favourites' | 'recent'

interface ExploreDrawerProps {
  open: boolean
  activeTab: DrawerTab
  onTabChange: (tab: DrawerTab) => void
  onClose: () => void
  stations: RadioStation[]
  featuredStations: RadioStation[]
  favourites: RadioStation[]
  recent: RecentPlayEntry[]
  playback: PlaybackState
  favouriteIds: Set<string>
  isStationDeprioritized: (stationId: string) => boolean
  onSelectStation: (station: RadioStation) => void
  onToggleFavourite: (station: RadioStation) => void
  onClearRecent: () => void
}

const GENRE_FILTERS: Array<{ id: string; label: string; match: string[] }> = [
  { id: 'all', label: 'All', match: [] },
  { id: 'jazz', label: 'Jazz', match: ['jazz', 'swing', 'bossa'] },
  { id: 'electronic', label: 'Electronic', match: ['electronic', 'house', 'techno', 'dance', 'club'] },
  { id: 'indie', label: 'Indie', match: ['indie', 'alternative', 'eclectic'] },
  { id: 'ambient', label: 'Ambient', match: ['ambient', 'chill', 'downtempo', 'lounge', 'space'] },
  { id: 'rock', label: 'Rock', match: ['rock', 'metal', 'punk', 'classic rock'] },
  { id: 'classical', label: 'Classical', match: ['classical', 'orchestral', 'instrumental'] },
  { id: 'pop', label: 'Pop', match: ['pop', 'hits', 'kpop', 'jpop'] },
  { id: 'soul', label: 'Soul & Funk', match: ['soul', 'funk', 'rnb', 'groove', 'blues'] },
  { id: 'world', label: 'World', match: ['world', 'latin', 'afrobeats', 'bollywood', 'mpb'] },
  { id: 'news', label: 'News & Talk', match: ['news', 'talk', 'public radio', 'culture'] },
  { id: 'hiphop', label: 'Hip-Hop', match: ['hip-hop', 'hiphop', 'rap', 'urban'] },
]

function formatRelativeTime(timestamp: number): string {
  const diffSec = Math.max(1, Math.floor((Date.now() - timestamp) / 1000))
  if (diffSec < 60) return 'just now'
  const diffMin = Math.floor(diffSec / 60)
  if (diffMin < 60) return `${diffMin}m ago`
  const diffHr = Math.floor(diffMin / 60)
  if (diffHr < 24) return `${diffHr}h ago`
  return `${Math.floor(diffHr / 24)}d ago`
}

export function ExploreDrawer({
  open,
  activeTab,
  onTabChange,
  onClose,
  stations,
  featuredStations,
  favourites,
  recent,
  playback,
  favouriteIds,
  isStationDeprioritized,
  onSelectStation,
  onToggleFavourite,
  onClearRecent,
}: ExploreDrawerProps) {
  const [genreId, setGenreId] = useState('all')
  const [selectedCountry, setSelectedCountry] = useState<string | null>(null)
  const genreScrollRef = useRef<HTMLDivElement | null>(null)
  const [canScrollLeft, setCanScrollLeft] = useState(false)
  const [canScrollRight, setCanScrollRight] = useState(true)

  const updateScrollShadows = useCallback(() => {
    const el = genreScrollRef.current
    if (!el) return
    setCanScrollLeft(el.scrollLeft > 4)
    setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 4)
  }, [])

  useEffect(() => {
    if (!open || activeTab !== 'discover') return
    const raf = requestAnimationFrame(updateScrollShadows)
    window.addEventListener('resize', updateScrollShadows)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('resize', updateScrollShadows)
    }
  }, [open, activeTab, updateScrollShadows])

  const scrollGenresBy = (delta: number) => {
    const el = genreScrollRef.current
    if (!el) return
    el.scrollBy({ left: delta, behavior: 'smooth' })
  }

  const handleGenreWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    const el = genreScrollRef.current
    if (!el) return
    // Translate vertical mouse-wheel scrolling into smooth horizontal genre scrolling
    if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
      e.preventDefault()
      el.scrollLeft += e.deltaY * 1.1
      updateScrollShadows()
    }
  }

  const handleGenreKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return
    e.preventDefault()
    const idx = GENRE_FILTERS.findIndex((g) => g.id === genreId)
    const nextIdx =
      e.key === 'ArrowRight'
        ? (idx + 1) % GENRE_FILTERS.length
        : (idx - 1 + GENRE_FILTERS.length) % GENRE_FILTERS.length
    const nextGenre = GENRE_FILTERS[nextIdx]
    setGenreId(nextGenre.id)
    const buttons = genreScrollRef.current?.querySelectorAll<HTMLButtonElement>(
      'button[data-genre]',
    )
    const targetBtn = buttons?.[nextIdx]
    targetBtn?.focus()
    targetBtn?.scrollIntoView({
      behavior: 'smooth',
      inline: 'center',
      block: 'nearest',
    })
  }

  const filteredDiscover = useMemo(() => {
    if (genreId === 'all') return featuredStations
    const filter = GENRE_FILTERS.find((g) => g.id === genreId)
    if (!filter) return featuredStations
    return stations
      .filter((s) => {
        const lowerName = s.name.toLowerCase()
        return filter.match.some(
          (kw) =>
            s.tags.some((t) => t.includes(kw)) || lowerName.includes(kw),
        )
      })
      .slice(0, 50)
  }, [genreId, featuredStations, stations])

  const countries = useMemo(() => {
    const map = new Map<string, RadioStation[]>()
    for (const s of stations) {
      const name = s.country || 'International'
      const list = map.get(name)
      if (list) list.push(s)
      else map.set(name, [s])
    }
    return Array.from(map.entries())
      .map(([country, list]) => ({ country, count: list.length, stations: list }))
      .sort((a, b) => b.count - a.count)
  }, [stations])

  const countryStations = useMemo(() => {
    if (!selectedCountry) return []
    return (
      countries.find((c) => c.country === selectedCountry)?.stations.slice(0, 60) ??
      []
    )
  }, [countries, selectedCountry])

  if (!open) return null

  const renderStationItem = (station: RadioStation, subtitleExtra?: string) => {
    const isCurrent = playback.station?.id === station.id
    const isPlaying = isCurrent && playback.status === 'playing'
    const isFav = favouriteIds.has(station.id)
    const isUnstable = isStationDeprioritized(station.id)

    return (
      <div
        key={station.id}
        className={
          isCurrent
            ? 'station-row active'
            : isUnstable
              ? 'station-row unstable'
              : 'station-row'
        }
      >
        <button
          type="button"
          className="station-row-main"
          onClick={() => onSelectStation(station)}
        >
          <span className="row-status-icon">
            {isPlaying ? (
              <Radio size={14} className="pulse-icon" />
            ) : isUnstable ? (
              <AlertTriangle size={13} />
            ) : (
              <Play size={13} />
            )}
          </span>
          <span className="row-text">
            <strong>{station.name}</strong>
            <small>
              {[station.city || station.state, station.country]
                .filter(Boolean)
                .join(' · ')}
              {isUnstable
                ? ' · Recently timed out'
                : subtitleExtra
                  ? ` · ${subtitleExtra}`
                  : ''}
            </small>
          </span>
        </button>
        <button
          type="button"
          className={isFav ? 'row-fav-btn active' : 'row-fav-btn'}
          onClick={() => onToggleFavourite(station)}
          aria-label={isFav ? 'Remove from favourites' : 'Add to favourites'}
        >
          <Heart size={13} fill={isFav ? 'currentColor' : 'none'} />
        </button>
      </div>
    )
  }

  return (
    <aside
      className="floating-panel explore-drawer"
      aria-label="Radio directory and library"
    >
      <div className="panel-header compact">
        <div className="drawer-tabs" role="tablist" aria-label="Library sections">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'discover'}
            className={activeTab === 'discover' ? 'drawer-tab active' : 'drawer-tab'}
            onClick={() => onTabChange('discover')}
          >
            <Compass size={13} />
            <span>Discover</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'countries'}
            className={activeTab === 'countries' ? 'drawer-tab active' : 'drawer-tab'}
            onClick={() => onTabChange('countries')}
          >
            <Globe2 size={13} />
            <span>Countries</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'favourites'}
            className={
              activeTab === 'favourites' ? 'drawer-tab active' : 'drawer-tab'
            }
            onClick={() => onTabChange('favourites')}
          >
            <Heart size={13} />
            <span>{favourites.length > 0 ? `Saved (${favourites.length})` : 'Saved'}</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'recent'}
            className={activeTab === 'recent' ? 'drawer-tab active' : 'drawer-tab'}
            onClick={() => onTabChange('recent')}
          >
            <History size={13} />
            <span>Recent</span>
          </button>
        </div>

        <button
          type="button"
          className="panel-close-btn"
          onClick={onClose}
          aria-label="Close directory panel"
        >
          <X size={16} />
        </button>
      </div>

      {activeTab === 'discover' && (
        <div className="drawer-body">
          {/* Full horizontal genre navigation with wheel, trackpad, touch, arrows & keyboard support */}
          <div className="genre-bar-shell">
            {canScrollLeft && (
              <button
                type="button"
                className="genre-scroll-arrow left"
                onClick={() => scrollGenresBy(-160)}
                aria-label="Scroll genres left"
              >
                <ChevronLeft size={14} />
              </button>
            )}

            <div
              ref={genreScrollRef}
              className="genre-strip"
              role="radiogroup"
              aria-label="Filter stations by genre"
              onScroll={updateScrollShadows}
              onWheel={handleGenreWheel}
              onKeyDown={handleGenreKeyDown}
            >
              {GENRE_FILTERS.map((item) => {
                const selected = genreId === item.id
                return (
                  <button
                    key={item.id}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    data-genre={item.id}
                    className={selected ? 'chip-btn active' : 'chip-btn'}
                    onClick={(e) => {
                      setGenreId(item.id)
                      e.currentTarget.scrollIntoView({
                        behavior: 'smooth',
                        inline: 'nearest',
                        block: 'nearest',
                      })
                    }}
                  >
                    {item.label}
                  </button>
                )
              })}
            </div>

            {canScrollRight && (
              <button
                type="button"
                className="genre-scroll-arrow right"
                onClick={() => scrollGenresBy(160)}
                aria-label="Scroll genres right"
              >
                <ChevronRight size={14} />
              </button>
            )}
          </div>

          <div className="list-section-header">
            <span>
              {genreId === 'all'
                ? 'FEATURED SIGNALS'
                : `${GENRE_FILTERS.find((g) => g.id === genreId)?.label.toUpperCase()} SIGNALS`}
            </span>
            <span className="count-pill">{filteredDiscover.length}</span>
          </div>

          <div className="station-scroll-list">
            {filteredDiscover.length === 0 ? (
              <div className="empty-panel-msg">
                No active signals matched this genre. Try another genre or use the top search bar.
              </div>
            ) : (
              filteredDiscover.map((s) => renderStationItem(s, s.tags[0]))
            )}
          </div>
        </div>
      )}

      {activeTab === 'countries' && (
        <div className="drawer-body">
          {selectedCountry ? (
            <>
              <div className="country-back-bar">
                <button
                  type="button"
                  className="chip-btn"
                  onClick={() => setSelectedCountry(null)}
                >
                  ← All Countries
                </button>
                <span className="country-heading">
                  {selectedCountry} ({countryStations.length})
                </span>
              </div>
              <div className="station-scroll-list">
                {countryStations.map((s) => renderStationItem(s, s.tags[0]))}
              </div>
            </>
          ) : (
            <div className="station-scroll-list">
              {countries.map((item) => (
                <button
                  key={item.country}
                  type="button"
                  className="country-row"
                  onClick={() => setSelectedCountry(item.country)}
                >
                  <strong>{item.country}</strong>
                  <span className="count-pill">{item.count}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === 'favourites' && (
        <div className="drawer-body">
          {favourites.length === 0 ? (
            <div className="empty-panel-msg">
              No saved stations yet. Tap the heart icon on any frequency to keep it here.
            </div>
          ) : (
            <div className="station-scroll-list">
              {favourites.map((s) => renderStationItem(s, s.tags[0]))}
            </div>
          )}
        </div>
      )}

      {activeTab === 'recent' && (
        <div className="drawer-body">
          {recent.length > 0 && (
            <div className="list-section-header">
              <span>RECENTLY PLAYED</span>
              <button
                type="button"
                className="text-action-btn"
                onClick={onClearRecent}
              >
                <Trash2 size={11} />
                <span>Clear</span>
              </button>
            </div>
          )}
          {recent.length === 0 ? (
            <div className="empty-panel-msg">
              Stations you listen to will appear here for quick tuning.
            </div>
          ) : (
            <div className="station-scroll-list">
              {recent.map((entry) =>
                renderStationItem(entry.station, formatRelativeTime(entry.playedAt)),
              )}
            </div>
          )}
        </div>
      )}
    </aside>
  )
}
