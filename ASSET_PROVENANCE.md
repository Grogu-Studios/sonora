# SONORA Asset Provenance Registry

This registry documents the exact upstream source, licence/usage terms, transformation steps, dimensions, file sizes, and SHA-256 verification checksums for every non-code asset distributed in SONORA.

> **Important Scope Note:** SONORA's dual software licences (`MIT OR Apache-2.0`) apply to SONORA's original source code and original generated assets. Third-party planetary textures, self-hosted open-source fonts, external radio directory metadata, and external live radio broadcasts remain subject to their respective upstream licences and notices listed below.

---

## 1. Planetary Earth Textures (`public/textures/`)

**Zero unverified textures remain in this repository.** All four previously unverified `turban/webgl-earth` assets (`earth_day_4k.jpg`, `earth_elev_4k.jpg`, `earth_water_4k.png`, `earth_clouds_4k.png`) and unused `earth_normal.jpg` have been permanently removed and replaced with verified primary sources.

### A. 4K Replacement Textures (`ULTRA` & `BALANCED` Profiles)

| Local Asset | Dimensions & Size | SHA-256 Prefix | Verified Upstream Source | Upstream Licence / Usage Terms | Processing Applied |
|---|---|---|---|---|---|
| `public/textures/earth_day_4k.webp` | `4096×2048` · `989,214 B` (`966.0 KB`) | `61289b729314fb4c` | **NASA Earth Observatory — Blue Marble: Next Generation (July 2004, Topography & Bathymetry)**<br>`https://assets.science.nasa.gov/content/dam/science/esd/eo/images/bmng/bmng-topography-bathymetry/july/world.topo.bathy.200407.3x5400x2700.jpg`<br>Catalog: `https://science.nasa.gov/earth/earth-observatory/blue-marble-next-generation/base-topography-bathymetry/` | **U.S. Government / NASA Public Domain** (NASA Image and Media Guidelines: free use with credit to NASA Earth Observatory, non-endorsement). | Downsampled from native `5400×2700` JPEG to `4096×2048` WebP (quality `0.90`). Size reduced `-29.0%` vs. prior 1.39 MB JPEG. |
| `public/textures/earth_elev_4k.webp` | `4096×2048` · `178,040 B` (`173.9 KB`) | `a11662eedb620d07` | **NASA Earth Observatory — Blue Marble: Next Generation GEBCO_08 Topography**<br>`https://assets.science.nasa.gov/content/dam/science/esd/eo/images/bmng/topography/gebco_08_rev_elev_5400x2700.jpg`<br>Catalog: `https://science.nasa.gov/earth/earth-observatory/blue-marble-next-generation/topography-bathymetry-maps/` | **U.S. Government / NASA Public Domain** (credit: NASA Earth Observatory / GEBCO_08). | Downsampled from native `5400×2700` grayscale elevation map to `4096×2048` WebP (quality `0.88`). Size reduced `-56.9%` vs. prior 413 KB JPEG. |
| `public/textures/earth_water_4k.webp` | `4096×2048` · `222,962 B` (`217.7 KB`) | `05b4749b55f289a3` | **Derived exclusively from official NASA Earth Observatory BMNG datasets:**<br>1. `https://assets.science.nasa.gov/content/dam/science/esd/eo/images/bmng/bmng-base/july/world.200407.3x5400x2700.jpg`<br>2. `https://assets.science.nasa.gov/content/dam/science/esd/eo/images/bmng/bathymetry/gebco_08_rev_bath_5400x2700.jpg` | **U.S. Government / NASA Public Domain** (credit: NASA Earth Observatory). | Combined NASA BMNG uniform ocean base map and GEBCO_08 bathymetry mask to generate a clean `4096×2048` binary ocean=white / land=black specular mask encoded as WebP (quality `0.90`). Size reduced `-81.6%` vs. prior 1.21 MB PNG. |
| `public/textures/earth_clouds_4k.webp` | `4096×2048` · `1,239,850 B` (`1,210.8 KB`) | `308923a5dd0b0fff` | **Solar System Scope (via Three.js `examples/textures/planets/earth_bump_roughness_clouds_4096.jpg` Blue channel; upstream `8k_earth_clouds.jpg` archived on Wikimedia Commons)**<br>Three.js source: `https://raw.githubusercontent.com/mrdoob/three.js/dev/examples/textures/planets/earth_bump_roughness_clouds_4096.jpg`<br>Wikimedia Commons record: `https://commons.wikimedia.org/wiki/File:Solarsystemscope_texture_8k_earth_clouds.jpg` | **CC BY 4.0** (Solar System Scope, derived from NASA MODIS imagery; attribution required) & **MIT** (Three.js examples repository). | Extracted `4096×2048` Blue cloud-density channel, applied noise-floor cleanup, encoded as opaque white-on-black WebP (quality `0.84`). Size reduced `-75.4%` vs. prior 5.03 MB RGBA PNG. *Note: Direct Natural Earth III (`shadedrelief.com`) endpoints were gated by a Cloudflare anti-bot challenge and NASA's legacy `57747` Blue Marble 2002 cloud download URL was retired; therefore this verified CC BY 4.0 NASA-derived cloud layer is used with full attribution.* |

### B. Verified Existing Textures (Retained)

| Local Asset | Dimensions & Size | Verified Upstream Source | Upstream Licence / Usage Terms |
|---|---|---|---|
| `public/textures/earth_night_4k.jpg` | `4096×2048` · `715,000 B` (`698.2 KB`) | `vasturiano/three-globe` — `example/img/earth-night.jpg` (derived from NASA Earth Observatory Black Marble / Suomi NPP VIIRS) | **MIT** (`three-globe`) / **NASA Public Domain** (credit: NASA Earth Observatory) |
| `public/textures/earth_day.jpg` | `2048×1024` · `512,606 B` (`500.6 KB`) | `mrdoob/three.js` — `examples/textures/planets/earth_atmos_2048.jpg` | **MIT** (`three.js`) / **NASA Public Domain** |
| `public/textures/earth_night.png` | `2048×1024` · `410,160 B` (`400.5 KB`) | `mrdoob/three.js` — `examples/textures/planets/earth_lights_2048.png` | **MIT** (`three.js`) / **NASA Public Domain** |
| `public/textures/earth_specular.jpg` | `2048×1024` · `223,421 B` (`218.2 KB`) | `mrdoob/three.js` — `examples/textures/planets/earth_specular_2048.jpg` | **MIT** (`three.js`) |
| `public/textures/earth_clouds.png` | `1024×512` · `226,113 B` (`220.8 KB`) | `mrdoob/three.js` — `examples/textures/planets/earth_clouds_1024.png` | **MIT** (`three.js`) / **NASA Public Domain** |

---

## 2. Self-Hosted Fonts (`public/fonts/`)

| Font Family | Files (`86.6 KB` total) | Licence |
|---|---|---|
| **Manrope** (`400–800` variable) | `manrope-var-latin.woff2`, `manrope-var-latin-ext.woff2` | **SIL Open Font License 1.1 (OFL-1.1)** |
| **DM Mono** (`400`, `500`) | `dm-mono-400-latin.woff2`, `dm-mono-400-latin-ext.woff2`, `dm-mono-500-latin.woff2`, `dm-mono-500-latin-ext.woff2` | **SIL Open Font License 1.1 (OFL-1.1)** |

---

## 3. Original SONORA Assets (GROGU STUDIOS)

| Asset Set | Origin | Licensing |
|---|---|---|
| `public/avatars/**` (100 static SVG space avatars) | Original procedural vector artwork generated by `scripts/generate-avatars.mjs` | Dual-licensed with SONORA under `MIT OR Apache-2.0` |
| `src/cosmos/planetTextures.ts` | Procedural runtime planetary canvas textures | Dual-licensed with SONORA under `MIT OR Apache-2.0` |
| `src/satellite/cabinAudio.ts` | Procedural Web Audio API sound synthesis | Dual-licensed with SONORA under `MIT OR Apache-2.0` |

---

## 4. Third-Party Runtime Media (Not Distributed in Repository)

- **Radio Browser API (`https://*.api.radio-browser.info`)**: Community open radio directory queried at runtime.
- **External Radio Broadcasts**: Live audio streams are served directly from third-party broadcasters to the user's browser; broadcasters retain all rights to their content.
