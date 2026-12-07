import { useEffect, useRef, useState } from 'react'
import { Loader2, MapPin, Play, Radio, Search, X } from 'lucide-react'
import type { RadioStation } from '../core/types'

interface SearchBarProps {
  query: string
  onQueryChange: (q: string) => void
  results: RadioStation[]
  isSearchingRemote: boolean
  activeStationId: string | null
  onSelectStation: (station: RadioStation) => void
}

const QUICK_PLACES = [
  'Tokyo',
  'Paris',
  'London',
  'New York',
  'Mumbai',
  'Berlin',
  'Rio',
  'Sydney',
  'Jazz',
  'Ambient',
]

export function SearchBar({
  query,
  onQueryChange,
  results,
  isSearchingRemote,
  activeStationId,
  onSelectStation,
}: SearchBarProps) {
  const [open, setOpen] = useState(false)
  const containerRef = useRef<HTMLDivElement | null>(null)
  const inputRef = useRef<HTMLInputElement | null>(null)

  // Press "/" anywhere (outside inputs) to jump to search, Esc to close
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.key === '/' &&
        document.activeElement?.tagName !== 'INPUT' &&
        document.activeElement?.tagName !== 'TEXTAREA'
      ) {
        e.preventDefault()
        inputRef.current?.focus()
        setOpen(true)
      } else if (e.key === 'Escape') {
        setOpen(false)
        inputRef.current?.blur()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  // Close dropdown on outside click
  useEffect(() => {
    const onPointerDown = (e: PointerEvent) => {
      if (!containerRef.current?.contains(e.target as Node)) {
        setOpen(false)
      }
    }
    window.addEventListener('pointerdown', onPointerDown)
    return () => window.removeEventListener('pointerdown', onPointerDown)
  }, [])

  const handlePick = (station: RadioStation) => {
    onSelectStation(station)
    setOpen(false)
  }

  return (
    <div className="search-container" ref={containerRef}>
      <div className={open ? 'search-pill focused' : 'search-pill'}>
        <Search size={15} className="search-pill-icon" aria-hidden="true" />
        <input
          ref={inputRef}
          type="search"
          value={query}
          onChange={(e) => {
            onQueryChange(e.target.value)
            setOpen(true)
          }}
          onFocus={() => setOpen(true)}
          placeholder="Search stations, cities, countries, genres..."
          aria-label="Search radio stations, cities, countries, or genres"
          autoComplete="off"
        />
        {isSearchingRemote ? (
          <Loader2 size={14} className="spin search-spinner" aria-hidden="true" />
        ) : query ? (
          <button
            type="button"
            className="icon-clear-btn"
            onClick={() => {
              onQueryChange('')
              inputRef.current?.focus()
            }}
            aria-label="Clear search"
          >
            <X size={14} />
          </button>
        ) : (
          <kbd className="search-kbd" aria-hidden="true">
            /
          </kbd>
        )}
      </div>

      {open && (
        <div className="search-dropdown" role="listbox" aria-label="Search results">
          {!query.trim() ? (
            <div className="search-quick-section">
              <div className="dropdown-label">QUICK FREQUENCIES &amp; CITIES</div>
              <div className="quick-chip-grid">
                {QUICK_PLACES.map((place) => (
                  <button
                    key={place}
                    type="button"
                    className="chip-btn"
                    onClick={() => {
                      onQueryChange(place)
                      inputRef.current?.focus()
                    }}
                  >
                    {place}
                  </button>
                ))}
              </div>
            </div>
          ) : results.length === 0 ? (
            <div className="search-empty">
              {isSearchingRemote
                ? 'Scanning global radio directory...'
                : `No active signals found for "${query}". Try another city, country, or genre.`}
            </div>
          ) : (
            <div className="search-results-list">
              <div className="dropdown-label">
                <span>MATCHING SIGNALS ({results.length})</span>
                {isSearchingRemote && <span>SYNCING GLOBAL DIRECTORY…</span>}
              </div>
              {results.slice(0, 20).map((station) => {
                const isActive = station.id === activeStationId
                return (
                  <button
                    key={station.id}
                    type="button"
                    role="option"
                    aria-selected={isActive}
                    className={
                      isActive ? 'search-result-row active' : 'search-result-row'
                    }
                    onClick={() => handlePick(station)}
                  >
                    <span className="result-icon">
                      {isActive ? <Radio size={14} /> : <Play size={13} />}
                    </span>
                    <span className="result-main">
                      <strong>{station.name}</strong>
                      <small>
                        <MapPin size={11} aria-hidden="true" />
                        {[station.city || station.state, station.country]
                          .filter(Boolean)
                          .join(' · ')}
                        {station.tags[0] ? ` · ${station.tags[0]}` : ''}
                      </small>
                    </span>
                    {station.bitrate && (
                      <span className="result-badge">{station.bitrate}k</span>
                    )}
                  </button>
                )
              })}
            </div>
          )}
        </div>
      )}
    </div>
  )
}

