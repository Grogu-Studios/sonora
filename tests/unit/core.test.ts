import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { computeSolarSystemSnapshot } from '../../src/core/astronomy/ephemeris'
import { AVATAR_CATALOG, AVATAR_CATEGORIES } from '../../src/core/avatars/catalog'
import { ListeningIntelligenceEngine } from '../../src/core/explorer/listeningIntelligence'
import {
  sanitizeRadioStation,
  sanitizeReportNotes,
  sanitizeText,
  validateExplorerName,
  validateExternalUrl,
} from '../../src/core/guardian/security'
import { ExplorerStorage } from '../../src/core/guardian/storage'
import type { AudioRuntimeSnapshot, PlaybackState, RadioStation } from '../../src/core/types'

function makeStation(overrides: Partial<RadioStation>): RadioStation {
  return {
    id: 'st-1',
    name: 'FIP Paris',
    country: 'France',
    countryCode: 'FR',
    city: 'Paris',
    latitude: 48.8566,
    longitude: 2.3522,
    tags: ['jazz', 'eclectic'],
    streamUrl: 'https://icecast.radiofrance.fr/fip-midfi.mp3',
    codec: 'MP3',
    bitrate: 128,
    votes: 1000,
    isHttps: true,
    isHls: false,
    isCurated: true,
    ...overrides,
  }
}

function makePlayback(
  station: RadioStation | null,
  status: PlaybackState['status'],
  confirmed: boolean,
): PlaybackState {
  return {
    station,
    status,
    stage:
      status === 'playing'
        ? 'playing'
        : status === 'error'
          ? 'unavailable'
          : 'initiating',
    volume: 0.8,
    muted: false,
    errorMessage: null,
    errorKind: null,
    attemptCount: 1,
    startedAt: status === 'playing' ? Date.now() : null,
    playbackConfirmed: confirmed,
  }
}

function makeAudio(currentTime: number, paused = false): AudioRuntimeSnapshot {
  return {
    currentTime,
    paused,
    readyState: 4,
    networkState: 2,
    bufferedRanges: 1,
    audioGeneration: 1,
    activeUrl: 'https://example.com/stream',
    isOnline: true,
  }
}

async function runCoreSuite() {
  // 1. Guardian Security: XSS, BiDi spoofing, URL scheme & SSRF blocking
  assert.equal(sanitizeText('<img src=x onerror=alert(1)>Jazz FM'), 'Jazz FM')
  assert.equal(sanitizeText('Radio Nova\u202E'), 'Radio Nova')
  assert.equal(validateExplorerName('A').valid, false)
  assert.equal(validateExplorerName('<b>Orion</b>').sanitized, 'Orion')
  assert.equal(sanitizeReportNotes('<script>x</script>Audio cuts out'), 'xAudio cuts out')

  const blockedUrls = [
    'javascript:alert(1)',
    'data:text/html,<script>alert(1)</script>',
    'vbscript:msgbox(1)',
    'file:///etc/passwd',
    'https://localhost:8080/stream',
    'https://127.0.0.1/stream',
    'https://10.0.0.5/stream',
    'https://192.168.1.42/stream',
    'https://172.20.0.10/stream',
    'https://169.254.169.254/latest/meta-data/',
    'https://[::1]/stream',
    'https://user:pass@radio.example.com/live',
  ]
  for (const bad of blockedUrls) {
    assert.equal(
      validateExternalUrl(bad, { allowHttp: true }).valid,
      false,
      `Expected blocked URL: ${bad}`,
    )
  }

  assert.equal(
    validateExternalUrl('https://icecast.radiofrance.fr/fip-midfi.mp3').valid,
    true,
  )
  assert.equal(
    sanitizeRadioStation(makeStation({ streamUrl: 'javascript:alert(1)' })),
    null,
  )
  const cleanStation = sanitizeRadioStation(
    makeStation({
      name: '<svg onload=alert(1)>Radio Tokyo',
      homepage: 'javascript:alert(1)',
      favicon: 'http://insecure.example.com/icon.png',
    }),
  )
  assert.ok(cleanStation)
  assert.equal(cleanStation.name, 'Radio Tokyo')
  assert.equal(cleanStation.homepage, undefined)
  assert.equal(cleanStation.favicon, undefined)

  // 2. IndexedDB graceful fallback + Guardian opt-in analytics controls
  const storage = new ExplorerStorage()
  assert.equal(await storage.init(), 'memory-fallback')
  const consent = await storage.getConsent()
  assert.equal(consent.analyticsConsent, false)
  assert.equal(consent.cloudSyncEnabled, false)
  assert.equal(consent.cloudSyncStatus, 'not_implemented')
  await storage.incrementAnonymousMetric('sessionCount')
  assert.equal(await storage.getAnonymousAnalytics(), null)
  await storage.saveConsent({ ...consent, analyticsConsent: true })
  await storage.incrementAnonymousMetric('sessionCount')
  assert.equal((await storage.getAnonymousAnalytics())?.sessionCount, 1)
  await storage.saveConsent({ ...consent, analyticsConsent: false })
  assert.equal(await storage.getAnonymousAnalytics(), null)

  // 3. Avatar Universe (100 distinct local SVG assets across 8 categories)
  assert.equal(AVATAR_CATALOG.length, 100)
  assert.equal(AVATAR_CATEGORIES[0].count, 100)
  const publicDir = path.resolve(process.cwd(), 'public')
  for (const av of AVATAR_CATALOG) {
    const abs = path.join(publicDir, av.assetPath.replace(/^\//, ''))
    assert.equal(fs.existsSync(abs), true, `Missing local avatar asset: ${abs}`)
  }

  // 4. Listening Intelligence verified-only timing & achievements
  const unlocked: string[] = []
  const engine = new ListeningIntelligenceEngine({
    onAchievementUnlocked: (a) => unlocked.push(a.id),
  })
  const fr = makeStation({ id: 'fr-1', country: 'France', countryCode: 'FR', tags: ['jazz'] })
  const jp = makeStation({
    id: 'jp-1',
    name: 'Shibuya FM',
    country: 'Japan',
    countryCode: 'JP',
    latitude: 35.67,
    longitude: 139.65,
    tags: ['citypop', 'jazz'],
  })
  const dead = makeStation({ id: 'bad-1', country: 'Brazil', countryCode: 'BR' })

  let t = new Date('2026-12-07T23:30:00').getTime()
  engine.handlePlaybackState(makePlayback(dead, 'error', false), makeAudio(0, true), t)
  assert.equal(engine.getSummary().state.totalVerifiedSec, 0)

  // Frozen audio must not credit time
  t += 2000
  engine.handlePlaybackState(makePlayback(fr, 'playing', true), makeAudio(2, false), t)
  t += 1000
  assert.equal(engine.tickVerifiedListening(makePlayback(fr, 'playing', true), makeAudio(2, false), t), false)
  assert.equal(engine.getSummary().state.totalVerifiedSec, 0)

  // Advancing verified audio credits exact seconds
  let sec = 2
  for (let i = 0; i < 18; i++) {
    t += 1000
    sec += 1
    assert.equal(engine.tickVerifiedListening(makePlayback(fr, 'playing', true), makeAudio(sec, false), t), true)
  }
  assert.equal(engine.getSummary().state.totalVerifiedSec, 18)
  assert.ok(unlocked.includes('night_transmission'))

  t += 1000
  engine.handlePlaybackState(makePlayback(jp, 'playing', true), makeAudio(0, false), t)
  for (let i = 1; i <= 4; i++) {
    t += 1000
    engine.tickVerifiedListening(makePlayback(jp, 'playing', true), makeAudio(i, false), t)
  }
  assert.ok(unlocked.includes('first_contact'))

  // 5. Astronomy ephemeris sanity check (June Solstice subsolar latitude ~ +23.44 deg)
  const solstice = computeSolarSystemSnapshot(Date.UTC(2025, 5, 21, 2, 42))
  assert.ok(
    solstice.subsolarLatDeg > 23.0 && solstice.subsolarLatDeg < 23.6,
    `Unexpected June solstice subsolar lat: ${solstice.subsolarLatDeg}`,
  )

  console.log('SONORA Core Unit & Security Suite: ALL PASSED')
}

runCoreSuite().catch((err) => {
  console.error(err)
  process.exit(1)
})
