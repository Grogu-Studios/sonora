# Browser & Device Support Policy

## Target Support Window

SONORA targets **current stable releases** and the **previous two major stable releases** of modern desktop and mobile browsers on supported operating systems (Windows, macOS, Android, iOS/iPadOS).

Legacy browsers without ES2020, WebGL/Canvas, IndexedDB, or HTML5 Audio support (such as Internet Explorer) are **not supported**.

---

## Browser Compatibility Matrix

| Platform / Browser | Rendering Engine | Verification Method in RC | Expected Experience |
|---|---|---|---|
| **Google Chrome** (Windows / macOS) | Blink / Chromium | Verified directly on Windows 11 (RTX 5060) + Playwright `chromium` | Full 3D Earth 2.0, Cosmos, SONORA-01, HLS/HTML5 radio, IndexedDB |
| **Microsoft Edge** (Windows / macOS) | Blink / Chromium | Playwright `chromium` + branded `edge` project | Full 3D Earth 2.0, Cosmos, SONORA-01, HLS/HTML5 radio, IndexedDB |
| **Mozilla Firefox** (Windows / macOS) | Gecko | Automated Playwright `firefox` | Full 3D Earth 2.0 (WebGL) or automatic 2D fallback, HTML5/HLS radio, IndexedDB |
| **Apple Safari** (macOS) | WebKit | Automated Playwright `webkit` *(physical macOS validation still required)* | Native HLS + HTML5 audio, 3D Earth or 2D fallback, IndexedDB |
| **Chrome for Android** | Blink / Chromium | Automated Playwright `mobile-chrome` (Pixel 7 emulation) *(physical Android validation still required)* | Touch-adapted UI, Balanced/Performance graphics defaults, Media Session controls |
| **Safari on iPhone / iPad** | WebKit | Automated Playwright `mobile-safari` (iPhone 14 emulation) *(physical iOS/iPadOS validation still required)* | Safe-area notched UI, native HLS audio; autoplay requires explicit user tap |
| **Firefox for Android / Samsung Internet** | Gecko / Chromium | Engine parity via Firefox & Chromium suites *(not physically tested)* | Supported via progressive enhancement & responsive touch layout |

> **Important Honesty Note:** Playwright's `webkit` engine and mobile device emulations catch layout, JavaScript, and DOM incompatibilities early, **but they are not identical to Apple's production Safari on iOS/iPadOS/macOS or physical Android GPUs/audio stacks.** Physical-device verification on real iPhone, iPad, macOS Safari, and Android hardware is recommended before declaring full Safari/mobile certification.

---

## Known Platform Constraints

1. **Mobile Autoplay Policies**: iOS Safari and mobile Chrome require a direct user gesture (tap) before audio playback begins. SONORA detects `NotAllowedError` and displays a clear prompt to tap Play.
2. **Background Audio**: Mobile browsers may pause or suspend background web audio when locking the screen or switching apps depending on OS power policies. Media Session metadata and play/pause/next/previous handlers are wired where supported, but continuous background playback cannot be guaranteed by a web page alone.
3. **WebGL Context Loss / Low-Memory GPUs**: Mobile browsers may reclaim WebGL contexts under memory pressure. SONORA listens for `webglcontextlost` / `webglcontextrestored`, pauses rendering safely, and offers immediate one-tap switching to the 2D NASA satellite map fallback.
4. **Mixed-Content Streams**: When hosted over HTTPS, browsers block insecure `http://` audio streams. SONORA filters for HTTPS streams by default (`preferHttpsOnly: true`) and surfaces clear diagnostics if an HTTP-only stream is blocked.
5. **Private Browsing Storage Quotas**: In strict private browsing modes where IndexedDB is restricted, SONORA degrades cleanly to an in-memory session store without crashing.
