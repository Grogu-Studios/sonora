import type {
  RadioStation,
  StationCluster,
  StationReliabilityProvider,
} from './types'

const DEG2RAD = Math.PI / 180
const EARTH_RADIUS_KM = 6371

export function haversineDistanceKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number,
): number {
  const dLat = (lat2 - lat1) * DEG2RAD
  const dLon = (lon2 - lon1) * DEG2RAD
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1 * DEG2RAD) *
      Math.cos(lat2 * DEG2RAD) *
      Math.sin(dLon / 2) ** 2
  return 2 * EARTH_RADIUS_KM * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
}

/**
 * Converts geographic latitude/longitude (degrees) into a 3D point on a sphere
 * matching Three.js SphereGeometry default equirectangular UV mapping.
 */
export function latLonToVector3(
  lat: number,
  lon: number,
  radius = 1,
): [number, number, number] {
  const phi = (90 - lat) * DEG2RAD
  const theta = (lon + 180) * DEG2RAD
  const x = -radius * Math.sin(phi) * Math.cos(theta)
  const y = radius * Math.cos(phi)
  const z = radius * Math.sin(phi) * Math.sin(theta)
  return [x, y, z]
}

/**
 * Inverse of latLonToVector3: converts a 3D point on a unit/scaled sphere back to lat/lon.
 */
export function vector3ToLatLon(
  x: number,
  y: number,
  z: number,
): { latitude: number; longitude: number } {
  const r = Math.sqrt(x * x + y * y + z * z) || 1
  const lat = 90 - Math.acos(Math.max(-1, Math.min(1, y / r))) / DEG2RAD
  const theta = Math.atan2(z, -x)
  let lon = theta / DEG2RAD - 180
  if (lon < -180) lon += 360
  if (lon > 180) lon -= 360
  return { latitude: lat, longitude: lon }
}

export function formatCoordinates(lat?: number, lon?: number): string {
  if (typeof lat !== 'number' || typeof lon !== 'number') return 'GLOBAL SIGNAL'
  const latDir = lat >= 0 ? 'N' : 'S'
  const lonDir = lon >= 0 ? 'E' : 'W'
  return `${Math.abs(lat).toFixed(2)}°${latDir} · ${Math.abs(lon).toFixed(2)}°${lonDir}`
}

/**
 * Approximates solar local time at a given longitude from current UTC time.
 */
export function formatSolarLocalTime(lon?: number, now = new Date()): string {
  if (typeof lon !== 'number') return ''
  const offsetHours = Math.round(lon / 15)
  const utcMs = now.getTime() + now.getTimezoneOffset() * 60_000
  const local = new Date(utcMs + offsetHours * 3_600_000)
  const hh = String(local.getHours()).padStart(2, '0')
  const mm = String(local.getMinutes()).padStart(2, '0')
  return `${hh}:${mm} LOCAL`
}

/**
 * Returns the subsolar point (latitude, longitude) for realistic day/night Earth lighting.
 */
export function getSubsolarLatLon(now = new Date()): {
  latitude: number
  longitude: number
} {
  const startOfYear = Date.UTC(now.getUTCFullYear(), 0, 0)
  const dayOfYear = Math.floor((now.getTime() - startOfYear) / 86_400_000)
  // Solar declination approximation (-23.44° to +23.44°)
  const latitude = -23.44 * Math.cos(((2 * Math.PI) / 365) * (dayOfYear + 10))
  const utcHours =
    now.getUTCHours() + now.getUTCMinutes() / 60 + now.getUTCSeconds() / 3600
  // Sun is over 0° longitude at 12:00 UTC
  let longitude = (12 - utcHours) * 15
  if (longitude > 180) longitude -= 360
  if (longitude < -180) longitude += 360
  return { latitude, longitude }
}

/**
 * Clusters geo-located stations into clean geographic city/region nodes so the
 * globe stays fast, crisp, and browsable even with thousands of stations.
 */
export function clusterStations(
  stations: RadioStation[],
  gridDegrees = 1.15,
  health?: StationReliabilityProvider,
): StationCluster[] {
  const buckets = new Map<string, RadioStation[]>()

  for (const station of stations) {
    if (
      typeof station.latitude !== 'number' ||
      typeof station.longitude !== 'number' ||
      !Number.isFinite(station.latitude) ||
      !Number.isFinite(station.longitude)
    ) {
      continue
    }
    const latKey = Math.round(station.latitude / gridDegrees)
    const lonKey = Math.round(station.longitude / gridDegrees)
    const key = `${latKey}:${lonKey}`
    const existing = buckets.get(key)
    if (existing) {
      existing.push(station)
    } else {
      buckets.set(key, [station])
    }
  }

  const clusters: StationCluster[] = []
  const now = Date.now()

  for (const [key, group] of buckets.entries()) {
    // Sort stations inside a cluster by stream health & reliability first, then popularity/bitrate
    group.sort((a, b) => {
      if (health) {
        const rankDiff =
          health.getReliabilityRank(b, now) - health.getReliabilityRank(a, now)
        if (rankDiff !== 0) return rankDiff
      }
      return (
        (b.votes ?? 0) - (a.votes ?? 0) ||
        (b.bitrate ?? 0) - (a.bitrate ?? 0) ||
        a.name.localeCompare(b.name)
      )
    })

    let sumLat = 0
    let sumLon = 0
    for (const s of group) {
      sumLat += s.latitude ?? 0
      sumLon += s.longitude ?? 0
    }
    const avgLat = sumLat / group.length
    const avgLon = sumLon / group.length

    const lead = group[0]
    // Pick the most frequent city/state label in this cluster
    const cityCounts = new Map<string, number>()
    for (const s of group) {
      const candidate = (s.city || s.state || '').trim()
      if (candidate) {
        cityCounts.set(candidate, (cityCounts.get(candidate) ?? 0) + 1)
      }
    }
    let bestLabel = lead.city || lead.state || lead.country || 'Signal Node'
    let bestCount = 0
    for (const [city, count] of cityCounts.entries()) {
      if (count > bestCount) {
        bestLabel = city
        bestCount = count
      }
    }

    clusters.push({
      id: `cluster-${key}`,
      label: bestLabel,
      country: lead.country || 'International',
      countryCode: lead.countryCode || '',
      latitude: avgLat,
      longitude: avgLon,
      stations: group,
    })
  }

  clusters.sort((a, b) => b.stations.length - a.stations.length)
  return clusters
}

export function findNearestCluster(
  clusters: StationCluster[],
  lat: number,
  lon: number,
  maxDistanceKm = 1800,
): StationCluster | null {
  let nearest: StationCluster | null = null
  let minDistance = Infinity
  for (const cluster of clusters) {
    const d = haversineDistanceKm(lat, lon, cluster.latitude, cluster.longitude)
    if (d < minDistance && d <= maxDistanceKm) {
      minDistance = d
      nearest = cluster
    }
  }
  return nearest
}

