// SPDX-License-Identifier: MIT OR Apache-2.0
// Copyright (c) 2026 GROGU STUDIOS

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowDownLeft,
  BookOpen,
  Radio,
  Sparkles,
  Users,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react'
import type { PlaybackState } from '../core/types'
import { CabinSoundEngine } from './cabinAudio'
import { CrewManifestTerminal } from './terminals/CrewManifestTerminal'
import { FlightManualTerminal } from './terminals/FlightManualTerminal'
import { VisionTerminal } from './terminals/VisionTerminal'

type ActiveTerminal = 'crew' | 'vision' | 'manual' | null
type WelcomeState = 'visible' | 'dismissing' | 'dismissed'

const WELCOME_FADE_MS = 320

interface SpacecraftCabinProps {
  visible: boolean
  playback: PlaybackState
  onReturnToPlanet: () => void
}

/**
 * SONORA-01 Physical Orbital Observation Deck.
 * Three spatial layers:
 * 1. Foreground: Curved titanium window frames, overhead structural ribs, layered metallic
 *    bulkhead panels, recessed technical bays, integrated lighting strips, side consoles.
 * 2. Midground: Multi-layered panoramic viewport glass with reflections, Earthshine blue
 *    glow, floating holographic welcome projection, and 3 interactive spacecraft terminals.
 * 3. Background: The live enhanced 4K NASA Earth 2.0 + dynamic space rendered beneath.
 */
export function SpacecraftCabin({
  visible,
  playback,
  onReturnToPlanet,
}: SpacecraftCabinProps) {
  const [activeTerminal, setActiveTerminal] = useState<ActiveTerminal>(null)
  const [welcomeState, setWelcomeState] = useState<WelcomeState>('visible')
  const [sfxMuted, setSfxMuted] = useState(false)
  const [sfxVolume, setSfxVolume] = useState(0.32)
  const dismissTimerRef = useRef<number | null>(null)

  const soundEngine = useMemo(() => new CabinSoundEngine(), [])

  const clearDismissTimer = useCallback(() => {
    if (dismissTimerRef.current !== null) {
      window.clearTimeout(dismissTimerRef.current)
      dismissTimerRef.current = null
    }
  }, [])

  const handleDismissWelcome = useCallback(() => {
    setWelcomeState((prev) => {
      if (prev !== 'visible') return prev
      clearDismissTimer()
      dismissTimerRef.current = window.setTimeout(() => {
        dismissTimerRef.current = null
        setWelcomeState('dismissed')
      }, WELCOME_FADE_MS)
      return 'dismissing'
    })
  }, [clearDismissTimer])

  useEffect(() => {
    if (visible) {
      soundEngine.setVolume(sfxVolume)
      soundEngine.setMuted(sfxMuted)
      soundEngine.playAirlockEntry()
      soundEngine.startAmbientHum()
    } else {
      clearDismissTimer()
      soundEngine.stopAmbientHum()
      setActiveTerminal(null)
      setWelcomeState('visible')
    }
  }, [visible, soundEngine, clearDismissTimer]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    return () => {
      clearDismissTimer()
      soundEngine.dispose()
    }
  }, [soundEngine, clearDismissTimer])

  useEffect(() => {
    if (!visible) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && activeTerminal) {
        setActiveTerminal(null)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [visible, activeTerminal])

  if (!visible) return null

  const openTerminal = (term: ActiveTerminal) => {
    soundEngine.playTerminalChime()
    if (welcomeState === 'dismissing') {
      clearDismissTimer()
      setWelcomeState('dismissed')
    }
    setActiveTerminal((prev) => (prev === term ? null : term))
  }

  const handleReturn = () => {
    clearDismissTimer()
    soundEngine.playExitPulse()
    soundEngine.stopAmbientHum()
    setActiveTerminal(null)
    onReturnToPlanet()
  }

  return (
    <div
      className="cabin-shell"
      role="region"
      aria-label="SONORA-01 Orbital Observation Deck"
    >
      {/* LAYER 1 & 2: Physical Spacecraft Architecture + Multi-Layered Panoramic Viewport */}
      <div className="cabin-architecture" aria-hidden="true">
        {/* Atmospheric blue Earthshine light cast into the cabin interior */}
        <div className="cabin-earthshine-glow" />

        {/* Overhead curved titanium canopy bulkhead + structural ribs */}
        <div className="cabin-canopy-hull">
          <div className="canopy-rib left" />
          <div className="canopy-rib center" />
          <div className="canopy-rib right" />
          <div className="canopy-light-strip" />
        </div>

        {/* Left curved titanium bulkhead wall + recessed compartment + side console */}
        <div className="cabin-bulkhead left">
          <div className="bulkhead-rib" />
          <div className="bulkhead-bay">
            <span className="bay-led emerald" />
            <span className="bay-label mono">PWR · 98.4%</span>
            <span className="bay-label mono">BUS · NOMINAL</span>
          </div>
          <div className="side-console-pod mono">
            <div className="pod-head">ORBITAL TELEMETRY</div>
            <div className="pod-row">
              <span>ALT</span>
              <b>422.4 KM</b>
            </div>
            <div className="pod-row">
              <span>VEL</span>
              <b>7.66 KM/S</b>
            </div>
            <div className="pod-row">
              <span>INCL</span>
              <b>24.1°</b>
            </div>
          </div>
        </div>

        {/* Right curved titanium bulkhead wall + recessed bay + comms console */}
        <div className="cabin-bulkhead right">
          <div className="bulkhead-rib" />
          <div className="bulkhead-bay">
            <span className="bay-led cyan" />
            <span className="bay-label mono">COMMS · LOCK</span>
            <span className="bay-label mono">LINK · ACTIVE</span>
          </div>
          <div className="side-console-pod mono">
            <div className="pod-head">CUPOLA ENVIRONMENT</div>
            <div className="pod-row">
              <span>CABIN</span>
              <b>101.3 kPa</b>
            </div>
            <div className="pod-row">
              <span>TEMP</span>
              <b>21.4 °C</b>
            </div>
            <div className="pod-row">
              <span>SHIELD</span>
              <b>NOMINAL</b>
            </div>
          </div>
        </div>

        {/* Curved multi-layered glass viewport reflection + subtle orbital pitch reticle */}
        <div className="cabin-glass-bezel">
          <div className="cabin-glass-sheen" />
          <div className="cabin-hud-reticle" />
        </div>

        {/* Subtle restrained ambient dust motes catching Earthshine */}
        <div className="cabin-ambient-particles">
          <i />
          <i />
          <i />
          <i />
          <i />
          <i />
        </div>

        {/* Foreground lower deck floor structure & recessed lighting edge */}
        <div className="cabin-floor-deck">
          <div className="floor-seam" />
        </div>
      </div>

      {/* Top Spacecraft Bulkhead Telemetry Header */}
      <header className="cabin-top-bar">
        <div className="cabin-id-badge">
          <span className="live-dot" />
          <div>
            <strong>SONORA-01 // OBSERVATION DECK</strong>
            <small className="mono">
              ORBITAL COMMUNICATIONS VESSEL · ALT 422 KM · STATUS: OPERATIONAL
            </small>
          </div>
        </div>

        <div className="cabin-top-controls">
          {playback.station && (
            <div
              className="cabin-radio-pill"
              title="Radio playback stays live while exploring SONORA-01"
            >
              <Radio size={12} className="cabin-radio-icon" />
              <span>
                {playback.status === 'playing'
                  ? 'ON AIR'
                  : playback.status.toUpperCase()}{' '}
                · <b>{playback.station.name}</b>
              </span>
            </div>
          )}

          <div className="cabin-sfx-control" title="Spacecraft cabin SFX volume">
            <button
              type="button"
              className="cabin-sfx-btn"
              onClick={() => {
                const next = !sfxMuted
                setSfxMuted(next)
                soundEngine.setMuted(next)
              }}
              aria-label={
                sfxMuted
                  ? 'Unmute spacecraft sound effects'
                  : 'Mute spacecraft sound effects'
              }
            >
              {sfxMuted || sfxVolume === 0 ? (
                <VolumeX size={14} />
              ) : (
                <Volume2 size={14} />
              )}
            </button>
            <input
              type="range"
              min={0}
              max={0.8}
              step={0.04}
              value={sfxMuted ? 0 : sfxVolume}
              onChange={(e) => {
                const val = Number(e.target.value)
                setSfxVolume(val)
                setSfxMuted(val === 0)
                soundEngine.setVolume(val)
                soundEngine.setMuted(val === 0)
              }}
              aria-label="Spacecraft ambient sound effects volume"
              className="cabin-sfx-slider"
            />
          </div>

          <button
            type="button"
            className="return-planet-btn"
            onClick={handleReturn}
          >
            <ArrowDownLeft size={15} />
            <span>RETURN TO PLANET</span>
          </button>
        </div>
      </header>

      {/* Midground Floating Holographic Welcome Projection OR Active Terminal */}
      <div className="cabin-stage">
        {!activeTerminal && welcomeState !== 'dismissed' && (
          <div
            className={
              welcomeState === 'dismissing'
                ? 'holo-welcome-projection dismissing'
                : 'holo-welcome-projection'
            }
            aria-hidden={welcomeState === 'dismissing'}
          >
            <button
              type="button"
              className="holo-welcome-close-btn"
              onClick={handleDismissWelcome}
              aria-label="Dismiss welcome message"
              title="Dismiss welcome message"
            >
              <X size={14} aria-hidden="true" />
            </button>
            <div className="holo-projection-header mono">
              <span className="live-dot" />
              <span>SONORA-01</span>
              <span className="sep">//</span>
              <span>OBSERVATION DECK</span>
            </div>
            <h1>WELCOME ABOARD, EXPLORER.</h1>
            <p className="holo-welcome-lead">
              You have travelled millions of signals to reach this point.
            </p>
            <p className="holo-welcome-sub">
              Take a moment. Look outside.
              <br />
              Somewhere down there, the world is broadcasting.
            </p>
          </div>
        )}

        {activeTerminal === 'crew' && (
          <CrewManifestTerminal onClose={() => setActiveTerminal(null)} />
        )}
        {activeTerminal === 'vision' && (
          <VisionTerminal
            onClose={() => setActiveTerminal(null)}
            onChapterNavigate={() => soundEngine.playTerminalChime()}
          />
        )}
        {activeTerminal === 'manual' && (
          <FlightManualTerminal
            onClose={() => setActiveTerminal(null)}
            onChapterNavigate={() => soundEngine.playTerminalChime()}
          />
        )}
      </div>

      {/* Three Interactive Spacecraft Holographic Terminals Dock */}
      <nav
        className="cabin-terminal-deck"
        aria-label="SONORA-01 Holographic Terminals"
      >
        <button
          type="button"
          className={
            activeTerminal === 'crew'
              ? 'terminal-pedestal active'
              : 'terminal-pedestal'
          }
          onClick={() => openTerminal('crew')}
        >
          <span className="pedestal-code mono">TERMINAL 01</span>
          <div className="pedestal-main">
            <Users size={16} />
            <div>
              <strong>FOUNDING CREW</strong>
              <small>The Minds Behind the Mission</small>
            </div>
          </div>
        </button>

        <button
          type="button"
          className={
            activeTerminal === 'vision'
              ? 'terminal-pedestal active'
              : 'terminal-pedestal'
          }
          onClick={() => openTerminal('vision')}
        >
          <span className="pedestal-code mono">TERMINAL 02</span>
          <div className="pedestal-main">
            <Sparkles size={16} />
            <div>
              <strong>MISSION ARCHIVES</strong>
              <small>Why We Built SONORA</small>
            </div>
          </div>
        </button>

        <button
          type="button"
          className={
            activeTerminal === 'manual'
              ? 'terminal-pedestal active'
              : 'terminal-pedestal'
          }
          onClick={() => openTerminal('manual')}
        >
          <span className="pedestal-code mono">TERMINAL 03</span>
          <div className="pedestal-main">
            <BookOpen size={16} />
            <div>
              <strong>SONORA OPERATIONS MANUAL</strong>
              <small>8-Chapter Spacecraft Flight Guide</small>
            </div>
          </div>
        </button>
      </nav>
    </div>
  )
}
