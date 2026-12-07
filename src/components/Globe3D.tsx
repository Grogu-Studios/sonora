// SPDX-License-Identifier: MIT OR Apache-2.0
// Copyright (c) 2026 GROGU STUDIOS

import {
  forwardRef,
  memo,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from 'react'
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { CELESTIAL_FACTS } from '../core/astronomy/celestialData'
import { computeSolarSystemSnapshot } from '../core/astronomy/ephemeris'
import { AstronomicalTimeController } from '../core/astronomy/timeController'
import type {
  AstronomicalTimeState,
  CelestialBodyId,
  SolarSystemSnapshot,
  TimeRatePreset,
  ZoomScaleZone,
} from '../core/astronomy/types'
import {
  findNearestCluster,
  formatCoordinates,
  latLonToVector3,
  vector3ToLatLon,
} from '../core/geo'
import type {
  GraphicsProfile,
  PerformanceMetrics,
  StationCluster,
} from '../core/types'
import {
  classifyZoomZone,
  createSolarSystem3D,
  type CelestialLabelPoint,
  type SolarSystem3DHandle,
} from '../cosmos/solarSystem3D'
import {
  createSonoraSatellite,
  type SonoraSatelliteHandle,
} from '../satellite/sonoraSatellite3D'
import { isSoftwareRendererName, prefersReducedMotion } from '../utils/webgl'

export type OrbitalViewPhase = 'planet' | 'entering' | 'cabin' | 'exiting'

export interface CosmosUiSnapshot {
  zoomZone: ZoomScaleZone
  cameraDistance: number
  timeState: AstronomicalTimeState
  ephemeris: SolarSystemSnapshot
  labels: CelestialLabelPoint[]
}

export interface Globe3DHandle {
  flyTo: (lat: number, lon: number, distance?: number) => void
  zoomIn: () => void
  zoomOut: () => void
  resetView: () => void
  returnToEarth: () => void
  zoomToZone: (zone: ZoomScaleZone) => void
  focusCelestialBody: (id: CelestialBodyId) => void
  setTimeRate: (rate: TimeRatePreset) => void
  toggleTimePause: () => void
  resetTimeToNow: () => void
  enterSatellite: () => void
  exitSatellite: () => void
  getSatelliteScreenPoint: () => { x: number; y: number; visible: boolean } | null
}

interface Globe3DProps {
  clusters: StationCluster[]
  totalSignals: number
  selectedClusterId: string | null
  activeStationCoords: { latitude: number; longitude: number } | null
  isPlaying: boolean
  autoRotate: boolean
  dayNightLighting: boolean
  showClouds: boolean
  showOrbits: boolean
  showCelestialLabels: boolean
  graphicsProfile: GraphicsProfile
  adaptiveResolution: boolean
  showPerfHud: boolean
  paused?: boolean
  orbitalPhase: OrbitalViewPhase
  onSelectCluster: (cluster: StationCluster) => void
  onSelectCelestialBody?: (id: CelestialBodyId | null) => void
  onCosmosUpdate?: (snapshot: CosmosUiSnapshot) => void
  onRequestEnterSatellite: () => void
  onSatelliteEntered: () => void
  onSatelliteExited: () => void
  onPerfMetrics?: (metrics: PerformanceMetrics) => void
  onReady?: () => void
  onWebGLError?: () => void
}

interface HoverState {
  kind: 'cluster'
  cluster: StationCluster
  x: number
  y: number
}

interface SatelliteHoverState {
  kind: 'satellite'
  x: number
  y: number
}

interface CelestialHoverState {
  kind: 'celestial'
  bodyId: CelestialBodyId
  x: number
  y: number
}

interface ProfileSpec {
  earthSegments: [number, number]
  cloudSegments: [number, number]
  atmosSegments: [number, number]
  maxDpr: number
  maxAniso: number
  dayTex: string
  nightTex: string
  specTex: string
  elevTex: string | null
  cloudsTex: string
  bumpStrength: number
  cloudShadowStrength: number
  is4kNight: boolean
  starCount: number
}

const PROFILE_SPECS: Record<GraphicsProfile, ProfileSpec> = {
  ultra: {
    earthSegments: [128, 96],
    cloudSegments: [96, 64],
    atmosSegments: [64, 48],
    maxDpr: 2.0,
    maxAniso: 16,
    dayTex: '/textures/earth_day_4k.webp',
    nightTex: '/textures/earth_night_4k.jpg',
    specTex: '/textures/earth_water_4k.webp',
    elevTex: '/textures/earth_elev_4k.webp',
    cloudsTex: '/textures/earth_clouds_4k.webp',
    bumpStrength: 0.25,
    cloudShadowStrength: 0.28,
    is4kNight: true,
    starCount: 3400,
  },
  balanced: {
    earthSegments: [96, 64],
    cloudSegments: [64, 48],
    atmosSegments: [48, 32],
    maxDpr: 1.5,
    maxAniso: 8,
    dayTex: '/textures/earth_day_4k.webp',
    nightTex: '/textures/earth_night_4k.jpg',
    specTex: '/textures/earth_water_4k.webp',
    elevTex: '/textures/earth_elev_4k.webp',
    cloudsTex: '/textures/earth_clouds.png',
    bumpStrength: 0.13,
    cloudShadowStrength: 0.18,
    is4kNight: true,
    starCount: 2200,
  },
  performance: {
    earthSegments: [64, 48],
    cloudSegments: [48, 32],
    atmosSegments: [32, 24],
    maxDpr: 1.0,
    maxAniso: 4,
    dayTex: '/textures/earth_day.jpg',
    nightTex: '/textures/earth_night.png',
    specTex: '/textures/earth_specular.jpg',
    elevTex: null,
    cloudsTex: '/textures/earth_clouds.png',
    bumpStrength: 0.0,
    cloudShadowStrength: 0.0,
    is4kNight: false,
    starCount: 1200,
  },
}

const EARTH_RADIUS = 1.0
const MARKER_ALTITUDE = 1.0065

const EARTH_VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vNormalWorld;
  varying vec3 vPositionWorld;

  void main() {
    vUv = uv;
    vec4 worldPos = modelMatrix * vec4(position, 1.0);
    vPositionWorld = worldPos.xyz;
    vNormalWorld = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`

const EARTH_FRAGMENT_SHADER = /* glsl */ `
  uniform sampler2D uDayMap;
  uniform sampler2D uNightMap;
  uniform sampler2D uSpecularMap;
  uniform sampler2D uElevMap;
  uniform sampler2D uCloudsMap;
  uniform vec3 uSunDir;
  uniform float uDayNightMix;
  uniform float uBumpStrength;
  uniform float uCloudShadowStrength;
  uniform float uCloudRotationU;
  uniform float uIs4kNight;

  varying vec2 vUv;
  varying vec3 vNormalWorld;
  varying vec3 vPositionWorld;

  float ditherNoise(vec2 fragCoord) {
    float n = fract(sin(dot(fragCoord, vec2(12.9898, 78.233))) * 43758.5453);
    return (n - 0.5) / 255.0;
  }

  void main() {
    vec3 N = normalize(vNormalWorld);
    vec3 V = normalize(cameraPosition - vPositionWorld);
    vec3 L = normalize(uSunDir);

    vec3 dayColor = texture2D(uDayMap, vUv).rgb;
    vec3 nightSample = texture2D(uNightMap, vUv).rgb;
    float specMask = texture2D(uSpecularMap, vUv).r;
    float landMask = 1.0 - smoothstep(0.25, 0.68, specMask);

    // Calibrated satellite topographic micro-relief (mountain ranges, valleys, coastlines)
    vec3 litN = N;
    float slopeDetail = 0.0;
    if (uBumpStrength > 0.01) {
      vec2 du = vec2(1.0 / 4096.0, 0.0);
      vec2 dv = vec2(0.0, 1.0 / 2048.0);
      float hL = texture2D(uElevMap, vUv - du).r;
      float hR = texture2D(uElevMap, vUv + du).r;
      float hD = texture2D(uElevMap, vUv - dv).r;
      float hU = texture2D(uElevMap, vUv + dv).r;
      vec3 up = abs(N.y) < 0.99 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0);
      vec3 T = normalize(cross(up, N));
      vec3 B = cross(N, T);
      float dx = hL - hR;
      float dy = hD - hU;
      slopeDetail = clamp(length(vec2(dx, dy)) * 6.0, 0.0, 1.0) * landMask;
      litN = normalize(N + (T * dx + B * dy) * (uBumpStrength * 10.5 * landMask));
    }

    // Subtle satellite color calibration: rich deep ocean + natural land contrast
    dayColor = pow(dayColor, vec3(0.97));
    vec3 oceanTint = mix(vec3(1.0), vec3(0.84, 0.96, 1.08), specMask * 0.42);
    dayColor *= oceanTint;
    // Slight ridge crispness on high-relief terrain without artificial sharpening
    dayColor *= (1.0 + slopeDetail * 0.08);

    float ndotlGeo = dot(N, L);
    float ndotlLit = dot(litN, L);
    float dayFactor = smoothstep(-0.15, 0.24, ndotlGeo);
    float effectiveDay = mix(1.0, dayFactor, uDayNightMix);

    float diffuse = max(ndotlLit, 0.0);
    float litIntensity = mix(0.95, 0.22 + 0.98 * diffuse, uDayNightMix);

    // Realistic cloud shadow projection cast onto sunlit surface
    float cloudShadow = 1.0;
    if (uCloudShadowStrength > 0.01 && effectiveDay > 0.05) {
      vec2 shadowUv = vec2(fract(vUv.x - uCloudRotationU + 0.0024), clamp(vUv.y - 0.0018, 0.0, 1.0));
      vec4 cTex = texture2D(uCloudsMap, shadowUv);
      float cDens = smoothstep(0.14, 0.85, cTex.a * max(cTex.r, cTex.g));
      cloudShadow = 1.0 - cDens * uCloudShadowStrength * effectiveDay;
    }

    // Physically inspired dual-lobe ocean specular reflection + grazing Fresnel sheen
    vec3 H = normalize(L + V);
    float specTight = pow(max(dot(N, H), 0.0), 76.0) * specMask * effectiveDay * cloudShadow;
    float specBroad = pow(max(dot(N, H), 0.0), 14.0) * specMask * effectiveDay * cloudShadow;
    float oceanFresnel = pow(1.0 - max(dot(N, V), 0.0), 4.0) * specMask * effectiveDay;
    vec3 specularColor =
      vec3(0.88, 0.96, 1.0) * specTight * 0.50 +
      vec3(0.20, 0.58, 0.82) * specBroad * 0.14 +
      vec3(0.18, 0.52, 0.78) * oceanFresnel * 0.18;

    // Night hemisphere: NASA Black Marble moonlight + warm golden city constellations
    vec3 nightColor;
    if (uIs4kNight > 0.5) {
      vec3 baseNight = nightSample * vec3(0.70, 0.84, 1.04) + dayColor * vec3(0.035, 0.06, 0.11);
      float warmCity = max(0.0, nightSample.r - nightSample.b * 0.68);
      float cityBoost = smoothstep(0.035, 0.40, warmCity);
      nightColor = baseNight + vec3(1.0, 0.77, 0.40) * cityBoost * 1.52;
    } else {
      vec3 baseNight = dayColor * vec3(0.09, 0.15, 0.24);
      float cityLuma = dot(nightSample, vec3(0.45, 0.45, 0.10));
      float cityMask = smoothstep(0.16, 0.62, cityLuma);
      nightColor = baseNight + vec3(1.0, 0.80, 0.44) * cityMask * 1.65;
    }

    // Natural Rayleigh twilight scattering band (warm amber/rose sunset right on terminator)
    float twilight = smoothstep(-0.18, 0.01, ndotlGeo) * (1.0 - smoothstep(0.01, 0.20, ndotlGeo)) * uDayNightMix;
    vec3 twilightTint = vec3(0.94, 0.44, 0.19) * twilight * 0.24;

    vec3 surface = mix(nightColor, dayColor * litIntensity * cloudShadow, effectiveDay) + specularColor + twilightTint;

    // Natural Rayleigh blue horizon illumination (subtle, realistic — no harsh neon outline)
    float fresnel = pow(1.0 - max(dot(N, V), 0.0), 3.7);
    vec3 rimDay = vec3(0.32, 0.74, 0.98);
    vec3 rimTwilight = vec3(0.82, 0.48, 0.34);
    vec3 rimNight = vec3(0.06, 0.26, 0.44);
    vec3 rimColor = mix(rimNight, rimDay, effectiveDay * 0.78 + 0.22);
    rimColor = mix(rimColor, rimTwilight, twilight * 0.45);
    surface += rimColor * fresnel * 0.56;

    surface += vec3(ditherNoise(gl_FragCoord.xy));
    gl_FragColor = vec4(surface, 1.0);
  }
`

const CLOUDS_VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vNormalWorld;

  void main() {
    vUv = uv;
    vNormalWorld = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`

const CLOUDS_FRAGMENT_SHADER = /* glsl */ `
  uniform sampler2D uCloudsMap;
  uniform vec3 uSunDir;
  uniform float uDayNightMix;

  varying vec2 vUv;
  varying vec3 vNormalWorld;

  void main() {
    vec4 cloudTex = texture2D(uCloudsMap, vUv);
    float cloudDensity = cloudTex.a * max(cloudTex.r, cloudTex.g);
    float ndotl = dot(normalize(vNormalWorld), normalize(uSunDir));
    float dayFactor = smoothstep(-0.16, 0.32, ndotl);
    float twilight = smoothstep(-0.18, 0.02, ndotl) * (1.0 - smoothstep(0.02, 0.22, ndotl)) * uDayNightMix;
    float light = mix(0.95, 0.12 + 0.88 * dayFactor, uDayNightMix);
    vec3 col = mix(vec3(0.16, 0.30, 0.45), vec3(0.98, 0.99, 1.0), light);
    col = mix(col, vec3(0.98, 0.68, 0.46), twilight * 0.36);
    float alpha = smoothstep(0.05, 0.90, cloudDensity) * mix(0.18, 0.56, light);
    gl_FragColor = vec4(col, alpha);
  }
`

const ATMOSPHERE_VERTEX_SHADER = /* glsl */ `
  varying vec3 vNormalWorld;
  varying vec3 vPositionWorld;

  void main() {
    vec4 worldPos = modelMatrix * vec4(position, 1.0);
    vPositionWorld = worldPos.xyz;
    vNormalWorld = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`

const ATMOSPHERE_FRAGMENT_SHADER = /* glsl */ `
  uniform vec3 uSunDir;
  uniform float uDayNightMix;

  varying vec3 vNormalWorld;
  varying vec3 vPositionWorld;

  float ditherNoise(vec2 fragCoord) {
    float n = fract(sin(dot(fragCoord, vec2(12.9898, 78.233))) * 43758.5453);
    return (n - 0.5) / 255.0;
  }

  void main() {
    vec3 N = normalize(vNormalWorld);
    vec3 V = normalize(cameraPosition - vPositionWorld);
    float ndotv = clamp(-dot(N, V), 0.0, 1.0);
    float glowFalloff = pow(ndotv, 3.35) * 4.3;
    float sunFacing = smoothstep(-0.38, 0.72, dot(N, normalize(uSunDir)));
    float intensity = mix(0.62, 0.28 + 0.74 * sunFacing, uDayNightMix);
    vec3 innerCol = vec3(0.26, 0.72, 0.98);
    vec3 outerCol = vec3(0.14, 0.48, 0.88);
    vec3 glow = mix(outerCol, innerCol, clamp(glowFalloff, 0.0, 1.0) * 0.52);
    float alpha = clamp(glowFalloff * intensity * 0.50 + ditherNoise(gl_FragCoord.xy), 0.0, 0.78);
    gl_FragColor = vec4(glow, alpha);
  }
`

function createGraticuleLines(radius: number): THREE.LineSegments {
  const positions: number[] = []
  for (let lat = -60; lat <= 60; lat += 30) {
    const segments = 96
    for (let i = 0; i < segments; i++) {
      const lon1 = -180 + (i / segments) * 360
      const lon2 = -180 + ((i + 1) / segments) * 360
      positions.push(
        ...latLonToVector3(lat, lon1, radius),
        ...latLonToVector3(lat, lon2, radius),
      )
    }
  }
  for (let lon = -180; lon < 180; lon += 30) {
    const segments = 64
    for (let i = 0; i < segments; i++) {
      const lat1 = -84 + (i / segments) * 168
      const lat2 = -84 + ((i + 1) / segments) * 168
      positions.push(
        ...latLonToVector3(lat1, lon, radius),
        ...latLonToVector3(lat2, lon, radius),
      )
    }
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  const material = new THREE.LineBasicMaterial({
    color: 0x43c9e9,
    transparent: true,
    opacity: 0.05,
    depthWrite: false,
  })
  return new THREE.LineSegments(geometry, material)
}

/**
 * Camera-relative deep-space starfield (anchored to camera position so distant stars
 * remain visually stable and never drift weirdly during solar-system navigation).
 */
function createStableStarfield(count: number): THREE.Points {
  const positions = new Float32Array(count * 3)
  const colors = new Float32Array(count * 3)

  const palette = [
    new THREE.Color(0xd6efff),
    new THREE.Color(0xffffff),
    new THREE.Color(0xa6dcff),
    new THREE.Color(0xffe6c4),
    new THREE.Color(0xc2f5ea),
  ]

  let seed = 1337
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0
    return seed / 4294967296
  }

  for (let i = 0; i < count; i++) {
    const u = rand()
    const v = rand()
    const theta = 2 * Math.PI * u
    const phi = Math.acos(2 * v - 1)
    const r = 185 + rand() * 145

    positions[i * 3] = r * Math.sin(phi) * Math.cos(theta)
    positions[i * 3 + 1] = r * Math.cos(phi)
    positions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta)

    const c = palette[i % palette.length]
    const brightness = 0.34 + rand() * 0.66
    colors[i * 3] = c.r * brightness
    colors[i * 3 + 1] = c.g * brightness
    colors[i * 3 + 2] = c.b * brightness
  }

  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3))
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3))

  const material = new THREE.PointsMaterial({
    size: 0.75,
    vertexColors: true,
    transparent: true,
    opacity: 0.86,
    sizeAttenuation: true,
    depthWrite: false,
  })

  return new THREE.Points(geometry, material)
}

function createFallbackTexture(): THREE.DataTexture {
  const data = new Uint8Array([14, 42, 62, 255])
  const tex = new THREE.DataTexture(data, 1, 1)
  tex.needsUpdate = true
  return tex
}

function computeRenderPixelRatio(
  width: number,
  height: number,
  nativeDpr: number,
  maxDpr: number,
  isSoftwareRenderer: boolean,
): number {
  const base = Math.min(nativeDpr, maxDpr)
  if (!isSoftwareRenderer) return base
  // Bound CPU software rasterization framebuffer size (especially at QHD/4K or high-DPR mobile)
  const area = Math.max(1, width * height)
  const pixelBudgetDpr = Math.sqrt(800_000 / area)
  return Math.max(0.32, Number(Math.min(base, 1.0, pixelBudgetDpr).toFixed(2)))
}

function readGpuRenderer(renderer: THREE.WebGLRenderer): string {
  try {
    const gl = renderer.getContext()
    const dbg = gl.getExtension('WEBGL_debug_renderer_info')
    if (dbg) {
      const raw = String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || '')
      return (
        raw
          .replace(/^ANGLE \(([^,]+),\s*/, '')
          .replace(/\s*Direct3D.*$/, '')
          .slice(0, 44) || 'WebGL GPU'
      )
    }
    return String(gl.getParameter(gl.RENDERER) || 'WebGL GPU').slice(0, 44)
  } catch {
    return 'WebGL GPU'
  }
}

export const Globe3D = memo(
  forwardRef<Globe3DHandle, Globe3DProps>(function Globe3D(
    {
      clusters,
      totalSignals,
      selectedClusterId,
      activeStationCoords,
      isPlaying,
      autoRotate,
      dayNightLighting,
      showClouds,
      showOrbits,
      showCelestialLabels,
      graphicsProfile,
      adaptiveResolution,
      showPerfHud,
      paused = false,
      orbitalPhase,
      onSelectCluster,
      onSelectCelestialBody,
      onCosmosUpdate,
      onRequestEnterSatellite,
      onSatelliteEntered,
      onSatelliteExited,
      onPerfMetrics,
      onReady,
      onWebGLError,
    },
    ref,
  ) {
    const mountRef = useRef<HTMLDivElement | null>(null)
    const [hover, setHover] = useState<
      HoverState | SatelliteHoverState | CelestialHoverState | null
    >(null)
    const [contextLost, setContextLost] = useState(false)

    const clustersRef = useRef(clusters)
    clustersRef.current = clusters

    const onSelectClusterRef = useRef(onSelectCluster)
    onSelectClusterRef.current = onSelectCluster

    const onSelectCelestialBodyRef = useRef(onSelectCelestialBody)
    onSelectCelestialBodyRef.current = onSelectCelestialBody

    const onCosmosUpdateRef = useRef(onCosmosUpdate)
    onCosmosUpdateRef.current = onCosmosUpdate

    const onRequestEnterSatelliteRef = useRef(onRequestEnterSatellite)
    onRequestEnterSatelliteRef.current = onRequestEnterSatellite

    const onSatelliteEnteredRef = useRef(onSatelliteEntered)
    onSatelliteEnteredRef.current = onSatelliteEntered

    const onSatelliteExitedRef = useRef(onSatelliteExited)
    onSatelliteExitedRef.current = onSatelliteExited

    const onPerfMetricsRef = useRef(onPerfMetrics)
    onPerfMetricsRef.current = onPerfMetrics

    const settingsRef = useRef({
      autoRotate,
      dayNightLighting,
      showClouds,
      showOrbits,
      showCelestialLabels,
      isPlaying,
      graphicsProfile,
      adaptiveResolution,
      showPerfHud,
      paused,
      totalSignals,
      orbitalPhase,
    })
    settingsRef.current = {
      autoRotate,
      dayNightLighting,
      showClouds,
      showOrbits,
      showCelestialLabels,
      isPlaying,
      graphicsProfile,
      adaptiveResolution,
      showPerfHud,
      paused,
      totalSignals,
      orbitalPhase,
    }

    const rendererRef = useRef<THREE.WebGLRenderer | null>(null)
    const cameraRef = useRef<THREE.PerspectiveCamera | null>(null)
    const controlsRef = useRef<OrbitControls | null>(null)
    const earthMeshRef = useRef<THREE.Mesh | null>(null)
    const cloudsMeshRef = useRef<THREE.Mesh | null>(null)
    const atmosMeshRef = useRef<THREE.Mesh | null>(null)
    const satelliteRef = useRef<SonoraSatelliteHandle | null>(null)
    const cosmosRef = useRef<SolarSystem3DHandle | null>(null)
    const effectiveDprRef = useRef<number>(1)
    const isSoftwareRendererRef = useRef<boolean>(false)
    const appliedProfileRef = useRef<GraphicsProfile | null>(null)
    const resumeLoopRef = useRef<(() => void) | null>(null)
    const paintOnceRef = useRef<(() => void) | null>(null)

    const timeControllerRef = useRef<AstronomicalTimeController>(
      new AstronomicalTimeController(),
    )
    const ephemerisRef = useRef<SolarSystemSnapshot>(
      computeSolarSystemSnapshot(Date.now()),
    )
    const ephemerisDirtyRef = useRef<boolean>(true)

    const savedPlanetCamPosRef = useRef<THREE.Vector3>(new THREE.Vector3(0, 1.2, 2.8))
    const cabinParallaxRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 })

    const flyAnimRef = useRef<{
      startPos: THREE.Vector3
      endPos: THREE.Vector3
      startTarget: THREE.Vector3
      endTarget: THREE.Vector3
      startTime: number
      duration: number
    } | null>(null)

    const satTransitionRef = useRef<{
      mode: 'entering' | 'exiting'
      startPos: THREE.Vector3
      startLookAt: THREE.Vector3
      startTime: number
      duration: number
    } | null>(null)

    const markerGroupRef = useRef<THREE.Group | null>(null)
    const hitMeshRef = useRef<THREE.InstancedMesh | null>(null)
    const beaconGroupRef = useRef<THREE.Group | null>(null)
    const pulseRing1Ref = useRef<THREE.Mesh | null>(null)
    const pulseRing2Ref = useRef<THREE.Mesh | null>(null)

    const textureCacheRef = useRef<Map<string, THREE.Texture>>(new Map())

    const earthUniformsRef = useRef<{
      uDayMap: { value: THREE.Texture }
      uNightMap: { value: THREE.Texture }
      uSpecularMap: { value: THREE.Texture }
      uElevMap: { value: THREE.Texture }
      uCloudsMap: { value: THREE.Texture }
      uSunDir: { value: THREE.Vector3 }
      uDayNightMix: { value: number }
      uBumpStrength: { value: number }
      uCloudShadowStrength: { value: number }
      uCloudRotationU: { value: number }
      uIs4kNight: { value: number }
    } | null>(null)

    const cloudsUniformsRef = useRef<{
      uCloudsMap: { value: THREE.Texture }
      uSunDir: { value: THREE.Vector3 }
      uDayNightMix: { value: number }
    } | null>(null)

    const atmosUniformsRef = useRef<{
      uSunDir: { value: THREE.Vector3 }
      uDayNightMix: { value: number }
    } | null>(null)

    const sunLightRef = useRef<THREE.DirectionalLight | null>(null)

    const reducedMotion = prefersReducedMotion()

    const animateCameraTo = (
      endPos: THREE.Vector3,
      endTarget: THREE.Vector3,
      duration = 920,
    ) => {
      const camera = cameraRef.current
      const controls = controlsRef.current
      if (!camera || !controls) return
      if (reducedMotion) {
        camera.position.copy(endPos)
        controls.target.copy(endTarget)
        camera.lookAt(endTarget)
        controls.update(0.016)
        return
      }
      flyAnimRef.current = {
        startPos: camera.position.clone(),
        endPos: endPos.clone(),
        startTarget: controls.target.clone(),
        endTarget: endTarget.clone(),
        startTime: performance.now(),
        duration,
      }
    }

    const startFlyTo = (lat: number, lon: number, targetDistance?: number) => {
      const camera = cameraRef.current
      if (!camera || settingsRef.current.orbitalPhase !== 'planet') return
      const currentDist = camera.position.length()
      const dist =
        targetDistance ?? Math.max(1.52, Math.min(2.35, currentDist))
      const [tx, ty, tz] = latLonToVector3(lat, lon, dist)
      animateCameraTo(
        new THREE.Vector3(tx, ty, tz),
        new THREE.Vector3(0, 0, 0),
        900,
      )
    }

    useImperativeHandle(ref, () => ({
      flyTo: (lat: number, lon: number, distance?: number) => {
        startFlyTo(lat, lon, distance)
      },
      zoomIn: () => {
        const camera = cameraRef.current
        const controls = controlsRef.current
        if (!camera || !controls || settingsRef.current.orbitalPhase !== 'planet') {
          return
        }
        const offset = camera.position.clone().sub(controls.target)
        const nextDist = Math.max(1.24, offset.length() * 0.72)
        offset.setLength(nextDist)
        animateCameraTo(
          controls.target.clone().add(offset),
          controls.target.clone(),
          360,
        )
      },
      zoomOut: () => {
        const camera = cameraRef.current
        const controls = controlsRef.current
        if (!camera || !controls || settingsRef.current.orbitalPhase !== 'planet') {
          return
        }
        const offset = camera.position.clone().sub(controls.target)
        const nextDist = Math.min(132, offset.length() * 1.48)
        offset.setLength(nextDist)
        animateCameraTo(
          controls.target.clone().add(offset),
          controls.target.clone(),
          380,
        )
      },
      resetView: () => {
        if (settingsRef.current.orbitalPhase !== 'planet') return
        const cam = cameraRef.current
        const aspect = cam ? cam.aspect : 1.5
        const dist = aspect < 1 ? Math.min(5.2, 3.05 / Math.max(0.58, aspect)) : 3.02
        startFlyTo(22, 18, dist)
      },
      returnToEarth: () => {
        if (settingsRef.current.orbitalPhase !== 'planet') return
        const cam = cameraRef.current
        const aspect = cam ? cam.aspect : 1.5
        const dist = aspect < 1 ? Math.min(5.2, 3.05 / Math.max(0.58, aspect)) : 3.02
        const [tx, ty, tz] = latLonToVector3(24, 20, dist)
        animateCameraTo(
          new THREE.Vector3(tx, ty, tz),
          new THREE.Vector3(0, 0, 0),
          1050,
        )
      },
      zoomToZone: (zone: ZoomScaleZone) => {
        if (settingsRef.current.orbitalPhase !== 'planet') return
        if (zone === 'close-earth' || zone === 'earth-orbit') {
          const [tx, ty, tz] = latLonToVector3(24, 20, 3.02)
          animateCameraTo(new THREE.Vector3(tx, ty, tz), new THREE.Vector3(0, 0, 0), 950)
          return
        }
        const snap = ephemerisRef.current
        const sunPos = new THREE.Vector3(
          snap.sunRenderPos.x,
          snap.sunRenderPos.y,
          snap.sunRenderPos.z,
        )
        if (zone === 'lunar-orbit') {
          animateCameraTo(new THREE.Vector3(5.6, 4.8, 7.6), new THREE.Vector3(0, 0, 0), 950)
        } else if (zone === 'inner-system') {
          // Elevated inclined view centered near the Sun showing Mercury, Venus, Earth, Mars
          const camPos = sunPos.clone().add(new THREE.Vector3(16, 22, 30))
          animateCameraTo(camPos, sunPos.clone().multiplyScalar(0.55), 1150)
        } else {
          // Wider Solar System view showing all 8 planets + Asteroid Belt + Saturn rings
          const camPos = sunPos.clone().add(new THREE.Vector3(34, 62, 92))
          animateCameraTo(camPos, sunPos, 1250)
        }
      },
      focusCelestialBody: (id: CelestialBodyId) => {
        if (settingsRef.current.orbitalPhase !== 'planet') return
        if (id === 'earth') {
          const [tx, ty, tz] = latLonToVector3(24, 20, 3.02)
          animateCameraTo(new THREE.Vector3(tx, ty, tz), new THREE.Vector3(0, 0, 0), 980)
          return
        }
        const target = new THREE.Vector3()
        const body = ephemerisRef.current.bodies[id]
        target.set(
          body.renderPosition.x,
          body.renderPosition.y,
          body.renderPosition.z,
        )
        const fact = CELESTIAL_FACTS[id]
        const offsetDist = Math.max(fact.displayRadius * 4.4, id === 'moon' ? 2.4 : 4.2)
        // Approach from a sunlit angle so the planet's features gleam cleanly
        const sunPos = new THREE.Vector3(
          ephemerisRef.current.sunRenderPos.x,
          ephemerisRef.current.sunRenderPos.y,
          ephemerisRef.current.sunRenderPos.z,
        )
        const toSun =
          id === 'sun'
            ? new THREE.Vector3(0.4, 0.35, 0.85).normalize()
            : sunPos.sub(target).normalize()
        const side = new THREE.Vector3(0, 1, 0).cross(toSun).normalize()
        const camOffset = toSun
          .multiplyScalar(offsetDist * 0.65)
          .addScaledVector(side, offsetDist * 0.65)
        camOffset.y += offsetDist * 0.32
        animateCameraTo(target.clone().add(camOffset), target, 1050)
      },
      setTimeRate: (rate: TimeRatePreset) => {
        timeControllerRef.current.setRate(rate)
        ephemerisDirtyRef.current = true
      },
      toggleTimePause: () => {
        timeControllerRef.current.togglePause()
        ephemerisDirtyRef.current = true
      },
      resetTimeToNow: () => {
        timeControllerRef.current.resetToRealTime()
        ephemerisDirtyRef.current = true
      },
      enterSatellite: () => {
        const camera = cameraRef.current
        const controls = controlsRef.current
        if (!camera) return
        setHover(null)
        flyAnimRef.current = null
        savedPlanetCamPosRef.current.copy(camera.position)
        if (controls) {
          controls.enabled = false
          controls.target.set(0, 0, 0)
        }
        satTransitionRef.current = {
          mode: 'entering',
          startPos: camera.position.clone(),
          startLookAt: new THREE.Vector3(0, 0, 0),
          startTime: performance.now(),
          duration: reducedMotion ? 260 : 1280,
        }
      },
      exitSatellite: () => {
        const camera = cameraRef.current
        const sat = satelliteRef.current
        if (!camera) return
        if (sat) sat.setVisible(true)
        const satPos = sat
          ? sat.getWorldPosition(new THREE.Vector3())
          : camera.position.clone()
        satTransitionRef.current = {
          mode: 'exiting',
          startPos: camera.position.clone(),
          startLookAt: satPos,
          startTime: performance.now(),
          duration: reducedMotion ? 260 : 1120,
        }
      },
      getSatelliteScreenPoint: () => {
        const sat = satelliteRef.current
        const camera = cameraRef.current
        const renderer = rendererRef.current
        if (!sat || !camera || !renderer) return null
        const worldPos = sat.getWorldPosition(new THREE.Vector3())
        const camToEarth = camera.position.length()
        const camToSat = camera.position.distanceTo(worldPos)
        const projected = worldPos.clone().project(camera)
        const rect = renderer.domElement.getBoundingClientRect()
        const x = ((projected.x + 1) * 0.5) * rect.width + rect.left
        const y = ((-projected.y + 1) * 0.5) * rect.height + rect.top
        const onScreen =
          projected.z < 1 &&
          x >= 0 &&
          x <= window.innerWidth &&
          y >= 0 &&
          y <= window.innerHeight &&
          camToSat < camToEarth + 0.5
        return { x: Math.round(x), y: Math.round(y), visible: onScreen }
      },
    }))

    const loadCachedTexture = (
      loader: THREE.TextureLoader,
      url: string,
      isSrgb: boolean,
      aniso: number,
      onLoad?: () => void,
    ): THREE.Texture => {
      const key = `${url}:${isSrgb ? 'srgb' : 'lin'}`
      const existing = textureCacheRef.current.get(key)
      if (existing) {
        existing.anisotropy = aniso
        if (existing.image) {
          existing.needsUpdate = true
        }
        onLoad?.()
        return existing
      }
      const tex = loader.load(url, onLoad, undefined, onLoad)
      tex.colorSpace = isSrgb ? THREE.SRGBColorSpace : THREE.NoColorSpace
      tex.minFilter = THREE.LinearMipmapLinearFilter
      tex.magFilter = THREE.LinearFilter
      tex.generateMipmaps = true
      tex.anisotropy = aniso
      textureCacheRef.current.set(key, tex)
      return tex
    }

    useEffect(() => {
      const container = mountRef.current
      if (!container) return

      let renderer: THREE.WebGLRenderer
      try {
        renderer = new THREE.WebGLRenderer({
          antialias: true,
          alpha: true,
          powerPreference: 'high-performance',
          stencil: false,
        })
      } catch {
        onWebGLError?.()
        return
      }

      rendererRef.current = renderer
      const gpuName = readGpuRenderer(renderer)
      const isSoftwareRenderer = isSoftwareRendererName(gpuName)
      isSoftwareRendererRef.current = isSoftwareRenderer
      const hwMaxAniso = renderer.capabilities.getMaxAnisotropy()
      const initialProfile = settingsRef.current.graphicsProfile
      appliedProfileRef.current = initialProfile
      const initialSpec = PROFILE_SPECS[initialProfile]
      const nativeDpr = window.devicePixelRatio || 1
      const width = container.clientWidth || window.innerWidth
      const height = container.clientHeight || window.innerHeight
      const initDpr = computeRenderPixelRatio(
        width,
        height,
        nativeDpr,
        initialSpec.maxDpr,
        isSoftwareRenderer,
      )
      effectiveDprRef.current = initDpr
      renderer.setPixelRatio(initDpr)
      renderer.setSize(width, height)
      renderer.toneMapping = THREE.ACESFilmicToneMapping
      renderer.toneMappingExposure = 1.05
      renderer.domElement.style.touchAction = 'none'
      container.appendChild(renderer.domElement)

      const scene = new THREE.Scene()
      const aspect = width / height
      const camera = new THREE.PerspectiveCamera(42, aspect, 0.02, 460)
      const initDist =
        aspect < 1 ? Math.min(5.2, 3.05 / Math.max(0.58, aspect)) : 3.02
      const [initX, initY, initZ] = latLonToVector3(24, 20, initDist)
      camera.position.set(initX, initY, initZ)
      savedPlanetCamPosRef.current.copy(camera.position)
      cameraRef.current = camera

      const controls = new OrbitControls(camera, renderer.domElement)
      controls.enablePan = false
      controls.enableDamping = true
      controls.dampingFactor = 0.065
      controls.minDistance = 1.22
      controls.maxDistance = 138
      controls.zoomSpeed = 0.92
      controls.rotateSpeed = 0.55
      controls.autoRotate = settingsRef.current.autoRotate && !reducedMotion
      controls.autoRotateSpeed = 0.34
      controlsRef.current = controls

      const cancelFly = () => {
        flyAnimRef.current = null
      }
      controls.addEventListener('start', cancelFly)

      // Stable camera-relative deep-space starfield
      const stars = createStableStarfield(initialSpec.starCount)
      scene.add(stars)

      // Initial authoritative astronomical snapshot
      const initSnap = computeSolarSystemSnapshot(
        timeControllerRef.current.getState().simulatedUtcMs,
      )
      ephemerisRef.current = initSnap
      const sunDir = new THREE.Vector3(
        initSnap.earthFixedSunDir.x,
        initSnap.earthFixedSunDir.y,
        initSnap.earthFixedSunDir.z,
      ).normalize()

      const sunLight = new THREE.DirectionalLight(0xfff6e8, 3.1)
      sunLight.position.copy(sunDir).multiplyScalar(14)
      sunLightRef.current = sunLight
      scene.add(sunLight)

      const earthshineLight = new THREE.HemisphereLight(0x63d6f5, 0x0b1a29, 1.35)
      scene.add(earthshineLight)

      const loader = new THREE.TextureLoader()
      const fallbackTex = createFallbackTexture()
      const aniso = Math.min(hwMaxAniso, initialSpec.maxAniso)

      let loadedCount = 0
      let readyFired = false
      const notifyReady = () => {
        if (!readyFired) {
          readyFired = true
          onReady?.()
        }
      }
      const onTexLoaded = () => {
        loadedCount++
        if (loadedCount >= 2) notifyReady()
        paintOnceRef.current?.()
      }
      const readyFallbackTimer = setTimeout(notifyReady, 1300)

      const dayMap = loadCachedTexture(loader, initialSpec.dayTex, true, aniso, onTexLoaded)
      const nightMap = loadCachedTexture(loader, initialSpec.nightTex, true, aniso, onTexLoaded)
      const specMap = loadCachedTexture(loader, initialSpec.specTex, false, aniso, () =>
        paintOnceRef.current?.(),
      )
      const elevMap = initialSpec.elevTex
        ? loadCachedTexture(loader, initialSpec.elevTex, false, aniso, () =>
            paintOnceRef.current?.(),
          )
        : fallbackTex
      const cloudsMap = loadCachedTexture(loader, initialSpec.cloudsTex, false, aniso, () =>
        paintOnceRef.current?.(),
      )

      const earthUniforms = {
        uDayMap: { value: dayMap },
        uNightMap: { value: nightMap },
        uSpecularMap: { value: specMap },
        uElevMap: { value: elevMap },
        uCloudsMap: { value: cloudsMap },
        uSunDir: { value: sunDir.clone() },
        uDayNightMix: { value: settingsRef.current.dayNightLighting ? 1.0 : 0.0 },
        uBumpStrength: { value: initialSpec.bumpStrength },
        uCloudShadowStrength: {
          value: settingsRef.current.showClouds
            ? initialSpec.cloudShadowStrength
            : 0.0,
        },
        uCloudRotationU: { value: 0.0 },
        uIs4kNight: { value: initialSpec.is4kNight ? 1.0 : 0.0 },
      }
      earthUniformsRef.current = earthUniforms

      const earthGeo = new THREE.SphereGeometry(
        EARTH_RADIUS,
        initialSpec.earthSegments[0],
        initialSpec.earthSegments[1],
      )
      const earthMat = new THREE.ShaderMaterial({
        uniforms: earthUniforms,
        vertexShader: EARTH_VERTEX_SHADER,
        fragmentShader: EARTH_FRAGMENT_SHADER,
      })
      const earthMesh = new THREE.Mesh(earthGeo, earthMat)
      earthMeshRef.current = earthMesh
      scene.add(earthMesh)

      const graticule = createGraticuleLines(EARTH_RADIUS + 0.0022)
      scene.add(graticule)

      // SONORA-01 Orbital Satellite
      const satellite = createSonoraSatellite()
      satelliteRef.current = satellite
      scene.add(satellite.orbitLine)
      scene.add(satellite.group)

      // Dynamic Solar System ("SONORA COSMOS", lazily initialized on zoom-out!)
      const cosmos = createSolarSystem3D(renderer)
      cosmosRef.current = cosmos
      scene.add(cosmos.root)

      const cloudsUniforms = {
        uCloudsMap: { value: cloudsMap },
        uSunDir: { value: sunDir.clone() },
        uDayNightMix: { value: settingsRef.current.dayNightLighting ? 1.0 : 0.0 },
      }
      cloudsUniformsRef.current = cloudsUniforms

      const cloudsGeo = new THREE.SphereGeometry(
        EARTH_RADIUS + 0.01,
        initialSpec.cloudSegments[0],
        initialSpec.cloudSegments[1],
      )
      const cloudsMat = new THREE.ShaderMaterial({
        uniforms: cloudsUniforms,
        vertexShader: CLOUDS_VERTEX_SHADER,
        fragmentShader: CLOUDS_FRAGMENT_SHADER,
        transparent: true,
        depthWrite: false,
      })
      const cloudsMesh = new THREE.Mesh(cloudsGeo, cloudsMat)
      cloudsMesh.visible = settingsRef.current.showClouds
      cloudsMeshRef.current = cloudsMesh
      scene.add(cloudsMesh)

      const atmosUniforms = {
        uSunDir: { value: sunDir.clone() },
        uDayNightMix: { value: settingsRef.current.dayNightLighting ? 1.0 : 0.0 },
      }
      atmosUniformsRef.current = atmosUniforms

      const atmosGeo = new THREE.SphereGeometry(
        EARTH_RADIUS * 1.115,
        initialSpec.atmosSegments[0],
        initialSpec.atmosSegments[1],
      )
      const atmosMat = new THREE.ShaderMaterial({
        uniforms: atmosUniforms,
        vertexShader: ATMOSPHERE_VERTEX_SHADER,
        fragmentShader: ATMOSPHERE_FRAGMENT_SHADER,
        side: THREE.BackSide,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
      const atmosMesh = new THREE.Mesh(atmosGeo, atmosMat)
      atmosMeshRef.current = atmosMesh
      scene.add(atmosMesh)

      const markerGroup = new THREE.Group()
      markerGroupRef.current = markerGroup
      scene.add(markerGroup)

      const beaconGroup = new THREE.Group()
      beaconGroup.visible = false
      beaconGroupRef.current = beaconGroup

      const coreDot = new THREE.Mesh(
        new THREE.SphereGeometry(0.01, 16, 16),
        new THREE.MeshBasicMaterial({ color: 0x43c9e9 }),
      )
      beaconGroup.add(coreDot)

      const ringGeo = new THREE.RingGeometry(0.014, 0.019, 32)
      const pulseRing1 = new THREE.Mesh(
        ringGeo,
        new THREE.MeshBasicMaterial({
          color: 0x43c9e9,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.9,
          depthWrite: false,
        }),
      )
      pulseRing1Ref.current = pulseRing1
      beaconGroup.add(pulseRing1)

      const pulseRing2 = new THREE.Mesh(
        ringGeo.clone(),
        new THREE.MeshBasicMaterial({
          color: 0x20efad,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.65,
          depthWrite: false,
        }),
      )
      pulseRing2Ref.current = pulseRing2
      beaconGroup.add(pulseRing2)

      const spireGeo = new THREE.CylinderGeometry(0.0014, 0.0032, 0.068, 8)
      spireGeo.translate(0, 0.034, 0)
      spireGeo.rotateX(Math.PI / 2)
      const spire = new THREE.Mesh(
        spireGeo,
        new THREE.MeshBasicMaterial({
          color: 0x43c9e9,
          transparent: true,
          opacity: 0.85,
        }),
      )
      beaconGroup.add(spire)
      scene.add(beaconGroup)

      const raycaster = new THREE.Raycaster()
      const pointer = new THREE.Vector2()
      let pointerDownPos: { x: number; y: number } | null = null
      let lastHoverCheck = 0
      let cachedRect = renderer.domElement.getBoundingClientRect()

      const isHitSatellite = (clientX: number, clientY: number): boolean => {
        if (
          !earthMeshRef.current ||
          settingsRef.current.orbitalPhase !== 'planet' ||
          camera.position.length() > 7.5
        ) {
          return false
        }
        pointer.x = ((clientX - cachedRect.left) / cachedRect.width) * 2 - 1
        pointer.y = -((clientY - cachedRect.top) / cachedRect.height) * 2 + 1
        raycaster.setFromCamera(pointer, camera)

        const satHits = raycaster.intersectObject(satellite.hitMesh, false)
        if (satHits.length === 0) return false
        const earthHits = raycaster.intersectObject(earthMeshRef.current, false)
        const earthDist = earthHits.length > 0 ? earthHits[0].distance : Infinity
        return satHits[0].distance <= earthDist + 0.04
      }

      const getHitCluster = (clientX: number, clientY: number): StationCluster | null => {
        const hitMesh = hitMeshRef.current
        if (!hitMesh || !earthMeshRef.current || !markerGroup.visible) return null
        pointer.x = ((clientX - cachedRect.left) / cachedRect.width) * 2 - 1
        pointer.y = -((clientY - cachedRect.top) / cachedRect.height) * 2 + 1
        raycaster.setFromCamera(pointer, camera)

        const hits = raycaster.intersectObject(hitMesh, false)
        if (hits.length === 0) return null

        const earthHits = raycaster.intersectObject(earthMeshRef.current, false)
        const earthDist = earthHits.length > 0 ? earthHits[0].distance : Infinity

        for (const hit of hits) {
          if (hit.instanceId === undefined) continue
          if (hit.distance <= earthDist + 0.04) {
            return clustersRef.current[hit.instanceId] ?? null
          }
        }
        return null
      }

      const getHitCelestial = (clientX: number, clientY: number): CelestialBodyId | null => {
        if (camera.position.length() < 4.0) return null
        pointer.x = ((clientX - cachedRect.left) / cachedRect.width) * 2 - 1
        pointer.y = -((clientY - cachedRect.top) / cachedRect.height) * 2 + 1
        raycaster.setFromCamera(pointer, camera)
        return cosmos.raycastBody(raycaster)
      }

      const handlePointerDown = (e: PointerEvent) => {
        if (settingsRef.current.orbitalPhase !== 'planet') return
        cachedRect = renderer.domElement.getBoundingClientRect()
        pointerDownPos = { x: e.clientX, y: e.clientY }
      }

      const handlePointerMove = (e: PointerEvent) => {
        if (settingsRef.current.orbitalPhase === 'cabin') {
          cabinParallaxRef.current.x = (e.clientX / window.innerWidth - 0.5) * 2
          cabinParallaxRef.current.y = (e.clientY / window.innerHeight - 0.5) * 2
          return
        }
        if (settingsRef.current.orbitalPhase !== 'planet') return

        const now = performance.now()
        if (now - lastHoverCheck < 38) return
        lastHoverCheck = now

        if (pointerDownPos) {
          const dx = e.clientX - pointerDownPos.x
          const dy = e.clientY - pointerDownPos.y
          if (dx * dx + dy * dy > 36) {
            satellite.setHovered(false)
            setHover((prev) => (prev ? null : prev))
            renderer.domElement.style.cursor = 'grabbing'
            return
          }
        }

        if (isHitSatellite(e.clientX, e.clientY)) {
          satellite.setHovered(true)
          renderer.domElement.style.cursor = 'pointer'
          setHover({ kind: 'satellite', x: e.clientX, y: e.clientY })
          return
        }
        satellite.setHovered(false)

        const celest = getHitCelestial(e.clientX, e.clientY)
        if (celest) {
          renderer.domElement.style.cursor = 'pointer'
          setHover({ kind: 'celestial', bodyId: celest, x: e.clientX, y: e.clientY })
          return
        }

        const hit = getHitCluster(e.clientX, e.clientY)
        if (hit) {
          renderer.domElement.style.cursor = 'pointer'
          setHover({ kind: 'cluster', cluster: hit, x: e.clientX, y: e.clientY })
        } else {
          renderer.domElement.style.cursor = 'grab'
          setHover((prev) => (prev ? null : prev))
        }
      }

      const handlePointerUp = (e: PointerEvent) => {
        const down = pointerDownPos
        pointerDownPos = null
        if (settingsRef.current.orbitalPhase !== 'planet') return
        renderer.domElement.style.cursor = 'grab'
        if (!down) return

        const dx = e.clientX - down.x
        const dy = e.clientY - down.y
        if (dx * dx + dy * dy > 36) return

        if (isHitSatellite(e.clientX, e.clientY)) {
          satellite.setHovered(false)
          setHover(null)
          onRequestEnterSatelliteRef.current()
          return
        }

        const celest = getHitCelestial(e.clientX, e.clientY)
        if (celest) {
          setHover(null)
          onSelectCelestialBodyRef.current?.(celest)
          return
        }

        // In deep solar view, clicking Earth selects Earth info card
        if (camera.position.length() > 7.5 && earthMeshRef.current) {
          pointer.x = ((e.clientX - cachedRect.left) / cachedRect.width) * 2 - 1
          pointer.y = -((e.clientY - cachedRect.top) / cachedRect.height) * 2 + 1
          raycaster.setFromCamera(pointer, camera)
          if (raycaster.intersectObject(earthMeshRef.current, false).length > 0) {
            onSelectCelestialBodyRef.current?.('earth')
            return
          }
        }

        const hit = getHitCluster(e.clientX, e.clientY)
        if (hit) {
          onSelectClusterRef.current(hit)
          return
        }

        if (earthMeshRef.current && camera.position.length() <= 5.5) {
          pointer.x = ((e.clientX - cachedRect.left) / cachedRect.width) * 2 - 1
          pointer.y = -((e.clientY - cachedRect.top) / cachedRect.height) * 2 + 1
          raycaster.setFromCamera(pointer, camera)
          const earthHits = raycaster.intersectObject(earthMeshRef.current, false)
          if (earthHits.length > 0) {
            const pt = earthHits[0].point
            const { latitude, longitude } = vector3ToLatLon(pt.x, pt.y, pt.z)
            const nearest = findNearestCluster(clustersRef.current, latitude, longitude, 1100)
            if (nearest) {
              onSelectClusterRef.current(nearest)
            }
          }
        }
      }

      const handlePointerLeave = () => {
        pointerDownPos = null
        satellite.setHovered(false)
        setHover(null)
      }

      renderer.domElement.style.cursor = 'grab'
      renderer.domElement.addEventListener('pointerdown', handlePointerDown, { passive: true })
      window.addEventListener('pointermove', handlePointerMove, { passive: true })
      renderer.domElement.addEventListener('pointerup', handlePointerUp, { passive: true })
      renderer.domElement.addEventListener('pointerleave', handlePointerLeave, { passive: true })

      const resizeObserver = new ResizeObserver(() => {
        if (!container) return
        const w = container.clientWidth || window.innerWidth
        const h = container.clientHeight || window.innerHeight
        camera.aspect = w / h
        camera.updateProjectionMatrix()
        const spec = PROFILE_SPECS[settingsRef.current.graphicsProfile]
        const nextDpr = computeRenderPixelRatio(
          w,
          h,
          window.devicePixelRatio || 1,
          spec.maxDpr,
          isSoftwareRenderer,
        )
        if (Math.abs(nextDpr - effectiveDprRef.current) >= 0.02) {
          effectiveDprRef.current = nextDpr
          renderer.setPixelRatio(nextDpr)
        }
        renderer.setSize(w, h)
        cachedRect = renderer.domElement.getBoundingClientRect()
        paintOnceRef.current?.()
      })
      resizeObserver.observe(container)

      const scratchSatPos = new THREE.Vector3()
      const scratchSatDir = new THREE.Vector3()
      const scratchTargetCam = new THREE.Vector3()
      const scratchLook = new THREE.Vector3()
      const scratchRight = new THREE.Vector3()
      const scratchUp = new THREE.Vector3(0, 1, 0)
      const scratchZero = new THREE.Vector3(0, 0, 0)

      const FRAME_WINDOW = 120
      const frameTimes = new Float64Array(FRAME_WINDOW)
      let frameIdx = 0
      let frameCount = 0
      let lastFrameTs = performance.now()
      let lastRenderTs = 0
      let lastPerfPublishTs = lastFrameTs
      let lastCosmosPublishTs = lastFrameTs
      let lastEphemerisCalcTs = lastFrameTs
      let lastAdaptiveCheckTs = lastFrameTs
      let lastZone: ZoomScaleZone = 'earth-orbit'
      let elapsedSec = 0
      let animFrameId = 0
      let isPausedHidden = document.hidden
      let hasRenderedInitialFrame = false
      let singleFrameQueued = false
      let isDisposed = false
      let isContextLost = false

      const tick = (now: number) => {
        if (isPausedHidden || isDisposed || isContextLost) {
          animFrameId = 0
          return
        }
        if (hasRenderedInitialFrame && settingsRef.current.paused) {
          animFrameId = 0
          return
        }
        animFrameId = requestAnimationFrame(tick)

        // Yield main thread between frames when running on CPU software WebGL (e.g. SwiftShader)
        if (
          isSoftwareRenderer &&
          hasRenderedInitialFrame &&
          now - lastRenderTs < 55
        ) {
          return
        }
        lastRenderTs = now

        const rawDtMs = now - lastFrameTs
        lastFrameTs = now
        const dtMs = rawDtMs > 0 && rawDtMs < 200 ? rawDtMs : 16.667
        const delta = dtMs * 0.001
        elapsedSec += delta

        frameTimes[frameIdx] = dtMs
        frameIdx = (frameIdx + 1) % FRAME_WINDOW
        if (frameCount < FRAME_WINDOW) frameCount++

        // Advance Astronomical Time & update authoritative ephemeris at smart interval (zero frame spike!)
        const timeState = timeControllerRef.current.advance(delta)
        const ephemIntervalMs = timeState.isSimulated && !timeState.isPaused ? 50 : 2500
        if (
          ephemerisDirtyRef.current ||
          now - lastEphemerisCalcTs >= ephemIntervalMs
        ) {
          lastEphemerisCalcTs = now
          ephemerisDirtyRef.current = false
          const nextSnap = computeSolarSystemSnapshot(timeState.simulatedUtcMs)
          ephemerisRef.current = nextSnap
          sunDir
            .set(
              nextSnap.earthFixedSunDir.x,
              nextSnap.earthFixedSunDir.y,
              nextSnap.earthFixedSunDir.z,
            )
            .normalize()
          earthUniforms.uSunDir.value.copy(sunDir)
          cloudsUniforms.uSunDir.value.copy(sunDir)
          atmosUniforms.uSunDir.value.copy(sunDir)
          sunLight.position.copy(sunDir).multiplyScalar(14)
        }

        const phase = settingsRef.current.orbitalPhase
        const camDistToOrigin = camera.position.length()

        // Continuously orbit SONORA-01 around Earth (hide smoothly when far out in solar system)
        const showSat = phase !== 'cabin' && camDistToOrigin < 9.5
        satellite.setVisible(showSat)
        if (showSat || phase === 'cabin' || phase === 'entering' || phase === 'exiting') {
          satellite.update(delta, elapsedSec, camera.position, sunDir, reducedMotion)
          satellite.getWorldPosition(scratchSatPos)
          scratchSatDir.copy(scratchSatPos).normalize()
        }

        const satAnim = satTransitionRef.current
        if (satAnim) {
          const t = Math.min(1, (now - satAnim.startTime) / satAnim.duration)
          const eased =
            t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2

          if (satAnim.mode === 'entering') {
            scratchRight.crossVectors(scratchUp, scratchSatDir).normalize()
            scratchTargetCam
              .copy(scratchSatPos)
              .addScaledVector(scratchSatDir, 0.22)
              .addScaledVector(scratchRight, 0.06)

            camera.position.lerpVectors(satAnim.startPos, scratchTargetCam, eased)
            scratchLook.lerpVectors(
              satAnim.startLookAt,
              scratchSatPos,
              Math.min(1, eased * 1.15),
            )
            camera.lookAt(scratchLook)

            if (t >= 1) {
              satTransitionRef.current = null
              satellite.setVisible(false)
              onSatelliteEnteredRef.current()
            }
          } else {
            camera.position.lerpVectors(
              satAnim.startPos,
              savedPlanetCamPosRef.current,
              eased,
            )
            scratchLook.lerpVectors(satAnim.startLookAt, scratchZero, eased)
            camera.lookAt(scratchLook)

            if (t >= 1) {
              satTransitionRef.current = null
              controls.enabled = true
              controls.target.set(0, 0, 0)
              controls.update(delta)
              onSatelliteExitedRef.current()
            }
          }
        } else if (phase === 'cabin') {
          scratchRight.crossVectors(scratchUp, scratchSatDir).normalize()
          const px = reducedMotion ? 0 : cabinParallaxRef.current.x * 0.055
          const py = reducedMotion ? 0 : cabinParallaxRef.current.y * 0.035

          camera.position
            .copy(scratchSatDir)
            .multiplyScalar(1.62)
            .addScaledVector(scratchRight, px)
          camera.position.y += py

          scratchLook.set(0, -0.14, 0).addScaledVector(scratchRight, px * 0.35)
          camera.lookAt(scratchLook)
        } else {
          const anim = flyAnimRef.current
          if (anim) {
            const t = Math.min(1, (now - anim.startTime) / anim.duration)
            const eased = 1 - Math.pow(1 - t, 3)

            camera.position.lerpVectors(anim.startPos, anim.endPos, eased)
            controls.target.lerpVectors(anim.startTarget, anim.endTarget, eased)
            camera.lookAt(controls.target)
            if (t >= 1) {
              flyAnimRef.current = null
            }
          }

          const orbitDist = camera.position.distanceTo(controls.target)
          controls.rotateSpeed = THREE.MathUtils.clamp((orbitDist - 1.0) * 0.28, 0.16, 0.65)
          controls.zoomSpeed = orbitDist > 10 ? 1.25 : 0.9
          controls.autoRotate =
            settingsRef.current.autoRotate &&
            !reducedMotion &&
            !flyAnimRef.current &&
            orbitDist < 6.5
          controls.update(delta)
        }

        // Keep starfield camera-relative for rock-steady deep-space sky
        stars.position.copy(camera.position)

        // Sync cloud drift & Earth cloud-shadow UV offset!
        if (cloudsMesh.visible && !reducedMotion) {
          cloudsMesh.rotation.y += delta * 0.0085
        }
        earthUniforms.uCloudRotationU.value =
          (cloudsMesh.rotation.y / (Math.PI * 2)) % 1

        // Fade radio markers cleanly when far out in solar-system scale
        const showEarthMarkers = camDistToOrigin < 6.8 || phase === 'cabin'
        markerGroup.visible = showEarthMarkers
        graticule.visible = camDistToOrigin < 7.5
        if (beaconGroup.visible && !reducedMotion) {
          const speed = settingsRef.current.isPlaying ? 1.45 : 0.8
          const p1 = (elapsedSec * speed) % 1
          const p2 = (elapsedSec * speed + 0.5) % 1
          if (pulseRing1Ref.current) {
            const s1 = 0.8 + p1 * 2.7
            pulseRing1Ref.current.scale.set(s1, s1, 1)
            ;(pulseRing1Ref.current.material as THREE.MeshBasicMaterial).opacity =
              (1 - p1) * 0.85
          }
          if (pulseRing2Ref.current) {
            const s2 = 0.8 + p2 * 2.7
            pulseRing2Ref.current.scale.set(s2, s2, 1)
            ;(pulseRing2Ref.current.material as THREE.MeshBasicMaterial).opacity =
              (1 - p2) * 0.65
          }
        }

        // Update Progressive Solar System ("SONORA COSMOS")
        const zone = cosmos.update({
          snapshot: ephemerisRef.current,
          camera,
          cameraDistance: camDistToOrigin,
          elapsedSec,
          deltaSec: delta,
          showOrbits: settingsRef.current.showOrbits,
          profile: settingsRef.current.graphicsProfile,
          reducedMotion,
        })

        renderer.render(scene, camera)
        hasRenderedInitialFrame = true

        // Publish throttled Cosmos UI snapshot ONLY when zone changes or while zoomed into space!
        const zoneChanged = zone !== lastZone
        const inCosmosView = zone !== 'close-earth' && zone !== 'earth-orbit'
        if (
          onCosmosUpdateRef.current &&
          (zoneChanged || (inCosmosView && now - lastCosmosPublishTs >= 240))
        ) {
          lastZone = zone
          lastCosmosPublishTs = now
          const labels =
            inCosmosView && settingsRef.current.showCelestialLabels
              ? cosmos.getVisibleLabels(
                  camera,
                  cachedRect.width || window.innerWidth,
                  cachedRect.height || window.innerHeight,
                  camDistToOrigin,
                )
              : []
          onCosmosUpdateRef.current({
            zoomZone: zone,
            cameraDistance: Number(camDistToOrigin.toFixed(2)),
            timeState,
            ephemeris: ephemerisRef.current,
            labels,
          })
        }

        if (
          settingsRef.current.adaptiveResolution &&
          frameCount >= 20 &&
          now - lastAdaptiveCheckTs >= 1400
        ) {
          lastAdaptiveCheckTs = now
          let sum = 0
          for (let i = 0; i < frameCount; i++) sum += frameTimes[i]
          const avgMs = sum / frameCount
          const targetMax = computeRenderPixelRatio(
            cachedRect.width || window.innerWidth,
            cachedRect.height || window.innerHeight,
            window.devicePixelRatio || 1,
            PROFILE_SPECS[settingsRef.current.graphicsProfile].maxDpr,
            isSoftwareRenderer,
          )
          const minDpr = isSoftwareRenderer ? 0.32 : 0.75
          let nextDpr = effectiveDprRef.current
          if (avgMs > 18.5 && nextDpr > minDpr) {
            nextDpr = Math.max(minDpr, Number((nextDpr - 0.15).toFixed(2)))
          } else if (avgMs < 9.5 && nextDpr < targetMax) {
            nextDpr = Math.min(targetMax, Number((nextDpr + 0.1).toFixed(2)))
          }
          if (Math.abs(nextDpr - effectiveDprRef.current) >= 0.05) {
            effectiveDprRef.current = nextDpr
            renderer.setPixelRatio(nextDpr)
          }
        }

        if (
          settingsRef.current.showPerfHud &&
          onPerfMetricsRef.current &&
          now - lastPerfPublishTs >= 250 &&
          frameCount > 0
        ) {
          lastPerfPublishTs = now
          let sum = 0
          let worst = 0
          for (let i = 0; i < frameCount; i++) {
            const ft = frameTimes[i]
            sum += ft
            if (ft > worst) worst = ft
          }
          const avgMs = sum / frameCount
          const instFps = dtMs > 0 ? Math.round(1000 / dtMs) : 0
          const avgFps = avgMs > 0 ? Math.round(1000 / avgMs) : 0
          const buf = renderer.getDrawingBufferSize(scratchSatPos as unknown as THREE.Vector2)

          onPerfMetricsRef.current({
            fps: instFps,
            avgFps,
            frameTimeMs: Number(avgMs.toFixed(2)),
            maxFrameTimeMs: Number(worst.toFixed(2)),
            renderWidth: Math.round(buf.x),
            renderHeight: Math.round(buf.y),
            dpr: Number((window.devicePixelRatio || 1).toFixed(2)),
            effectiveDpr: Number(effectiveDprRef.current.toFixed(2)),
            profile: settingsRef.current.graphicsProfile,
            visibleMarkers: clustersRef.current.length,
            totalSignals: settingsRef.current.totalSignals,
            webglAvailable: true,
            gpuRenderer: gpuName,
          })
        }
      }

      const scheduleLoopIfActive = () => {
        if (
          animFrameId === 0 &&
          !isPausedHidden &&
          !isContextLost &&
          !isDisposed &&
          (!hasRenderedInitialFrame || !settingsRef.current.paused)
        ) {
          lastFrameTs = performance.now()
          animFrameId = requestAnimationFrame(tick)
        }
      }

      resumeLoopRef.current = scheduleLoopIfActive
      paintOnceRef.current = () => {
        if (
          animFrameId !== 0 ||
          singleFrameQueued ||
          isPausedHidden ||
          isContextLost ||
          isDisposed
        ) {
          return
        }
        singleFrameQueued = true
        requestAnimationFrame(() => {
          singleFrameQueued = false
          if (!isPausedHidden && !isContextLost && !isDisposed) {
            cosmos.update({
              snapshot: ephemerisRef.current,
              camera,
              cameraDistance: camera.position.length(),
              elapsedSec,
              deltaSec: 0,
              showOrbits: settingsRef.current.showOrbits,
              profile: settingsRef.current.graphicsProfile,
              reducedMotion,
            })
            renderer.render(scene, camera)
            hasRenderedInitialFrame = true
          }
        })
      }

      const handleContextLost = (e: Event) => {
        e.preventDefault()
        isContextLost = true
        setContextLost(true)
        cancelAnimationFrame(animFrameId)
        animFrameId = 0
      }

      const handleContextRestored = () => {
        isContextLost = false
        setContextLost(false)
        scheduleLoopIfActive()
      }

      const handleVisibilityChange = () => {
        if (document.hidden) {
          isPausedHidden = true
          cancelAnimationFrame(animFrameId)
          animFrameId = 0
        } else {
          isPausedHidden = false
          scheduleLoopIfActive()
        }
      }

      renderer.domElement.addEventListener('webglcontextlost', handleContextLost, false)
      renderer.domElement.addEventListener('webglcontextrestored', handleContextRestored, false)
      document.addEventListener('visibilitychange', handleVisibilityChange)
      scheduleLoopIfActive()

      return () => {
        isDisposed = true
        resumeLoopRef.current = null
        paintOnceRef.current = null
        clearTimeout(readyFallbackTimer)
        cancelAnimationFrame(animFrameId)
        animFrameId = 0
        renderer.domElement.removeEventListener('webglcontextlost', handleContextLost)
        renderer.domElement.removeEventListener('webglcontextrestored', handleContextRestored)
        document.removeEventListener('visibilitychange', handleVisibilityChange)
        resizeObserver.disconnect()
        controls.removeEventListener('start', cancelFly)
        controls.dispose()
        renderer.domElement.removeEventListener('pointerdown', handlePointerDown)
        window.removeEventListener('pointermove', handlePointerMove)
        renderer.domElement.removeEventListener('pointerup', handlePointerUp)
        renderer.domElement.removeEventListener('pointerleave', handlePointerLeave)

        cosmos.dispose()
        satellite.dispose()
        earthMeshRef.current?.geometry.dispose()
        earthMat.dispose()
        cloudsMeshRef.current?.geometry.dispose()
        cloudsMat.dispose()
        atmosMeshRef.current?.geometry.dispose()
        atmosMat.dispose()
        graticule.geometry.dispose()
        ;(graticule.material as THREE.Material).dispose()
        stars.geometry.dispose()
        ;(stars.material as THREE.Material).dispose()
        for (const tex of textureCacheRef.current.values()) {
          tex.dispose()
        }
        textureCacheRef.current.clear()
        fallbackTex.dispose()
        try {
          renderer.getContext()?.getExtension('WEBGL_lose_context')?.loseContext()
        } catch {
          // Ignore extension unavailability on cleanup
        }
        renderer.dispose()
        rendererRef.current = null
        if (renderer.domElement.parentNode === container) {
          container.removeChild(renderer.domElement)
        }
      }
    }, [onReady, onWebGLError, reducedMotion])

    useEffect(() => {
      if (!paused) {
        resumeLoopRef.current?.()
      }
    }, [paused])

    // Live-swap Graphics Profile (ULTRA / BALANCED / PERFORMANCE)
    useEffect(() => {
      if (appliedProfileRef.current === graphicsProfile) return
      const renderer = rendererRef.current
      const earthUniforms = earthUniformsRef.current
      const cloudsUniforms = cloudsUniformsRef.current
      if (!renderer || !earthUniforms || !cloudsUniforms) return
      appliedProfileRef.current = graphicsProfile

      const spec = PROFILE_SPECS[graphicsProfile]
      const hwMaxAniso = renderer.capabilities.getMaxAnisotropy()
      const aniso = Math.min(hwMaxAniso, spec.maxAniso)
      const container = mountRef.current
      const w = container?.clientWidth || window.innerWidth
      const h = container?.clientHeight || window.innerHeight
      const targetDpr = computeRenderPixelRatio(
        w,
        h,
        window.devicePixelRatio || 1,
        spec.maxDpr,
        isSoftwareRendererRef.current,
      )
      effectiveDprRef.current = targetDpr
      renderer.setPixelRatio(targetDpr)

      const loader = new THREE.TextureLoader()
      const cloudsTex = loadCachedTexture(loader, spec.cloudsTex, false, aniso, () =>
        paintOnceRef.current?.(),
      )
      earthUniforms.uDayMap.value = loadCachedTexture(loader, spec.dayTex, true, aniso, () =>
        paintOnceRef.current?.(),
      )
      earthUniforms.uNightMap.value = loadCachedTexture(loader, spec.nightTex, true, aniso, () =>
        paintOnceRef.current?.(),
      )
      earthUniforms.uSpecularMap.value = loadCachedTexture(loader, spec.specTex, false, aniso, () =>
        paintOnceRef.current?.(),
      )
      earthUniforms.uCloudsMap.value = cloudsTex
      if (spec.elevTex) {
        earthUniforms.uElevMap.value = loadCachedTexture(loader, spec.elevTex, false, aniso, () =>
          paintOnceRef.current?.(),
        )
      }
      earthUniforms.uBumpStrength.value = spec.bumpStrength
      earthUniforms.uCloudShadowStrength.value = settingsRef.current.showClouds
        ? spec.cloudShadowStrength
        : 0.0
      earthUniforms.uIs4kNight.value = spec.is4kNight ? 1.0 : 0.0
      cloudsUniforms.uCloudsMap.value = cloudsTex

      if (earthMeshRef.current) {
        const oldGeo = earthMeshRef.current.geometry
        earthMeshRef.current.geometry = new THREE.SphereGeometry(
          EARTH_RADIUS,
          spec.earthSegments[0],
          spec.earthSegments[1],
        )
        oldGeo.dispose()
      }
      if (cloudsMeshRef.current) {
        const oldGeo = cloudsMeshRef.current.geometry
        cloudsMeshRef.current.geometry = new THREE.SphereGeometry(
          EARTH_RADIUS + 0.01,
          spec.cloudSegments[0],
          spec.cloudSegments[1],
        )
        oldGeo.dispose()
      }
      paintOnceRef.current?.()
    }, [graphicsProfile])

    useEffect(() => {
      const mixVal = dayNightLighting ? 1.0 : 0.0
      if (earthUniformsRef.current) {
        earthUniformsRef.current.uDayNightMix.value = mixVal
      }
      if (cloudsUniformsRef.current) {
        cloudsUniformsRef.current.uDayNightMix.value = mixVal
      }
      if (atmosUniformsRef.current) {
        atmosUniformsRef.current.uDayNightMix.value = mixVal
      }
    }, [dayNightLighting])

    useEffect(() => {
      if (cloudsMeshRef.current) {
        cloudsMeshRef.current.visible = showClouds
      }
      if (earthUniformsRef.current) {
        earthUniformsRef.current.uCloudShadowStrength.value = showClouds
          ? PROFILE_SPECS[graphicsProfile].cloudShadowStrength
          : 0.0
      }
    }, [showClouds, graphicsProfile])

    useEffect(() => {
      if (controlsRef.current) {
        controlsRef.current.autoRotate = autoRotate && !reducedMotion
      }
    }, [autoRotate, reducedMotion])

    useEffect(() => {
      const group = markerGroupRef.current
      if (!group) return

      while (group.children.length > 0) {
        const child = group.children.pop()
        if (child instanceof THREE.Mesh) {
          child.geometry.dispose()
          if (Array.isArray(child.material)) {
            child.material.forEach((m) => m.dispose())
          } else {
            child.material.dispose()
          }
        }
      }
      hitMeshRef.current = null

      if (clusters.length === 0) return

      const count = clusters.length
      const dotGeo = new THREE.SphereGeometry(0.0044, 10, 10)
      const dotMat = new THREE.MeshBasicMaterial({
        color: 0xffffff,
        toneMapped: false,
      })
      const visibleMesh = new THREE.InstancedMesh(dotGeo, dotMat, count)

      const haloGeo = new THREE.RingGeometry(0.0052, 0.0088, 16)
      const haloMat = new THREE.MeshBasicMaterial({
        color: 0x20efad,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.34,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      })
      const haloMesh = new THREE.InstancedMesh(haloGeo, haloMat, count)

      const hitGeo = new THREE.SphereGeometry(0.022, 8, 8)
      const hitMat = new THREE.MeshBasicMaterial({ visible: false })
      const hitMesh = new THREE.InstancedMesh(hitGeo, hitMat, count)

      const dummy = new THREE.Object3D()
      const colorGreen = new THREE.Color(0x20efad)
      const colorBrightGreen = new THREE.Color(0x88ffdc)
      const colorCyan = new THREE.Color(0x43c9e9)
      const lookTarget = new THREE.Vector3()

      for (let i = 0; i < count; i++) {
        const c = clusters[i]
        const [x, y, z] = latLonToVector3(c.latitude, c.longitude, MARKER_ALTITUDE)
        const isSelected = c.id === selectedClusterId
        const weight = Math.min(1.52, 0.78 + Math.log2(c.stations.length + 1) * 0.21)
        const dotScale = isSelected ? weight * 1.35 : weight

        dummy.position.set(x, y, z)
        dummy.rotation.set(0, 0, 0)
        dummy.scale.setScalar(dotScale)
        dummy.updateMatrix()
        visibleMesh.setMatrixAt(i, dummy.matrix)
        visibleMesh.setColorAt(
          i,
          isSelected ? colorCyan : c.stations.length >= 6 ? colorBrightGreen : colorGreen,
        )

        lookTarget.set(x * 2, y * 2, z * 2)
        dummy.position.set(x, y, z)
        dummy.lookAt(lookTarget)
        dummy.scale.setScalar(dotScale * 1.05)
        dummy.updateMatrix()
        haloMesh.setMatrixAt(i, dummy.matrix)

        dummy.position.set(x, y, z)
        dummy.rotation.set(0, 0, 0)
        dummy.scale.setScalar(Math.max(1.0, weight * 0.85))
        dummy.updateMatrix()
        hitMesh.setMatrixAt(i, dummy.matrix)
      }

      visibleMesh.instanceMatrix.needsUpdate = true
      if (visibleMesh.instanceColor) visibleMesh.instanceColor.needsUpdate = true
      haloMesh.instanceMatrix.needsUpdate = true
      hitMesh.instanceMatrix.needsUpdate = true
      hitMeshRef.current = hitMesh

      group.add(visibleMesh)
      group.add(haloMesh)
      group.add(hitMesh)
    }, [clusters, selectedClusterId])

    useEffect(() => {
      const beacon = beaconGroupRef.current
      if (!beacon) return

      const selectedCluster = clusters.find((c) => c.id === selectedClusterId)
      const coords =
        activeStationCoords ??
        (selectedCluster
          ? {
              latitude: selectedCluster.latitude,
              longitude: selectedCluster.longitude,
            }
          : null)

      if (!coords) {
        beacon.visible = false
        return
      }

      const [x, y, z] = latLonToVector3(
        coords.latitude,
        coords.longitude,
        MARKER_ALTITUDE + 0.002,
      )
      beacon.position.set(x, y, z)
      beacon.lookAt(x * 2, y * 2, z * 2)
      beacon.visible = true
    }, [clusters, selectedClusterId, activeStationCoords])

    // Suppress unused ref warning for sunLightRef
    void sunLightRef
    void classifyZoomZone

    return (
      <div
        className="globe-canvas-wrap"
        aria-label="Interactive 3D Earth, SONORA-01 satellite, and live Solar System"
      >
        <div className="globe-mount" ref={mountRef} />

        {hover && hover.kind === 'cluster' && orbitalPhase === 'planet' && (
          <div
            className="globe-tooltip"
            style={{
              transform: `translate3d(${Math.min(
                window.innerWidth - 220,
                Math.max(14, hover.x + 16),
              )}px, ${Math.max(76, hover.y - 44)}px, 0)`,
            }}
            role="status"
            aria-live="polite"
          >
            <div className="globe-tooltip-loc">
              <span className="live-dot" />
              <strong>{hover.cluster.label}</strong>
              <span>{hover.cluster.country}</span>
            </div>
            <div className="globe-tooltip-meta">
              <span>
                {hover.cluster.stations.length}{' '}
                {hover.cluster.stations.length === 1 ? 'SIGNAL' : 'SIGNALS'}
              </span>
              <span>
                {formatCoordinates(hover.cluster.latitude, hover.cluster.longitude)}
              </span>
            </div>
          </div>
        )}

        {hover && hover.kind === 'satellite' && orbitalPhase === 'planet' && (
          <div
            className="globe-tooltip satellite-tooltip"
            style={{
              transform: `translate3d(${Math.min(
                window.innerWidth - 245,
                Math.max(14, hover.x + 18),
              )}px, ${Math.max(76, hover.y - 54)}px, 0)`,
            }}
            role="status"
            aria-live="polite"
          >
            <div className="sat-tip-title">
              <span className="live-dot" />
              <strong>SONORA-01</strong>
            </div>
            <div className="sat-tip-sub">ORBITAL COMMUNICATIONS</div>
            <div className="sat-tip-status">
              <span>STATUS: OPERATIONAL</span>
              <em>CLICK TO BOARD</em>
            </div>
          </div>
        )}

        {hover && hover.kind === 'celestial' && orbitalPhase === 'planet' && (
          <div
            className="globe-tooltip satellite-tooltip"
            style={{
              transform: `translate3d(${Math.min(
                window.innerWidth - 230,
                Math.max(14, hover.x + 16),
              )}px, ${Math.max(76, hover.y - 46)}px, 0)`,
            }}
            role="status"
            aria-live="polite"
          >
            <div className="sat-tip-title">
              <span
                className="live-dot"
                style={{
                  background: CELESTIAL_FACTS[hover.bodyId].accentColor,
                  boxShadow: `0 0 10px ${CELESTIAL_FACTS[hover.bodyId].accentColor}`,
                }}
              />
              <strong>{CELESTIAL_FACTS[hover.bodyId].name.toUpperCase()}</strong>
            </div>
            <div className="sat-tip-sub">
              {CELESTIAL_FACTS[hover.bodyId].category.toUpperCase()} · CLICK TO INSPECT
            </div>
          </div>
        )}
        {contextLost && (
          <div
            className="webgl-context-overlay"
            role="alert"
            aria-live="assertive"
          >
            <div className="webgl-context-card">
              <span className="mono">GRAPHICS RECOVERY // WEBGL CONTEXT PAUSED</span>
              <p>
                Your browser temporarily released GPU memory. SONORA is waiting to restore the 3D globe, or you can switch to the 2D satellite map immediately.
              </p>
              <button
                type="button"
                className="primary-tune-btn"
                onClick={() => onWebGLError?.()}
              >
                Switch to 2D Map
              </button>
            </div>
          </div>
        )}
      </div>
    )
  }),
)
