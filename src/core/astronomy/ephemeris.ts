// SPDX-License-Identifier: MIT OR Apache-2.0
// Copyright (c) 2026 GROGU STUDIOS

import { latLonToVector3 } from '../geo'
import { CELESTIAL_FACTS, PLANET_ORDER } from './celestialData'
import type {
  BodyEphemerisState,
  CelestialBodyId,
  LunarEphemerisState,
  SolarSystemSnapshot,
  Vec3,
} from './types'

/**
 * SONORA Astronomical Ephemeris Engine (Framework-Independent)
 *
 * MODEL & ACCURACY DISCLOSURE:
 * - Epoch: J2000.0 (JD 2451545.0, 2000-01-01 12:00:00 TT/UTC approximation).
 * - Planetary positions: NASA JPL "Approximate Positions of the Planets" (Standish 1992, Table 1,
 *   1800–2050 AD) mean Keplerian elements + secular rates + Newton–Raphson Kepler equation solver.
 *   Expected accuracy: ~0.05°–0.35° heliocentric ecliptic longitude for inner planets & ~0.1°–0.6°
 *   for outer planets over 1900–2050.
 * - Lunar position: Meeus "Astronomical Algorithms" truncated ELP2000 periodic series (principal
 *   evection, variation, annual equation, and inclination terms). Expected accuracy: ~0.3°–0.5°
 *   geocentric ecliptic longitude and accurate phase illumination (~1%).
 * - Coordinate Frame:
 *   1. True physical positions are computed in Heliocentric J2000 Ecliptic Cartesian AU (X toward
 *      Vernal Equinox, Z toward Ecliptic North).
 *   2. Visualization positions map ecliptic (X, Z_north, Y) -> Three.js right-handed (X, Y_up, -Z)
 *      so counter-clockwise prograde orbital motion is preserved when viewed from Ecliptic North,
 *      with compressed display radii and Earth anchored at scene origin (0,0,0) for jitter-free
 *      close-up planetary rendering!
 */

const DEG2RAD = Math.PI / 180
const RAD2DEG = 180 / Math.PI
const OBLIQUITY_J2000_DEG = 23.4392911

interface OrbitalElements {
  a0: number
  aDot: number
  e0: number
  eDot: number
  i0: number
  iDot: number
  L0: number
  LDot: number
  wBar0: number
  wBarDot: number
  O0: number
  ODot: number
  b?: number
  c?: number
  s?: number
  f?: number
}

// NASA JPL Table 1: Keplerian elements and rates per Julian century (1800–2050 AD)
const JPL_ELEMENTS: Record<
  Exclude<CelestialBodyId, 'sun' | 'moon'>,
  OrbitalElements
> = {
  mercury: {
    a0: 0.38709927,
    aDot: 0.00000037,
    e0: 0.20563593,
    eDot: 0.00001906,
    i0: 7.00497902,
    iDot: -0.00594749,
    L0: 252.2503235,
    LDot: 149472.67411175,
    wBar0: 77.45779628,
    wBarDot: 0.16047689,
    O0: 48.33076593,
    ODot: -0.12534081,
  },
  venus: {
    a0: 0.72333566,
    aDot: 0.0000039,
    e0: 0.00677672,
    eDot: -0.00004107,
    i0: 3.39467605,
    iDot: -0.0007889,
    L0: 181.9790995,
    LDot: 58517.81538729,
    wBar0: 131.60246718,
    wBarDot: 0.00268329,
    O0: 76.67984255,
    ODot: -0.27769418,
  },
  earth: {
    a0: 1.00000261,
    aDot: 0.00000562,
    e0: 0.01671123,
    eDot: -0.00004392,
    i0: -0.00001531,
    iDot: -0.01294668,
    L0: 100.46457166,
    LDot: 35999.37244981,
    wBar0: 102.93768193,
    wBarDot: 0.32327364,
    O0: 0.0,
    ODot: 0.0,
  },
  mars: {
    a0: 1.52371034,
    aDot: 0.00001847,
    e0: 0.0933941,
    eDot: 0.00007882,
    i0: 1.84969142,
    iDot: -0.00813131,
    L0: -4.55343205,
    LDot: 19140.30268499,
    wBar0: -23.94362959,
    wBarDot: 0.44441088,
    O0: 49.55953891,
    ODot: -0.29257343,
  },
  jupiter: {
    a0: 5.202887,
    aDot: -0.00011607,
    e0: 0.04838624,
    eDot: -0.00013253,
    i0: 1.30439695,
    iDot: -0.00183714,
    L0: 34.39644051,
    LDot: 3034.74612775,
    wBar0: 14.72847983,
    wBarDot: 0.21252668,
    O0: 100.47390909,
    ODot: 0.20469106,
    b: -0.00012452,
    c: 0.0606406,
    s: -0.35635438,
    f: 38.35125,
  },
  saturn: {
    a0: 9.53667594,
    aDot: -0.0012506,
    e0: 0.05386179,
    eDot: -0.00050991,
    i0: 2.48599187,
    iDot: 0.00193609,
    L0: 49.95424423,
    LDot: 1222.49362201,
    wBar0: 92.59887831,
    wBarDot: -0.41897216,
    O0: 113.66242448,
    ODot: -0.28867794,
    b: 0.00025899,
    c: -0.13434469,
    s: 0.87320147,
    f: 38.35125,
  },
  uranus: {
    a0: 19.18916464,
    aDot: -0.00196176,
    e0: 0.04725744,
    eDot: -0.00004397,
    i0: 0.77263783,
    iDot: -0.00242939,
    L0: 313.23810451,
    LDot: 428.48202785,
    wBar0: 170.9542763,
    wBarDot: 0.40805281,
    O0: 74.01692503,
    ODot: 0.04240589,
    b: 0.00058331,
    c: -0.97731848,
    s: 0.17689245,
    f: 7.67025,
  },
  neptune: {
    a0: 30.06992276,
    aDot: 0.00026291,
    e0: 0.00859048,
    eDot: 0.00005105,
    i0: 1.77004347,
    iDot: 0.00035372,
    L0: -55.12002969,
    LDot: 218.45945325,
    wBar0: 44.96476227,
    wBarDot: -0.32241464,
    O0: 131.78422574,
    ODot: -0.00508664,
    b: -0.00041348,
    c: 0.68346318,
    s: -0.10162547,
    f: 7.67025,
  },
}

function normalizeDeg360(deg: number): number {
  const m = deg % 360
  return m < 0 ? m + 360 : m
}

function normalizeDeg180(deg: number): number {
  let d = normalizeDeg360(deg)
  if (d > 180) d -= 360
  return d
}

export function utcMsToJulianDate(utcMs: number): number {
  return utcMs / 86_400_000 + 2440587.5
}

/**
 * Computes Greenwich Mean Sidereal Time (degrees) from Julian Date.
 */
export function julianDateToGmstDeg(jd: number): number {
  const T = (jd - 2451545.0) / 36525.0
  const gmst =
    280.46061837 +
    360.98564736629 * (jd - 2451545.0) +
    0.000387933 * T * T -
    (T * T * T) / 38710000.0
  return normalizeDeg360(gmst)
}

/**
 * Solves Kepler's Equation M = E - e*sin(E) via Newton-Raphson iteration.
 */
function solveKepler(Mrad: number, e: number): number {
  let E = Mrad + e * Math.sin(Mrad)
  for (let i = 0; i < 6; i++) {
    const dE = (E - e * Math.sin(E) - Mrad) / (1 - e * Math.cos(E))
    E -= dE
    if (Math.abs(dE) < 1e-8) break
  }
  return E
}

/**
 * Maps heliocentric J2000 ecliptic (X, Y, Z_north) to compressed Three.js heliocentric
 * scene coordinates (X_east, Y_north, -Z) preserving true orbital angles & inclinations.
 */
function eclipticDirToDisplayPos(
  xAu: number,
  yAu: number,
  zAu: number,
  displayRadius: number,
): Vec3 {
  const r = Math.hypot(xAu, yAu, zAu) || 1
  const nx = xAu / r
  const ny = yAu / r
  const nz = zAu / r
  return {
    x: nx * displayRadius,
    y: nz * displayRadius,
    z: -ny * displayRadius,
  }
}

function computePlanetHeliocentric(
  id: Exclude<CelestialBodyId, 'sun' | 'moon'>,
  T: number,
): {
  heliocentricAu: Vec3
  distanceAu: number
  lonDeg: number
  latDeg: number
  helioDisplayPos: Vec3
} {
  const el = JPL_ELEMENTS[id]
  const a = el.a0 + el.aDot * T
  const e = el.e0 + el.eDot * T
  const I = (el.i0 + el.iDot * T) * DEG2RAD
  const L = el.L0 + el.LDot * T
  const wBar = el.wBar0 + el.wBarDot * T
  const O = (el.O0 + el.ODot * T) * DEG2RAD

  const w = (wBar - (el.O0 + el.ODot * T)) * DEG2RAD
  let Mdeg = L - wBar
  if (el.b !== undefined && el.c !== undefined && el.s !== undefined && el.f !== undefined) {
    const fT = el.f * T * DEG2RAD
    Mdeg += el.b * T * T + el.c * Math.cos(fT) + el.s * Math.sin(fT)
  }
  const Mrad = normalizeDeg180(Mdeg) * DEG2RAD
  const E = solveKepler(Mrad, e)

  const xPrime = a * (Math.cos(E) - e)
  const yPrime = a * Math.sqrt(1 - e * e) * Math.sin(E)

  const cosO = Math.cos(O)
  const sinO = Math.sin(O)
  const cosW = Math.cos(w)
  const sinW = Math.sin(w)
  const cosI = Math.cos(I)
  const sinI = Math.sin(I)

  const xEcl =
    (cosW * cosO - sinW * sinO * cosI) * xPrime +
    (-sinW * cosO - cosW * sinO * cosI) * yPrime
  const yEcl =
    (cosW * sinO + sinW * cosO * cosI) * xPrime +
    (-sinW * sinO + cosW * cosO * cosI) * yPrime
  const zEcl = sinW * sinI * xPrime + cosW * sinI * yPrime

  const distanceAu = Math.hypot(xEcl, yEcl, zEcl)
  const lonDeg = normalizeDeg360(Math.atan2(yEcl, xEcl) * RAD2DEG)
  const latDeg = Math.asin(Math.max(-1, Math.min(1, zEcl / (distanceAu || 1)))) * RAD2DEG

  // Scale radial eccentricity gently around displayOrbitRadius so elliptical shape is preserved
  const baseDisplayR = CELESTIAL_FACTS[id].displayOrbitRadius
  const eccFactor = distanceAu / (a || 1)
  const helioDisplayPos = eclipticDirToDisplayPos(
    xEcl,
    yEcl,
    zEcl,
    baseDisplayR * eccFactor,
  )

  return {
    heliocentricAu: { x: xEcl, y: yEcl, z: zEcl },
    distanceAu,
    lonDeg,
    latDeg,
    helioDisplayPos,
  }
}

function classifyLunarPhase(phaseAngleDeg: number): string {
  const a = normalizeDeg360(phaseAngleDeg)
  if (a < 15 || a >= 345) return 'New Moon'
  if (a < 75) return 'Waxing Crescent'
  if (a < 105) return 'First Quarter'
  if (a < 165) return 'Waxing Gibbous'
  if (a < 195) return 'Full Moon'
  if (a < 255) return 'Waning Gibbous'
  if (a < 285) return 'Last Quarter'
  return 'Waning Crescent'
}

/**
 * Truncated Meeus/ELP2000 analytical lunar ephemeris (geocentric ecliptic coordinates + phase).
 */
function computeMoonGeocentric(
  T: number,
  earthHelioAu: Vec3,
  solarGeoLonDeg: number,
): {
  geocentricLonDeg: number
  geocentricLatDeg: number
  distanceKm: number
  phaseAngleDeg: number
  illuminationFraction: number
  phaseName: string
  earthCenteredRenderPos: Vec3
  heliocentricAu: Vec3
} {
  // Fundamental Delaunay arguments (degrees)
  const Lp = normalizeDeg360(218.3164477 + 481267.88123421 * T)
  const D = normalizeDeg360(297.8501921 + 445267.1114034 * T) * DEG2RAD
  const M = normalizeDeg360(357.5291092 + 35999.0502909 * T) * DEG2RAD
  const Mp = normalizeDeg360(134.9633964 + 477198.8675055 * T) * DEG2RAD
  const F = normalizeDeg360(93.272095 + 483202.0175233 * T) * DEG2RAD

  // Principal ecliptic longitude perturbations (degrees)
  const lonCorr =
    6.288774 * Math.sin(Mp) +
    1.274027 * Math.sin(2 * D - Mp) +
    0.658314 * Math.sin(2 * D) +
    0.213618 * Math.sin(2 * Mp) -
    0.185116 * Math.sin(M) -
    0.114332 * Math.sin(2 * F) +
    0.058793 * Math.sin(2 * D - 2 * Mp) +
    0.057066 * Math.sin(2 * D - M - Mp) +
    0.053322 * Math.sin(2 * D + Mp) +
    0.045758 * Math.sin(2 * D - M)

  const geocentricLonDeg = normalizeDeg360(Lp + lonCorr)

  // Principal ecliptic latitude perturbations (degrees)
  const geocentricLatDeg =
    5.128122 * Math.sin(F) +
    0.280602 * Math.sin(Mp + F) +
    0.277693 * Math.sin(Mp - F) +
    0.173237 * Math.sin(2 * D - F)

  // Geocentric distance (km)
  const distanceKm =
    385000.56 -
    20905.355 * Math.cos(Mp) -
    3699.111 * Math.cos(2 * D - Mp) -
    2955.968 * Math.cos(2 * D) -
    569.925 * Math.cos(2 * Mp)

  const lonR = geocentricLonDeg * DEG2RAD
  const latR = geocentricLatDeg * DEG2RAD
  const distAu = distanceKm / 149_597_870.7

  const dxAu = distAu * Math.cos(latR) * Math.cos(lonR)
  const dyAu = distAu * Math.cos(latR) * Math.sin(lonR)
  const dzAu = distAu * Math.sin(latR)

  const moonDisplayR = CELESTIAL_FACTS.moon.displayOrbitRadius
  const earthCenteredRenderPos = eclipticDirToDisplayPos(
    dxAu,
    dyAu,
    dzAu,
    moonDisplayR,
  )

  const phaseAngleDeg = normalizeDeg360(geocentricLonDeg - solarGeoLonDeg)
  const illuminationFraction = (1 - Math.cos(phaseAngleDeg * DEG2RAD)) * 0.5
  const phaseName = classifyLunarPhase(phaseAngleDeg)

  return {
    geocentricLonDeg,
    geocentricLatDeg,
    distanceKm,
    phaseAngleDeg,
    illuminationFraction,
    phaseName,
    earthCenteredRenderPos,
    heliocentricAu: {
      x: earthHelioAu.x + dxAu,
      y: earthHelioAu.y + dyAu,
      z: earthHelioAu.z + dzAu,
    },
  }
}

/**
 * Computes the complete, coherent Solar System state for any UTC timestamp.
 * All positions, orbital paths, Earth's day/night terminator, and lunar phases
 * emerge from this single authoritative calculation.
 */
export function computeSolarSystemSnapshot(
  utcTimestampMs: number,
): SolarSystemSnapshot {
  const jd = utcMsToJulianDate(utcTimestampMs)
  const T = (jd - 2451545.0) / 36525.0

  // 1. Compute all 8 planets in heliocentric J2000 ecliptic coordinates
  const planetResults = {} as Record<
    Exclude<CelestialBodyId, 'sun' | 'moon'>,
    ReturnType<typeof computePlanetHeliocentric>
  >
  for (const id of PLANET_ORDER) {
    planetResults[id] = computePlanetHeliocentric(id, T)
  }

  const earthRes = planetResults.earth
  const earthHelioDisplay = earthRes.helioDisplayPos

  // 2. Anchor Earth at scene origin (0,0,0) -> shift Sun & all planets by -earthHelioDisplay!
  const sunRenderPos: Vec3 = {
    x: -earthHelioDisplay.x,
    y: -earthHelioDisplay.y,
    z: -earthHelioDisplay.z,
  }
  const sunLen = Math.hypot(sunRenderPos.x, sunRenderPos.y, sunRenderPos.z) || 1
  const cosmosSunDir: Vec3 = {
    x: sunRenderPos.x / sunLen,
    y: sunRenderPos.y / sunLen,
    z: sunRenderPos.z / sunLen,
  }

  // 3. Authoritative Earth subsolar lat/lon from true apparent geocentric Sun ecliptic longitude
  const solarGeoLonDeg = normalizeDeg360(earthRes.lonDeg + 180)
  const oblRad = (OBLIQUITY_J2000_DEG - 0.0130042 * T) * DEG2RAD
  const sunLonRad = solarGeoLonDeg * DEG2RAD

  // Right ascension & declination of the Sun
  const raDeg = normalizeDeg360(
    Math.atan2(Math.cos(oblRad) * Math.sin(sunLonRad), Math.cos(sunLonRad)) *
      RAD2DEG,
  )
  const decDeg =
    Math.asin(Math.max(-1, Math.min(1, Math.sin(oblRad) * Math.sin(sunLonRad)))) *
    RAD2DEG

  const gmstDeg = julianDateToGmstDeg(jd)
  const subsolarLonDeg = normalizeDeg180(raDeg - gmstDeg)
  const subsolarLatDeg = decDeg
  const [sx, sy, sz] = latLonToVector3(subsolarLatDeg, subsolarLonDeg, 1)

  // 4. Compute Moon geocentric position & phase from Sun-Earth-Moon geometry
  const moonCalc = computeMoonGeocentric(T, earthRes.heliocentricAu, solarGeoLonDeg)

  // 5. Assemble unified body map (renderPosition is in Earth-centered scene coordinates)
  const bodies = {} as Record<CelestialBodyId, BodyEphemerisState>

  bodies.sun = {
    id: 'sun',
    heliocentricAu: { x: 0, y: 0, z: 0 },
    distanceFromSunAu: 0,
    eclipticLongitudeDeg: 0,
    eclipticLatitudeDeg: 0,
    renderPosition: sunRenderPos,
  }

  for (const id of PLANET_ORDER) {
    const p = planetResults[id]
    bodies[id] = {
      id,
      heliocentricAu: p.heliocentricAu,
      distanceFromSunAu: p.distanceAu,
      eclipticLongitudeDeg: p.lonDeg,
      eclipticLatitudeDeg: p.latDeg,
      renderPosition:
        id === 'earth'
          ? { x: 0, y: 0, z: 0 }
          : {
              x: p.helioDisplayPos.x - earthHelioDisplay.x,
              y: p.helioDisplayPos.y - earthHelioDisplay.y,
              z: p.helioDisplayPos.z - earthHelioDisplay.z,
            },
    }
  }

  const moonState: LunarEphemerisState = {
    id: 'moon',
    heliocentricAu: moonCalc.heliocentricAu,
    distanceFromSunAu: Math.hypot(
      moonCalc.heliocentricAu.x,
      moonCalc.heliocentricAu.y,
      moonCalc.heliocentricAu.z,
    ),
    eclipticLongitudeDeg: normalizeDeg360(
      Math.atan2(moonCalc.heliocentricAu.y, moonCalc.heliocentricAu.x) * RAD2DEG,
    ),
    eclipticLatitudeDeg: moonCalc.geocentricLatDeg,
    geocentricLongitudeDeg: moonCalc.geocentricLonDeg,
    geocentricLatitudeDeg: moonCalc.geocentricLatDeg,
    distanceFromEarthKm: moonCalc.distanceKm,
    illuminationFraction: moonCalc.illuminationFraction,
    phaseAngleDeg: moonCalc.phaseAngleDeg,
    phaseName: moonCalc.phaseName,
    renderPosition: moonCalc.earthCenteredRenderPos,
  }
  bodies.moon = moonState

  return {
    utcTimestampMs,
    julianDate: jd,
    earthFixedSunDir: { x: sx, y: sy, z: sz },
    subsolarLatDeg,
    subsolarLonDeg,
    cosmosSunDir,
    sunRenderPos,
    bodies,
    moon: moonState,
  }
}

/**
 * Generates heliocentric orbital trajectory vertices (shifted into Earth-centered display space
 * when rendered around `sunRenderPos`) matching the exact JPL inclination & longitude of ascending node.
 */
export function samplePlanetOrbitLoop(
  id: Exclude<CelestialBodyId, 'sun' | 'moon'>,
  segments = 160,
): Vec3[] {
  const el = JPL_ELEMENTS[id]
  const displayR = CELESTIAL_FACTS[id].displayOrbitRadius
  const I = el.i0 * DEG2RAD
  const O = el.O0 * DEG2RAD
  const w = (el.wBar0 - el.O0) * DEG2RAD
  const e = el.e0

  const cosO = Math.cos(O)
  const sinO = Math.sin(O)
  const cosW = Math.cos(w)
  const sinW = Math.sin(w)
  const cosI = Math.cos(I)
  const sinI = Math.sin(I)

  const pts: Vec3[] = []
  for (let i = 0; i < segments; i++) {
    const E = (i / segments) * Math.PI * 2
    const xPrime = Math.cos(E) - e
    const yPrime = Math.sqrt(1 - e * e) * Math.sin(E)

    const xEcl =
      (cosW * cosO - sinW * sinO * cosI) * xPrime +
      (-sinW * cosO - cosW * sinO * cosI) * yPrime
    const yEcl =
      (cosW * sinO + sinW * cosO * cosI) * xPrime +
      (-sinW * sinO + cosW * cosO * cosI) * yPrime
    const zEcl = sinW * sinI * xPrime + cosW * sinI * yPrime

    const rFactor = Math.hypot(xEcl, yEcl, zEcl)
    pts.push(eclipticDirToDisplayPos(xEcl, yEcl, zEcl, displayR * rFactor))
  }
  return pts
}
