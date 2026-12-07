# SONORA

**The world is broadcasting. Are you listening?**

*Created by **GROGU STUDIOS** · Collaborating with **ChatGPT** & **Google Antigravity***

SONORA is an interactive planetary radio exploration system built for the modern web. Spin a 4K NASA satellite Earth, zoom out into a real-time analytical Solar System, board the orbiting **SONORA-01** Observation Deck, discover thousands of live global radio broadcasts, and build a local-first Explorer identity protected by the **SONORA Guardian Protocol**.

---

## Vision

Radio has always connected humanity across continents, languages, cultures, and generations. Instead of scrolling through flat station directories, SONORA turns live radio into a spatial journey across a living planet—without mandatory accounts, paywalls, or hidden tracking.

---

## Screenshots

| 4K Earth 2.0 & Global Signals | SONORA Cosmos — Dynamic Solar System |
|---|---|
| ![SONORA 4K Earth](docs/screenshots/earth-closeup.png) | ![SONORA Solar System](docs/screenshots/solar-system.png) |

| SONORA-01 Physical Observation Deck | Founding Crew Terminal |
|---|---|
| ![SONORA-01 Observation Deck](docs/screenshots/observation-deck.png) | ![SONORA Founding Crew](docs/screenshots/founding-crew.png) |

| Explorer Profile Terminal | SONORA Guardian Centre |
|---|---|
| ![Explorer Profile Terminal](docs/screenshots/explorer-profile.png) | ![SONORA Guardian Centre](docs/screenshots/guardian-centre.png) |

---

## Main Features

### Planetary & Cosmic Exploration
- **4K NASA Earth 2.0 (Three.js)**: Custom GLSL planetary shaders with Blue Marble daylight imagery, Black Marble city lights, calibrated topographic micro-relief, cloud shadows synced to drifting clouds, Rayleigh twilight scattering, dual-lobe ocean Fresnel speculars, and ephemeris-driven day/night terminator.
- **SONORA Cosmos**: Zoom seamlessly from close-up Earth (`1.22` Earth radii) out to Moon, Inner Planets, 680-rock instanced Asteroid Belt, and Outer Solar System (Mercury through Neptune with Saturn's shadowed Cassini rings). Driven by offline analytical JPL J2000 & Meeus ephemerides with real-time and accelerated time controls (`1×` to `30d/s`).
- **SONORA-01 Orbital Observation Deck**: Click the orbiting satellite to board a multi-layered titanium viewport overlooking live Earth with a dismissible arrival projection, **Founding Crew** manifest, **Mission Archives**, and an 8-chapter **SONORA Operations Manual**—with 100% uninterrupted radio playback.

### Global Live Radio & Autonomous Reliability
- **Global Discovery**: Multi-mirror HTTPS Radio Browser API discovery + 30 curated high-uptime fallback stations across all inhabited continents, geographic hub clustering (`InstancedMesh`), instant local + remote search, genre/country explorer, Favourites, and Recently Played history.
- **Radio Intelligence Engine**: Autonomous playback diagnostics and recovery across HTML5 `<audio>` and on-demand `hls.js`, StrictMode-safe audio pipeline lifecycle, Media Session API support for OS/Bluetooth controls, and live Diagnostic Console (`Shift+I`).

### Explorer Universe & Guardian Protocol
- **Explorer Identity & 100 Original Space Avatars**: Persistent device-local Explorer profile (pseudonym only, no account required), first-time arrival sequence, returning visitor recognition, and **100 original static local SVG space avatars** across 8 categories inside the searchable **Avatar Chamber**.
- **Listening Intelligence Engine & Achievements**: Strictly verified playback metering (failed, connecting, paused, and frozen streams never count), observable listening personalities, offline explainable station recommendations, and 6 Explorer Achievements (`FIRST CONTACT`, `ORBITAL EXPLORER`, `NIGHT TRANSMISSION`, `FREQUENCY HUNTER`, `WORLD CITIZEN`, `DEEP SPACE LISTENER`).
- **Guardian Centre**: Hybrid local-by-default privacy architecture (`IndexedDB` + graceful memory fallback), opt-in-only analytics (disabled by default), JSON personal data export, listening history deletion, local station reporting, XSS/BiDi metadata sanitisation, strict stream URL/SSRF blocking, and tightened production Content Security Policy.

---

## Technology Stack

- **Frontend**: React 19, TypeScript 5.8, Vite 6
- **3D & Shaders**: Three.js (`WebGLRenderer`, custom GLSL shaders, `InstancedMesh`, `OrbitControls`)
- **Audio & Streaming**: Native HTML5 Audio, `hls.js` (lazy-loaded on demand), Web Audio API (procedural cabin audio), Media Session API
- **Storage**: Browser `IndexedDB` (`sonora_explorer_db_v1`) with `memory-fallback` + `localStorage`
- **Icons**: `lucide-react`
- **Testing**: Node/esbuild core unit & security suite + Playwright multi-engine E2E (`Chromium`, `Firefox`, `WebKit`, mobile emulations)

---

## Architecture Overview

```text
sonora/
├── public/
│   ├── _headers            # Cloudflare Pages HTTP security & edge-caching headers
│   ├── avatars/            # 100 static original SVG space avatars (8 categories)
│   ├── fonts/              # Self-hosted SIL OFL-1.1 Manrope & DM Mono woff2 fonts
│   └── textures/           # 9 verified Earth day, night, clouds, water & elevation textures
├── src/
│   ├── core/               # Framework-independent core (zero React / Three.js / DOM)
│   │   ├── astronomy/      # Analytical JPL J2000 & Meeus solar system ephemeris engine
│   │   ├── avatars/        # Typed catalog of 100 original space avatars
│   │   ├── explorer/       # Listening Intelligence Engine, continents & 6 achievements
│   │   ├── guardian/       # URL/XSS security sanitizers & IndexedDB privacy storage
│   │   ├── intelligence/   # Autonomous Radio Intelligence Engine & station reliability DB
│   │   ├── playbackController.ts
│   │   ├── radioService.ts
│   │   └── libraryStore.ts
│   ├── adapters/           # Browser HTML5/HLS audio & localStorage adapters
│   ├── components/         # Globe3D, 2D Fallback Map, PlayerBar, Search, Drawers, HUDs
│   ├── cosmos/             # Solar System 3D renderer, procedural textures & Cosmos HUD
│   ├── explorer/           # Onboarding, Avatar Chamber, Profile Terminal, Toasts
│   ├── guardian/           # SONORA Guardian Centre privacy & safety terminal
│   ├── satellite/          # SONORA-01 3D model, Observation Deck & 3 holographic terminals
│   └── utils/              # WebGL capability & reduced-motion detection
├── scripts/                # Portable avatar generator & unit test runner
├── tests/                  # Unit/security tests + Playwright E2E & responsive matrix
└── docs/                   # Browser support policy, roadmap & screenshots
```

---

## Installation

Requires **Node.js 20+** and **npm 10+**. No API keys or environment secrets are required.

```bash
git clone <repository-url>
cd sonora
npm install
```

---

## Development

```bash
npm run dev
```

Open `http://localhost:5173` in your browser.

---

## Build & Testing

```bash
npm run typecheck      # Strict TypeScript check
npm run test:unit      # Core Guardian security, Listening Intelligence, Avatars & Ephemeris tests
npm run build          # Production build (dist/) with strict production CSP
npm run preview        # Preview production build locally
```

To run the full cross-engine Playwright E2E and 10-viewport responsive suite:

```bash
npx playwright install chromium firefox webkit
npm run test:e2e
```

---

## Deployment (Cloudflare Pages Free)

SONORA builds into a static client-side bundle (`dist/`) requiring no backend server, no paid services, and no environment secrets:

- **Framework preset**: `Vite`
- **Build command**: `npm run build`
- **Build output directory**: `dist`
- **Production branch**: `main`
- **Node.js version**: Pinned to `22` via [`.node-version`](.node-version)
- **HTTP security & caching headers**: Configured automatically via [`public/_headers`](public/_headers)
- **SPA fallback**: Handled natively by Cloudflare Pages SPA mode (no `404.html` present)

---

## Browser Support

SONORA targets current stable releases and the previous two major versions of **Google Chrome**, **Microsoft Edge**, **Mozilla Firefox**, and **Apple Safari** across Windows, macOS, Android, and iOS/iPadOS, with automatic 2D satellite map fallback if WebGL is unavailable or context is lost.

See [docs/BROWSER_SUPPORT.md](docs/BROWSER_SUPPORT.md) for the complete compatibility policy, emulated vs. physical-device testing distinctions, and mobile platform constraints.

---

## Performance Information

Measured on a development desktop (**Windows 11 · NVIDIA GeForce RTX 5060 · Google Chrome · 1920×1080**):

- **Close-Up 4K Earth 2.0 (`ULTRA`, `589` hubs / `1,506` signals)**: **200 AVG FPS** (`5.0 ms` avg frame time, `5.1 ms` worst)
- **Solar System & Saturn Ring Shadow (`ULTRA`)**: **200 AVG FPS** (`5.0 ms`)
- **SONORA-01 Observation Deck (`ULTRA`)**: **196 AVG FPS** (`5.1 ms`)
- **`BALANCED` & `PERFORMANCE` profiles**: **200 AVG FPS** (`5.0 ms`) with reduced texture memory & geometry for mid-range and mobile GPUs
- **Adaptive Resolution**: Dynamically scales effective DPR (`0.75×`–`2.0×`) if frame times exceed `18.5 ms` without imposing an artificial 60 FPS cap.
- **Code Splitting**: Lazy-loaded `Globe3D` (`25.9 kB` gzip), `SpacecraftCabin` (`14.2 kB` gzip), `GuardianCentre` (`5.9 kB` gzip), `ExplorerProfileTerminal` (`4.7 kB` gzip), and on-demand `hls.js`.

---

## Security & Privacy

SONORA implements the **Guardian Protocol** (Hybrid Local-by-Default):

- Explorer profiles, listening history, intelligence signals, and achievements remain in your browser's local `IndexedDB` by default.
- Browser-local storage is **not encrypted at rest**; use pseudonyms rather than real names or sensitive personal information.
- Optional anonymous analytics are **disabled by default** and require explicit opt-in inside the Guardian Centre.
- All external radio metadata and stream URLs are treated as untrusted, sanitised against XSS/BiDi spoofing, and validated against dangerous URL schemes and private-network SSRF targets.

See [SECURITY.md](SECURITY.md) for full details and deployment header recommendations.

---

## Known Limitations

- **Physical Safari & Mobile Hardware Validation**: Automated testing uses Playwright WebKit and mobile device emulations; physical-device testing on iOS Safari, iPadOS, macOS Safari, and Android hardware is still required before declaring full Safari/mobile certification.
- **Unencrypted Browser Storage**: Local `IndexedDB` and `localStorage` are unencrypted at rest.
- **Cloud Sync & Remote Analytics**: Intentionally not implemented in this local-first release (requires future secure backend infrastructure).
- **Analytical Solar System Ephemeris**: Uses JPL Table 1 J2000 elements (~0.05°–0.6° planetary longitude accuracy) and visually compressed distances/radii (clearly disclosed in the Cosmos HUD).
- **Third-Party Radio Streams**: Availability, CORS/HTTPS compatibility, and geo-restrictions depend on individual external broadcasters.

---

## Roadmap & Release Documentation

- [Release Notes (SONORA v1.0)](docs/RELEASE_NOTES_v1.0.md)
- [Roadmap](docs/ROADMAP.md) — separates shipped SONORA v1.0 features from planned future milestones
- [Physical Device Testing Plan](docs/PHYSICAL_DEVICE_TESTING.md) — Android, iPhone, iPad, and Windows desktop verification checklist
- [Changelog](CHANGELOG.md)

---

## Contributing

Contributions are welcome! Please review [CONTRIBUTING.md](CONTRIBUTING.md) and our [Code of Conduct](CODE_OF_CONDUCT.md) before opening a pull request.

---

## License

**SONORA is dual-licensed under `MIT OR Apache-2.0`, at your option.**

- **SPDX License Expression:** `MIT OR Apache-2.0`
- [MIT License](LICENSE-MIT)
- [Apache License, Version 2.0](LICENSE-APACHE)

SONORA's software licences apply to SONORA's original source code and original generated assets. They do **not** automatically cover third-party dependencies, self-hosted open-source fonts (`SIL OFL-1.1`), third-party planetary textures with independent upstream terms (NASA Public Domain, Three.js MIT, Solar System Scope `CC BY 4.0`), external radio directory metadata, or third-party live radio broadcasts.

See [LICENSING.md](LICENSING.md) and [ASSET_PROVENANCE.md](ASSET_PROVENANCE.md) for complete third-party licence notices and asset provenance records.
