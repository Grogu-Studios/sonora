import { useEffect, useRef, useState } from 'react'
import {
  Activity,
  Cloud,
  Globe,
  Map,
  Minus,
  Moon,
  Orbit,
  Plus,
  RotateCcw,
  Shuffle,
  SlidersHorizontal,
  Sun,
} from 'lucide-react'
import type { GraphicsProfile } from '../core/types'

interface GlobeControlsProps {
  viewMode: '3d' | '2d'
  webglAvailable: boolean
  autoRotate: boolean
  dayNightLighting: boolean
  showClouds: boolean
  graphicsProfile: GraphicsProfile
  adaptiveResolution: boolean
  showPerfHud: boolean
  onZoomIn: () => void
  onZoomOut: () => void
  onResetView: () => void
  onRandomStation: () => void
  onToggleAutoRotate: () => void
  onToggleDayNight: () => void
  onToggleClouds: () => void
  onToggleViewMode: () => void
  onChangeGraphicsProfile: (profile: GraphicsProfile) => void
  onToggleAdaptiveResolution: () => void
  onTogglePerfHud: () => void
}

const PROFILES: Array<{ id: GraphicsProfile; label: string; desc: string }> = [
  { id: 'ultra', label: 'Ultra', desc: '4K NASA · Relief · 200Hz' },
  { id: 'balanced', label: 'Balanced', desc: '4K Day · Optimised GPU' },
  { id: 'performance', label: 'Perf', desc: '2K Fast · Low GPU load' },
]

export function GlobeControls({
  viewMode,
  webglAvailable,
  autoRotate,
  dayNightLighting,
  showClouds,
  graphicsProfile,
  adaptiveResolution,
  showPerfHud,
  onZoomIn,
  onZoomOut,
  onResetView,
  onRandomStation,
  onToggleAutoRotate,
  onToggleDayNight,
  onToggleClouds,
  onToggleViewMode,
  onChangeGraphicsProfile,
  onToggleAdaptiveResolution,
  onTogglePerfHud,
}: GlobeControlsProps) {
  const [settingsOpen, setSettingsOpen] = useState(false)
  const containerRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    if (!settingsOpen) return
    const onPointerDown = (e: PointerEvent) => {
      if (!containerRef.current?.contains(e.target as Node)) {
        setSettingsOpen(false)
      }
    }
    window.addEventListener('pointerdown', onPointerDown)
    return () => window.removeEventListener('pointerdown', onPointerDown)
  }, [settingsOpen])

  return (
    <div className="globe-hud-anchor" ref={containerRef}>
      {settingsOpen && (
        <div
          className="graphics-popover"
          role="dialog"
          aria-label="Graphics and performance settings"
        >
          <div className="popover-eyebrow">GRAPHICS PROFILE</div>
          <div className="profile-selector" role="radiogroup" aria-label="Graphics quality">
            {PROFILES.map((p) => (
              <button
                key={p.id}
                type="button"
                role="radio"
                aria-checked={graphicsProfile === p.id}
                className={
                  graphicsProfile === p.id ? 'profile-option active' : 'profile-option'
                }
                onClick={() => onChangeGraphicsProfile(p.id)}
              >
                <strong>{p.label}</strong>
                <small>{p.desc}</small>
              </button>
            ))}
          </div>

          <div className="popover-divider" />

          <label className="toggle-row">
            <span>Adaptive Resolution</span>
            <input
              type="checkbox"
              checked={adaptiveResolution}
              onChange={onToggleAdaptiveResolution}
            />
          </label>

          <label className="toggle-row">
            <span>
              Performance HUD <kbd>Shift+P</kbd>
            </span>
            <input
              type="checkbox"
              checked={showPerfHud}
              onChange={onTogglePerfHud}
            />
          </label>
        </div>
      )}

      <div className="globe-hud-rail" role="toolbar" aria-label="Globe controls">
        <button
          type="button"
          className="hud-btn accent"
          onClick={onRandomStation}
          title="Random global frequency"
          aria-label="Tune into a random global frequency"
        >
          <Shuffle size={15} />
        </button>

        {viewMode === '3d' && (
          <>
            <div className="hud-divider" />
            <button
              type="button"
              className="hud-btn"
              onClick={onZoomIn}
              title="Zoom in"
              aria-label="Zoom in"
            >
              <Plus size={15} />
            </button>
            <button
              type="button"
              className="hud-btn"
              onClick={onZoomOut}
              title="Zoom out"
              aria-label="Zoom out"
            >
              <Minus size={15} />
            </button>
            <button
              type="button"
              className="hud-btn"
              onClick={onResetView}
              title="Reset globe view"
              aria-label="Reset globe view"
            >
              <RotateCcw size={14} />
            </button>
            <div className="hud-divider" />
            <button
              type="button"
              className={dayNightLighting ? 'hud-btn active' : 'hud-btn'}
              onClick={onToggleDayNight}
              title={
                dayNightLighting
                  ? 'Live solar day/night lighting (click for full daylight)'
                  : 'Full daylight mode (click for live day/night)'
              }
              aria-label="Toggle live day and night solar lighting"
              aria-pressed={dayNightLighting}
            >
              {dayNightLighting ? <Moon size={14} /> : <Sun size={14} />}
            </button>
            <button
              type="button"
              className={showClouds ? 'hud-btn active' : 'hud-btn'}
              onClick={onToggleClouds}
              title={showClouds ? 'Hide cloud layer' : 'Show cloud layer'}
              aria-label="Toggle Earth cloud layer"
              aria-pressed={showClouds}
            >
              <Cloud size={14} />
            </button>
            <button
              type="button"
              className={autoRotate ? 'hud-btn active' : 'hud-btn'}
              onClick={onToggleAutoRotate}
              title={
                autoRotate
                  ? 'Pause Earth auto-rotation'
                  : 'Enable Earth auto-rotation'
              }
              aria-label="Toggle Earth auto-rotation"
              aria-pressed={autoRotate}
            >
              <Orbit size={14} />
            </button>
          </>
        )}

        <div className="hud-divider" />
        <button
          type="button"
          className={settingsOpen ? 'hud-btn active' : 'hud-btn'}
          onClick={() => setSettingsOpen((prev) => !prev)}
          title={`Graphics profile (${graphicsProfile.toUpperCase()}) & settings`}
          aria-label="Open graphics and performance settings"
          aria-expanded={settingsOpen}
        >
          <SlidersHorizontal size={14} />
        </button>

        <button
          type="button"
          className={showPerfHud ? 'hud-btn active' : 'hud-btn'}
          onClick={onTogglePerfHud}
          title="Toggle live FPS & performance HUD (Shift+P)"
          aria-label="Toggle performance overlay"
          aria-pressed={showPerfHud}
        >
          <Activity size={14} />
        </button>

        {webglAvailable && (
          <button
            type="button"
            className={viewMode === '2d' ? 'hud-btn active' : 'hud-btn'}
            onClick={onToggleViewMode}
            title={
              viewMode === '3d'
                ? 'Switch to 2D satellite map'
                : 'Switch to 3D globe'
            }
            aria-label={
              viewMode === '3d' ? 'Switch to 2D map' : 'Switch to 3D globe'
            }
          >
            {viewMode === '3d' ? <Map size={14} /> : <Globe size={14} />}
          </button>
        )}
      </div>
    </div>
  )
}
