# Changelog

All notable changes to **SONORA** are documented in this file.

---

## [1.0.0] — SONORA v1.0 (Initial Public Release)

### Summary
First public release of **SONORA** by **GROGU STUDIOS** (in collaboration with **ChatGPT** and **Google Antigravity**), consolidating the planetary Earth 2.0 renderer, analytical Solar System, SONORA-01 Observation Deck, autonomous Radio Intelligence Engine, Explorer Universe, and Guardian Protocol into an audited, dual-licensed static web application.

### Highlights & Release Hardening
- **Founding Crew** (`TERMINAL 01` inside SONORA-01) crediting **GROGU STUDIOS** (human-led creative studio), **ChatGPT**, and **Google Antigravity** (AI collaborators).
- **Mission Archives** (`TERMINAL 02` inside SONORA-01) featuring *"WHY WE BUILT SONORA"* and five chronicle chapters.
- **Explorer Identity System** with first-time onboarding, pseudonym validation, returning visitor recognition (`WELCOME BACK, EXPLORER [NAME].`), callsign/avatar editing, and confirmed profile deletion.
- **The Avatar Universe**: 100 original static local SVG space avatars across 8 categories (Astronauts, Space Explorers, Alien Species, Androids & Robots, Galactic Pilots, Cosmic Beings, Space Commanders, Mysterious Entities) plus the searchable, lazy-loaded **Avatar Chamber**.
- **Explorer Profile Terminal**: Personal spacecraft identification terminal with verified listening stats, 7-continent coverage bar, 24-hour listening rhythm, favourite genres/stations, explainable local recommendations, and 6 Explorer Achievements (`FIRST CONTACT`, `ORBITAL EXPLORER`, `NIGHT TRANSMISSION`, `FREQUENCY HUNTER`, `WORLD CITIZEN`, `DEEP SPACE LISTENER`).
- **SONORA Listening Intelligence Engine**: Strictly verified playback metering (excluding failed, connecting, paused, and frozen streams), observable listening personalities, and offline-capable explainable station recommendations.
- **SONORA Guardian Protocol & Guardian Centre**: Local-by-default IndexedDB storage (`sonora_explorer_db_v1`) with graceful memory fallback, opt-in-only anonymous analytics buffer (disabled by default), honest unimplemented cloud-sync boundary, JSON data export, listening history deletion, local station reporting, XSS/BiDi metadata sanitisation, strict stream URL/SSRF validation, and production CSP tightening (`script-src 'self'`).
- **Verified 4K Earth Textures & Dual Licensing**: Adopted dual licensing under `MIT OR Apache-2.0` ([LICENSE-MIT](LICENSE-MIT), [LICENSE-APACHE](LICENSE-APACHE)); replaced all four previously unverified 4K textures with verified official NASA Earth Observatory BMNG (`earth_day_4k.webp`, `earth_elev_4k.webp`, `earth_water_4k.webp`) and Solar System Scope `CC BY 4.0` / Three.js `MIT` (`earth_clouds_4k.webp`) 4K WebP textures—reducing total 4K texture size by **67.3%** (`7.68 MB` → `2.51 MB`) and documenting full provenance in [ASSET_PROVENANCE.md](ASSET_PROVENANCE.md).
- **Self-Hosted Fonts & Cloudflare Pages Readiness**: Self-hosted SIL OFL-1.1 `Manrope` & `DM Mono` `.woff2` fonts (`public/fonts/`, 86.6 KB total) eliminating third-party Google Fonts requests (`font-src 'self'`); added Cloudflare Pages HTTP security & caching headers (`public/_headers`) including `frame-ancestors 'none'` and HSTS, pinned Node.js 22 (`.node-version`), and added v1.0 release notes and physical device test plan (`docs/RELEASE_NOTES_v1.0.md`, `docs/PHYSICAL_DEVICE_TESTING.md`).
- **Release Stability & Automated Verification**: WebGL context-loss recovery overlay, Media Session API lock-screen/Bluetooth audio controls, offline network recovery banner, `Escape`-key modal closing, keyboard skip link, safe-area-inset mobile support, core unit/security suite (`npm run test:unit`), Playwright 5-browser & 10-viewport responsive E2E suite (`npm run test:e2e`), and GitHub Actions CI (`.github/workflows/ci.yml`).

---

## Pre-Release Development Milestones

### [0.3.0-dev] — The Cosmic Experience (Internal Milestone 2.2)
- Upgraded **SONORA-01** into a 3-layer physical orbital Observation Deck with dismissible holographic arrival greeting.
- Upgraded **Earth Visual Fidelity 2.0** with 4K NASA imagery, calibrated topographic micro-relief, synced cloud shadows, natural Rayleigh scattering, and dual-lobe ocean Fresnel reflections.
- Introduced **SONORA Cosmos**: real-time analytical JPL J2000 + Meeus solar system progressively revealed as users zoom out from Earth, with interactive celestial telemetry, Saturn shadowed rings, instanced Asteroid Belt, and astronomical time controls.

### [0.2.0-dev] — The Orbital Experience (Internal Milestone 2.0)
- Evolved SONORA into a spatial translucent glass interface inspired by aerospace instrumentation.
- Introduced the orbiting **SONORA-01** interactive satellite easter egg, cabin ambient audio synthesizer, and 8-chapter **SONORA Operations Manual**.

### [0.1.1-dev] — Visual Fidelity & Radio Intelligence Engine (Internal Milestone 1.1)
- Resolved 5-second playback interruptions (React StrictMode callback teardown + Icecast teardown hygiene).
- Built the autonomous **Radio Intelligence Engine**, multi-monitor diagnostic console, station reliability database, and `ULTRA` / `BALANCED` / `PERFORMANCE` graphics profiles.

### [0.1.0-dev] — Initial Global Radio Prototype
- Interactive 3D NASA Earth, live Radio Browser directory with 30 curated fallback stations, HTML5/HLS streaming, search, favourites, recent history, and 2D fallback map.
