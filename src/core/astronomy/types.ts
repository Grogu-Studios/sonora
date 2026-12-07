export type CelestialBodyId =
  | 'sun'
  | 'mercury'
  | 'venus'
  | 'earth'
  | 'moon'
  | 'mars'
  | 'jupiter'
  | 'saturn'
  | 'uranus'
  | 'neptune'

export type ZoomScaleZone =
  | 'close-earth'
  | 'earth-orbit'
  | 'lunar-orbit'
  | 'inner-system'
  | 'wider-system'

export interface Vec3 {
  x: number
  y: number
  z: number
}

export interface CelestialFacts {
  id: CelestialBodyId
  name: string
  category: 'Star' | 'Terrestrial Planet' | 'Natural Satellite' | 'Gas Giant' | 'Ice Giant'
  meanDistanceAu: number
  orbitalPeriodDays: number
  orbitalPeriodLabel: string
  diameterKm: number
  rotationPeriodLabel: string
  axialTiltDeg: number
  moonsCount: number
  description: string
  /** Visual compressed orbital radius in scene Earth-radii (documented non-linear compression) */
  displayOrbitRadius: number
  /** Visual display radius in scene Earth-radii (Earth = 1.0) */
  displayRadius: number
  accentColor: string
}

export interface BodyEphemerisState {
  id: CelestialBodyId
  /** True heliocentric J2000 ecliptic coordinates in Astronomical Units (AU) */
  heliocentricAu: Vec3
  /** True current distance from the Sun in AU */
  distanceFromSunAu: number
  /** Heliocentric ecliptic longitude in degrees [0, 360) */
  eclipticLongitudeDeg: number
  /** Heliocentric ecliptic latitude in degrees [-90, 90] */
  eclipticLatitudeDeg: number
  /** Compressed visualization position in Earth-centered scene coordinates (Earth = 0,0,0) */
  renderPosition: Vec3
}

export interface LunarEphemerisState extends BodyEphemerisState {
  /** Geocentric ecliptic longitude in degrees [0, 360) */
  geocentricLongitudeDeg: number
  /** Geocentric ecliptic latitude in degrees */
  geocentricLatitudeDeg: number
  /** Actual Earth-Moon distance in km */
  distanceFromEarthKm: number
  /** Illumination fraction [0, 1] emerging from Sun-Earth-Moon elongation */
  illuminationFraction: number
  /** Phase angle in degrees [0, 360): 0=New, 90=First Quarter, 180=Full, 270=Last Quarter */
  phaseAngleDeg: number
  phaseName: string
}

export interface SolarSystemSnapshot {
  utcTimestampMs: number
  julianDate: number
  /** Unit vector from Earth toward the Sun in Earth-fixed geographic coordinates (Three.js SphereGeometry frame) */
  earthFixedSunDir: Vec3
  /** Subsolar latitude/longitude on Earth (degrees) derived from true ecliptic solar position + GMST */
  subsolarLatDeg: number
  subsolarLonDeg: number
  /** Unit vector from Earth toward the Sun in ecliptic/cosmos rendering coordinates */
  cosmosSunDir: Vec3
  /** Position of the Sun in Earth-centered compressed rendering coordinates */
  sunRenderPos: Vec3
  bodies: Record<CelestialBodyId, BodyEphemerisState>
  moon: LunarEphemerisState
}

export type TimeRatePreset = 0 | 1 | 3600 | 86400 | 604800 | 2592000

export interface AstronomicalTimeState {
  simulatedUtcMs: number
  rate: TimeRatePreset
  isPaused: boolean
  isSimulated: boolean
}
