// SPDX-License-Identifier: MIT OR Apache-2.0
// Copyright (c) 2026 GROGU STUDIOS

import { CURATED_FALLBACK_STATIONS } from './fallbackStations'
import { haversineDistanceKm } from './geo'
import {
  sanitizeRadioStation,
  sanitizeText,
  validateExternalUrl,
} from './guardian/security'
import type {
  RadioDiscoveryResult,
  RadioStation,
  RecoverySuggestions,
  StationCluster,
  StationReliabilityProvider,
  StationSearchOptions,
} from './types'

const RADIO_BROWSER_MIRRORS = [
  'https://de1.api.radio-browser.info',
  'https://nl1.api.radio-browser.info',
  'https://at1.api.radio-browser.info',
  'https://fi1.api.radio-browser.info',
]

const CACHE_TTL_MS = 1000 * 60 * 15 // 15 minutes

// Browser-compatible audio codecs; filter out WMA, FLAC, and raw unknown containers
const PLAYABLE_CODECS = new Set([
  'MP3',
  'AAC',
  'AAC+',
  'OGG',
  'OPUS',
  'MP4',
  'M4A',
  'WEBM',
  'HLS',
])

const UNPLAYABLE_EXTENSIONS = [
  '.pls',
  '.m3u',
  '.asx',
  '.ram',
  '.xspf',
  '.wma',
  '.wax',
  '.rm',
]

interface RawRadioBrowserStation {
  stationuuid?: string
  name?: string
  url?: string
  url_resolved?: string
  homepage?: string
  favicon?: string
  tags?: string
  country?: string
  countrycode?: string
  state?: string
  geo_lat?: number | string | null
  geo_long?: number | string | null
  codec?: string
  bitrate?: number
  votes?: number
  clickcount?: number
  hls?: number
  lastcheckok?: number
}

function isValidStreamUrl(raw: string): boolean {
  return validateExternalUrl(raw, { allowHttp: true }).valid
}

function parseCoordinate(
  value: unknown,
  min: number,
  max: number,
): number | undefined {
  if (typeof value === 'number' && Number.isFinite(value)) {
    if (value >= min && value <= max && value !== 0) return value
    return undefined
  }
  if (typeof value === 'string' && value.trim() !== '') {
    const n = Number(value)
    if (Number.isFinite(n) && n >= min && n <= max && n !== 0) return n
  }
  return undefined
}

function normalizeStation(raw: RawRadioBrowserStation): RadioStation | null {
  const streamUrl = (raw.url_resolved || raw.url || '').trim()
  if (!streamUrl || !isValidStreamUrl(streamUrl)) return null

  const name = sanitizeText(raw.name || '', 96)
  if (!name || name.length < 2) return null

  const lowerUrl = streamUrl.toLowerCase().split('?')[0]
  const isHls = raw.hls === 1 || lowerUrl.includes('.m3u8')
  if (!isHls && UNPLAYABLE_EXTENSIONS.some((ext) => lowerUrl.endsWith(ext))) {
    return null
  }

  const codec = (raw.codec || '').trim().toUpperCase()
  if (codec && !isHls && !PLAYABLE_CODECS.has(codec)) {
    return null
  }
  // Skip lossless/uncompressed >512kbps FLAC streams that frequently stall browser audio buffers
  if (
    (typeof raw.bitrate === 'number' && raw.bitrate > 512) ||
    lowerUrl.includes('.flac') ||
    lowerUrl.includes('/flac')
  ) {
    return null
  }

  const isHttps = streamUrl.startsWith('https://')
  const latitude = parseCoordinate(raw.geo_lat, -85, 85)
  const longitude = parseCoordinate(raw.geo_long, -180, 180)

  const tags = (raw.tags || '')
    .split(',')
    .map((t) => sanitizeText(t, 26).toLowerCase())
    .filter((t) => t.length > 1 && t.length < 28)
    .slice(0, 6)

  const state = sanitizeText(raw.state || '', 64) || undefined
  const country = sanitizeText(raw.country || '', 64) || 'International'
  const countryCode = sanitizeText(raw.countrycode || '', 4).toUpperCase()

  const homepageCheck = raw.homepage
    ? validateExternalUrl(raw.homepage, { allowHttp: false })
    : { valid: false, sanitizedUrl: null }
  const homepage = homepageCheck.valid ? homepageCheck.sanitizedUrl ?? undefined : undefined

  const faviconCheck = raw.favicon
    ? validateExternalUrl(raw.favicon, { allowHttp: false })
    : { valid: false, sanitizedUrl: null }
  const favicon = faviconCheck.valid ? faviconCheck.sanitizedUrl ?? undefined : undefined

  return sanitizeRadioStation({
    id: raw.stationuuid || `rb-${name}-${streamUrl}`,
    name,
    country,
    countryCode,
    state,
    city: state,
    latitude,
    longitude,
    tags,
    homepage,
    favicon,
    streamUrl,
    codec: codec || (isHls ? 'AAC' : undefined),
    bitrate:
      typeof raw.bitrate === 'number' && raw.bitrate > 0
        ? raw.bitrate
        : undefined,
    votes: typeof raw.votes === 'number' ? raw.votes : 0,
    isHttps,
    isHls,
    isCurated: false,
  })
}

export class RadioService {
  private activeMirror: string = RADIO_BROWSER_MIRRORS[0]
  private cachedGlobal: { timestamp: number; stations: RadioStation[] } | null =
    null
  private preferHttpsOnly: boolean

  constructor(options?: { preferHttpsOnly?: boolean }) {
    // Always default to HTTPS-only streams: vastly higher browser compatibility & reliability
    this.preferHttpsOnly = options?.preferHttpsOnly ?? true
  }

  private async fetchFromMirrors<T>(
    path: string,
    timeoutMs = 7000,
  ): Promise<{ data: T; host: string }> {
    const orderedMirrors = [
      this.activeMirror,
      ...RADIO_BROWSER_MIRRORS.filter((m) => m !== this.activeMirror),
    ]

    let lastError: unknown = null

    for (const host of orderedMirrors) {
      const controller = new AbortController()
      const timer = setTimeout(() => controller.abort(), timeoutMs)
      try {
        const response = await fetch(`${host}${path}`, {
          signal: controller.signal,
          headers: {
            Accept: 'application/json',
          },
        })
        clearTimeout(timer)
        if (!response.ok) {
          lastError = new Error(`HTTP ${response.status} from ${host}`)
          continue
        }
        const data = (await response.json()) as T
        this.activeMirror = host
        return { data, host }
      } catch (err) {
        clearTimeout(timer)
        lastError = err
      }
    }

    throw lastError ?? new Error('All Radio Browser mirrors unreachable')
  }

  /**
   * Loads geo-located, recently verified HTTPS stations for the globe.
   * Merges live Radio Browser stations with curated high-uptime global stations.
   */
  async loadGlobalStations(limit = 1500): Promise<RadioDiscoveryResult> {
    if (
      this.cachedGlobal &&
      Date.now() - this.cachedGlobal.timestamp < CACHE_TTL_MS
    ) {
      return {
        stations: this.cachedGlobal.stations,
        source: 'cache',
        providerHost: this.activeMirror,
      }
    }

    const curatedTagged = CURATED_FALLBACK_STATIONS.map((s) => ({
      ...s,
      isCurated: true,
    }))

    try {
      const params = new URLSearchParams({
        has_geo_info: 'true',
        hidebroken: 'true',
        lastcheckok: '1',
        order: 'clickcount',
        reverse: 'true',
        limit: String(limit),
      })
      if (this.preferHttpsOnly) {
        params.set('is_https', 'true')
      }

      const { data, host } = await this.fetchFromMirrors<
        RawRadioBrowserStation[]
      >(`/json/stations/search?${params.toString()}`, 8500)

      const merged = this.mergeAndDeduplicate(data, curatedTagged)
      this.cachedGlobal = {
        timestamp: Date.now(),
        stations: merged,
      }

      return {
        stations: merged,
        source: 'live-api',
        providerHost: host,
      }
    } catch {
      return {
        stations: curatedTagged,
        source: 'fallback',
      }
    }
  }

  /**
   * Searches Radio Browser live directory across station name, country, city/state, or tag.
   */
  async searchRemote(options: StationSearchOptions): Promise<RadioStation[]> {
    const query = (options.query || '').trim()
    const limit = options.limit ?? 50

    if (!query && !options.country && !options.tag) {
      return []
    }

    const baseParams = {
      hidebroken: 'true',
      lastcheckok: '1',
      order: 'clickcount',
      reverse: 'true',
      ...(this.preferHttpsOnly ? { is_https: 'true' } : {}),
    }

    const params = new URLSearchParams({
      ...baseParams,
      limit: String(limit),
    })

    if (options.country) {
      params.set('country', options.country)
    } else if (options.tag) {
      params.set('tag', options.tag)
    } else if (query) {
      params.set('name', query)
    }

    try {
      const requests: Array<
        Promise<{ data: RawRadioBrowserStation[]; host: string }>
      > = [
        this.fetchFromMirrors<RawRadioBrowserStation[]>(
          `/json/stations/search?${params.toString()}`,
          5500,
        ),
      ]

      if (query && !options.country && !options.tag) {
        const countryParams = new URLSearchParams({
          ...baseParams,
          country: query,
          limit: '25',
        })
        const stateParams = new URLSearchParams({
          ...baseParams,
          state: query,
          limit: '25',
        })
        requests.push(
          this.fetchFromMirrors<RawRadioBrowserStation[]>(
            `/json/stations/search?${countryParams.toString()}`,
            5000,
          ),
          this.fetchFromMirrors<RawRadioBrowserStation[]>(
            `/json/stations/search?${stateParams.toString()}`,
            5000,
          ),
        )
      }

      const settled = await Promise.allSettled(requests)
      const rawCombined: RawRadioBrowserStation[] = []
      for (const result of settled) {
        if (result.status === 'fulfilled' && Array.isArray(result.value.data)) {
          rawCombined.push(...result.value.data)
        }
      }

      return this.mergeAndDeduplicate(rawCombined, [])
    } catch {
      return []
    }
  }

  /**
   * Instant client-side search across loaded stations (matches name, city, state, country, tags).
   */
  searchLocal(
    stations: RadioStation[],
    query: string,
    limit = 60,
    health?: StationReliabilityProvider,
  ): RadioStation[] {
    const q = query.trim().toLowerCase()
    if (!q) return stations.slice(0, limit)

    const terms = q.split(/\s+/).filter(Boolean)
    const scored: Array<{ station: RadioStation; score: number }> = []

    for (const station of stations) {
      const name = station.name.toLowerCase()
      const city = (station.city || '').toLowerCase()
      const state = (station.state || '').toLowerCase()
      const country = station.country.toLowerCase()
      const tags = station.tags.join(' ')
      const haystack = `${name} ${city} ${state} ${country} ${tags}`

      if (!terms.every((t) => haystack.includes(t))) continue

      let score = 0
      if (name === q) score += 100
      else if (name.startsWith(q)) score += 65
      else if (name.includes(q)) score += 35
      if (city.startsWith(q) || country.startsWith(q)) score += 45
      else if (city.includes(q) || country.includes(q)) score += 25
      if (tags.includes(q)) score += 18
      score += Math.min(20, Math.log10((station.votes ?? 0) + 10) * 4)
      if (health) {
        score += health.getReliabilityRank(station) * 0.45
      }

      scored.push({ station, score })
    }

    scored.sort((a, b) => b.score - a.score)
    return scored.slice(0, limit).map((s) => s.station)
  }

  getFeaturedStations(
    stations: RadioStation[],
    health?: StationReliabilityProvider,
  ): RadioStation[] {
    const curatedIds = new Set(CURATED_FALLBACK_STATIONS.map((s) => s.id))
    const curated = stations.filter((s) => curatedIds.has(s.id))
    const list = curated.length >= 12 ? curated : stations.slice(0, 24)
    return health ? health.sortStations(list).slice(0, 24) : list.slice(0, 24)
  }

  /**
   * Computes intelligent recovery suggestions when a station fails or stalls:
   * - Same-city alternatives from the same cluster/city
   * - Nearby geographic stations sorted by distance
   * - Guaranteed curated fallback if no geographic neighbours exist
   */
  getRecoverySuggestions(
    failedStation: RadioStation,
    allStations: RadioStation[],
    clusters: StationCluster[],
    health?: StationReliabilityProvider,
  ): RecoverySuggestions {
    const isEligible = (s: RadioStation) =>
      s.id !== failedStation.id && !(health?.isDeprioritized(s.id) ?? false)

    // 1. Same cluster or same city/country alternatives
    const matchingCluster = clusters.find((c) =>
      c.stations.some((s) => s.id === failedStation.id),
    )

    const sameCityCandidates: RadioStation[] = []
    if (matchingCluster) {
      for (const s of matchingCluster.stations) {
        if (isEligible(s)) sameCityCandidates.push(s)
      }
    }
    if (sameCityCandidates.length < 3 && failedStation.city) {
      const targetCity = failedStation.city.toLowerCase()
      for (const s of allStations) {
        if (
          isEligible(s) &&
          (s.city || '').toLowerCase() === targetCity &&
          !sameCityCandidates.some((x) => x.id === s.id)
        ) {
          sameCityCandidates.push(s)
        }
      }
    }

    const sameCity = (
      health ? health.sortStations(sameCityCandidates) : sameCityCandidates
    ).slice(0, 3)
    const sameCityIds = new Set([failedStation.id, ...sameCity.map((s) => s.id)])

    // 2. Nearby geographic stations
    const nearby: Array<{ station: RadioStation; distanceKm: number }> = []
    if (
      typeof failedStation.latitude === 'number' &&
      typeof failedStation.longitude === 'number'
    ) {
      const lat = failedStation.latitude
      const lon = failedStation.longitude
      for (const cluster of clusters) {
        const best = cluster.stations.find(
          (s) => !sameCityIds.has(s.id) && isEligible(s),
        )
        if (!best) continue
        const distanceKm = Math.round(
          haversineDistanceKm(lat, lon, cluster.latitude, cluster.longitude),
        )
        nearby.push({ station: best, distanceKm })
      }
      nearby.sort((a, b) => a.distanceKm - b.distanceKm)
    }

    // 3. Guaranteed curated fallback
    const curatedPool = allStations.filter(
      (s) => s.isCurated && !sameCityIds.has(s.id) && isEligible(s),
    )
    const fallback = curatedPool[0] ?? null

    return {
      sameCity,
      nearby: nearby.slice(0, 3),
      fallback,
    }
  }

  private mergeAndDeduplicate(
    rawApiStations: RawRadioBrowserStation[],
    curated: RadioStation[],
  ): RadioStation[] {
    const seenUrls = new Set<string>()
    const seenIds = new Set<string>()
    const result: RadioStation[] = []

    for (const station of curated) {
      const urlKey = station.streamUrl.toLowerCase()
      if (seenUrls.has(urlKey) || seenIds.has(station.id)) continue
      seenUrls.add(urlKey)
      seenIds.add(station.id)
      result.push(station)
    }

    for (const raw of rawApiStations) {
      if (raw.lastcheckok === 0) continue
      const normalized = normalizeStation(raw)
      if (!normalized) continue
      if (this.preferHttpsOnly && !normalized.isHttps) continue
      const urlKey = normalized.streamUrl.toLowerCase()
      if (seenUrls.has(urlKey) || seenIds.has(normalized.id)) continue
      seenUrls.add(urlKey)
      seenIds.add(normalized.id)
      result.push(normalized)
    }

    return result
  }
}
