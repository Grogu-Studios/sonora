# SONORA v1.0 Release Notes

**The world is broadcasting. Are you listening?**

*Created by **GROGU STUDIOS** · In collaboration with **ChatGPT** & **Google Antigravity***

Welcome to **SONORA v1.0** — the first public release of SONORA, an open-source planetary radio exploration platform built for modern desktop and mobile browsers.

---

## Highlights

### 4K Verified Earth 2.0 & SONORA Cosmos
- **4K Verified Planetary Imagery**: Powered by official **NASA Earth Observatory** Blue Marble: Next Generation daytime imagery (`earth_day_4k.webp`), GEBCO_08 elevation micro-relief (`earth_elev_4k.webp`), NASA-derived ocean specular mask (`earth_water_4k.webp`), NASA Black Marble night city lights (`earth_night_4k.jpg`), and a Solar System Scope `CC BY 4.0` / Three.js `MIT` 4K cloud layer (`earth_clouds_4k.webp`) — optimised to **2.51 MB** for the 4K WebP set.
- **Custom GLSL Planetary Shaders**: Real-time astronomical day/night terminator, Rayleigh twilight scattering, dual-lobe ocean Fresnel reflections, cloud shadows synced to drifting cloud cover, and automatic 2D satellite map fallback when WebGL is unavailable.
- **Dynamic Solar System**: Zoom smoothly from low-Earth orbit out through the Moon, Inner Planets, 680-rock instanced Asteroid Belt, and Outer Solar System (Mercury through Neptune with Saturn's shadowed rings), driven by offline analytical JPL J2000 & Meeus ephemerides with real-time and accelerated time controls (`1×` to `30d/s`).

### SONORA-01 Orbital Observation Deck
- Click the orbiting **SONORA-01** satellite to board a multi-layered spacecraft observation deck overlooking live Earth with uninterrupted live radio playback.
- Includes a dismissible arrival greeting, **Founding Crew** manifest, **Mission Archives**, and an 8-chapter **SONORA Operations Manual**.

### Global Live Radio & Radio Intelligence Engine
- Discover thousands of live global radio stations via multi-mirror HTTPS Radio Browser APIs plus 30 curated HTTPS fallback stations across all inhabited continents.
- Autonomous **Radio Intelligence Engine** monitors playback health across native HTML5 Audio and lazy-loaded `hls.js`, automatically diagnoses stalls and failures, recovers cleanly, integrates with OS/Bluetooth Media Session controls, and exposes a live Diagnostic Console (`Shift+I`).

### Explorer Universe & Guardian Protocol
- **Local-First Explorer Profiles**: Choose a pseudonym and pick from **100 original static local SVG space avatars** across 8 categories inside the searchable Avatar Chamber — no accounts or sign-ups required.
- **Listening Intelligence Engine & Achievements**: Tracks only verified active playback time, computes observable listening personalities and explainable local recommendations, and unlocks 6 Explorer Achievements.
- **SONORA Guardian Centre**: Local-by-default `IndexedDB` storage with graceful memory fallback, analytics disabled by default, JSON personal data export, history/profile deletion, strict URL/XSS/SSRF sanitisation, self-hosted SIL OFL-1.1 fonts (zero third-party font requests), and hardened HTTP security headers (`public/_headers`) for Cloudflare Pages.

---

## Browser Compatibility

Targets current stable and previous two major releases of **Chrome**, **Edge**, **Firefox**, and **Safari** on Windows, macOS, Android, and iOS/iPadOS. See [docs/BROWSER_SUPPORT.md](BROWSER_SUPPORT.md) for details.

---

## Known Limitations

- **Physical Mobile & Safari Hardware Testing**: Automated tests cover Chromium, Firefox, WebKit, and mobile device emulations (`320×568` to `3840×2160`); physical iPhone, iPad, macOS Safari, and Android hardware validation is tracked in [docs/PHYSICAL_DEVICE_TESTING.md](PHYSICAL_DEVICE_TESTING.md) for the Cloudflare Pages preview stage.
- **Unencrypted Browser Storage**: Local `IndexedDB` and `localStorage` are not encrypted at rest; use pseudonyms rather than personal data.
- **Cloud Sync**: Intentionally not implemented in v1.0 (local-first architecture; future optional sync will require dedicated audited infrastructure).
- **Third-Party Broadcasts**: Live audio streams come directly from external public broadcasters; uptime, geo-restrictions, and HTTPS support depend on each broadcaster.

---

## Licensing & Attribution

**SONORA is dual-licensed under `MIT OR Apache-2.0`, at your option** ([LICENSE-MIT](../LICENSE-MIT), [LICENSE-APACHE](../LICENSE-APACHE)).

Third-party assets remain subject to their respective upstream terms and attribution notices (NASA Earth Observatory Public Domain, Solar System Scope `CC BY 4.0`, Three.js / three-globe `MIT`, and SIL OFL-1.1 self-hosted fonts). See [LICENSING.md](../LICENSING.md) and [ASSET_PROVENANCE.md](../ASSET_PROVENANCE.md).
