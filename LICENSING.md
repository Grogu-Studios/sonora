# SONORA Licensing & Third-Party Notices

## 1. Dual Software Licence (`MIT OR Apache-2.0`)

**SONORA is dual-licensed under `MIT OR Apache-2.0`, at your option.**

- **SPDX License Expression:** `MIT OR Apache-2.0`
- **Copyright:** Copyright (c) 2026 GROGU STUDIOS
- **Full Licence Texts:**
  - [LICENSE-MIT](LICENSE-MIT) — MIT License
  - [LICENSE-APACHE](LICENSE-APACHE) — Apache License, Version 2.0

### Scope Boundary

SONORA's dual software licences (`MIT OR Apache-2.0`) apply to SONORA's original source code, documentation, and original generated assets (including the 100 original SVG space avatars in `public/avatars/`, procedural solar-system textures, and procedural cabin audio synthesis).

SONORA's software licences **do not** supersede or automatically cover:
- Third-party open-source dependencies (Section 2 below),
- Self-hosted open-source fonts (Section 3 below),
- Third-party planetary textures with independent upstream terms or attribution notices (Section 4 below & [ASSET_PROVENANCE.md](ASSET_PROVENANCE.md)),
- External Radio Browser directory metadata, or
- Third-party live radio broadcasts streamed directly from external broadcasters.

---

## 2. Verified NPM Dependencies (`node_modules` Audit)

| Package | Installed Version | Scope | Verified Licence | Bundled Notice File |
|---|---|---|---|---|
| `react` | `19.3.1` | Runtime | **MIT** | `LICENSE` |
| `react-dom` | `19.3.1` | Runtime | **MIT** | `LICENSE` |
| `three` | `0.176.0` | Runtime | **MIT** | `LICENSE` |
| `hls.js` | `1.7.4` | Runtime | **Apache-2.0** | `LICENSE` |
| `lucide-react` | `0.511.0` | Runtime | **ISC** | `LICENSE` |
| `@playwright/test` | `1.65.2` | Dev / Test | **Apache-2.0** | `LICENSE` |
| `@types/react` | `19.3.3` | Dev / Types | **MIT** | `LICENSE` |
| `@types/react-dom` | `19.3.0` | Dev / Types | **MIT** | `LICENSE` |
| `@types/three` | `0.176.0` | Dev / Types | **MIT** | `LICENSE` |
| `@vitejs/plugin-react` | `4.7.0` | Dev / Build | **MIT** | `LICENSE` |
| `typescript` | `5.9.3` | Dev / Build | **Apache-2.0** | `LICENSE.txt` |
| `vite` | `6.4.6` | Dev / Build | **MIT** | `LICENSE.md` |

---

## 3. Self-Hosted Fonts (`public/fonts/`)

| Font Family | Files (`86.6 KB` total) | Licence |
|---|---|---|
| **Manrope** (`400–800` variable) | `manrope-var-latin.woff2`, `manrope-var-latin-ext.woff2` | **SIL Open Font License 1.1 (OFL-1.1)** |
| **DM Mono** (`400`, `500`) | `dm-mono-400-latin.woff2`, `dm-mono-400-latin-ext.woff2`, `dm-mono-500-latin.woff2`, `dm-mono-500-latin-ext.woff2` | **SIL Open Font License 1.1 (OFL-1.1)** |

---

## 4. Planetary Earth Textures (`public/textures/`) — All Cleared

**Zero unverified textures remain in the distributable repository.** All four previously unverified `turban/webgl-earth` textures and unused `earth_normal.jpg` have been removed. See [ASSET_PROVENANCE.md](ASSET_PROVENANCE.md) for exact upstream URLs, processing steps, and SHA-256 checksums.

| Local Asset | Dimensions & Size | Verified Source & Notice | Status |
|---|---|---|---|
| `earth_day_4k.webp` | `4096×2048` · `966.0 KB` | NASA Earth Observatory — Blue Marble: Next Generation (July 2004 Topography & Bathymetry) · **NASA Public Domain** | **CLEARED** |
| `earth_elev_4k.webp` | `4096×2048` · `173.9 KB` | NASA Earth Observatory — BMNG GEBCO_08 Topography · **NASA Public Domain** | **CLEARED** |
| `earth_water_4k.webp` | `4096×2048` · `217.7 KB` | Derived from official NASA Earth Observatory BMNG Base Map & GEBCO_08 Bathymetry · **NASA Public Domain** | **CLEARED** |
| `earth_clouds_4k.webp` | `4096×2048` · `1,210.8 KB` | Solar System Scope (via Three.js `examples/textures/planets/earth_bump_roughness_clouds_4096.jpg`, NASA MODIS-derived) · **CC BY 4.0** (attribution required) / **MIT** (Three.js) | **CLEARED** *(attribution preserved)* |
| `earth_night_4k.jpg` | `4096×2048` · `698.2 KB` | `vasturiano/three-globe` (NASA Earth Observatory Black Marble) · **MIT / NASA Public Domain** | **CLEARED** |
| `earth_day.jpg` | `2048×1024` · `500.6 KB` | `mrdoob/three.js` (`earth_atmos_2048.jpg`) · **MIT / NASA Public Domain** | **CLEARED** |
| `earth_night.png` | `2048×1024` · `400.5 KB` | `mrdoob/three.js` (`earth_lights_2048.png`) · **MIT / NASA Public Domain** | **CLEARED** |
| `earth_specular.jpg` | `2048×1024` · `218.2 KB` | `mrdoob/three.js` (`earth_specular_2048.jpg`) · **MIT** | **CLEARED** |
| `earth_clouds.png` | `1024×512` · `220.8 KB` | `mrdoob/three.js` (`earth_clouds_1024.png`) · **MIT / NASA Public Domain** | **CLEARED** |

### Required Attribution Summary
- **NASA Earth Observatory / Visible Earth**: Daytime surface, elevation, bathymetry/water mask, and nighttime Black Marble imagery credit: *NASA Earth Observatory*.
- **Solar System Scope (`CC BY 4.0`)**: 4K cloud layer derived from *Solar System Scope* (`https://www.solarsystemscope.com/textures/` via Three.js & Wikimedia Commons, Creative Commons Attribution 4.0 International — `https://creativecommons.org/licenses/by/4.0/`), modified by extracting the 4096×2048 cloud density channel into optimised WebP.
- **Three.js (`MIT`)** & **three-globe (`MIT`)**: Retained MIT notices for example textures referenced above.

---

## 5. External Runtime Services & Broadcasts

- **Radio Browser API (`https://*.api.radio-browser.info`)**: Community open directory queried read-only at runtime.
- **Live Radio Broadcasts**: Streamed directly from third-party broadcasters to the user's browser; broadcasters retain all rights to their audio content. SONORA does not record, cache, proxy, or redistribute broadcasts.
