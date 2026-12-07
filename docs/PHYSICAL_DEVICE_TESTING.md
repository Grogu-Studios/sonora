# SONORA v1.0 — Physical Device Testing Plan

Use this checklist against the **Cloudflare Pages preview deployment** before approving the final production launch of SONORA v1.0. Record pass/fail status and any device-specific observations in the log at the bottom without modifying approved release code unless a release-blocking regression is discovered.

---

## 1. Android (Chrome / Edge / Firefox Mobile)

- [ ] **Initial loading**: Preview URL loads cleanly over HTTPS with zero broken textures or font fallbacks; Explorer onboarding renders cleanly within viewport.
- [ ] **Earth rendering**: 3D Earth loads smoothly with clouds, day/night terminator, and station pins (or falls back cleanly to 2D map on low-end GPUs without crashing).
- [ ] **Globe interaction**: Single-finger drag rotates smoothly; two-finger pinch zooms smoothly between Earth and Solar System; tapping a station cluster opens its station list reliably.
- [ ] **Satellite boarding**: Orbiting SONORA-01 satellite can be tapped to enter the Observation Deck; welcome projection dismiss (`×`) works on touch; `Return to Planet` exits smoothly.
- [ ] **Radio playback**: Selecting a station starts live audio after tap gesture; switching stations stops the prior stream cleanly without overlapping audio.
- [ ] **Background audio**: Switching apps or locking the screen keeps live radio playing (subject to OS battery optimisation settings).
- [ ] **Notification controls**: Android lock-screen / shade Media Session card displays station name, country, and play/pause/next controls.
- [ ] **Explorer profiles**: Onboarding callsign, 100-avatar chamber scrolling/selection, Profile Terminal tabs, and reload persistence work properly.
- [ ] **Touch interactions**: All HUD buttons, drawers, search bar, volume/mute, and Guardian Centre switches are comfortably tappable with zero horizontal page overflow.

---

## 2. iPhone (iOS Safari)

- [ ] **Safari compatibility**: App loads over HTTPS with zero WebGL/CSP console failures; self-hosted `Manrope` and `DM Mono` fonts and `.webp` Earth textures render cleanly.
- [ ] **Audio playback**: Tapping Play unlocks iOS Safari audio reliably (both MP3/AAC and HLS `.m3u8` streams); pause/resume and station switching behave consistently.
- [ ] **Responsive interface**: Top bar, search, right-hand HUD controls, bottom player bar, Explore drawer, and Guardian Centre fit cleanly in portrait and landscape with zero horizontal scroll.
- [ ] **Safe-area handling**: Top HUD respects the notch / Dynamic Island (`env(safe-area-inset-top)`) and bottom player bar respects the home indicator (`env(safe-area-inset-bottom)`).
- [ ] **Globe interaction**: Touch drag and pinch-to-zoom do not trigger unintended Safari page bounce, pull-to-refresh, or rubber-band scrolling (`touch-action: none` verified).

---

## 3. iPad (iPadOS Safari)

- [ ] **Responsive layout**: Both portrait (`768–834px`) and landscape (`1024–1366px`) layouts balance globe visibility with drawers, player bar, and modals cleanly.
- [ ] **Touch controls**: Direct touch drag/pinch and optional trackpad/mouse wheel zoom work without gesture conflicts.
- [ ] **Explorer interface**: Onboarding, 100-Avatar Chamber grid, Explorer Profile Terminal, and Guardian Centre scroll smoothly and close cleanly via close buttons or Escape (with hardware keyboard).
- [ ] **Radio playback**: Live streams play reliably; switching between stations and opening drawers/terminals never interrupts active audio.
- [ ] **Satellite cabin**: Boarding SONORA-01 displays the cupola frame cleanly; all 3 holographic terminals (`Founding Crew`, `Mission Archives`, `Operations Manual`) open, scroll, and close cleanly; dismissed welcome greeting stays hidden until exit.

---

## 4. Windows Desktop (Chrome, Edge, Firefox)

- [ ] **Chrome & Edge**: Full 4K `ULTRA` rendering, smooth 60–200 FPS orbit and solar system transitions, Media Session hardware media keys work, zero console errors.
- [ ] **Firefox**: 4K `.webp` Earth textures, GLSL shaders, self-hosted fonts, IndexedDB Explorer persistence, and HTML5/HLS radio playback operate smoothly.
- [ ] **Performance**: CPU/GPU utilisation stays healthy across close-up Earth, Solar System, and SONORA-01 views; Adaptive Resolution responds smoothly under load.
- [ ] **Graphics profiles**: Switching between `ULTRA`, `BALANCED`, and `PERFORMANCE` updates rendering cleanly without WebGL context loss or black frames.
- [ ] **Audio reliability**: Continuous 5+ minute playback on multiple stations (MP3, AAC, HLS) remains stable; Radio Intelligence Engine recovers gracefully if a test stream stalls or fails.

---

## 5. Verification Log

| Date | Device & OS | Browser & Version | Preview URL | Result (`PASS` / `ISSUE`) | Notes |
|---|---|---|---|---|---|
| _YYYY-MM-DD_ | _e.g. Pixel / Galaxy (Android)_ | _Chrome_ | _https://...sonora.pages.dev_ | _Pending_ | |
| _YYYY-MM-DD_ | _e.g. iPhone (iOS)_ | _Safari_ | _https://...sonora.pages.dev_ | _Pending_ | |
| _YYYY-MM-DD_ | _e.g. iPad (iPadOS)_ | _Safari_ | _https://...sonora.pages.dev_ | _Pending_ | |
| _YYYY-MM-DD_ | _Windows 11 Desktop_ | _Chrome / Edge / Firefox_ | _https://...sonora.pages.dev_ | _Pending_ | |
