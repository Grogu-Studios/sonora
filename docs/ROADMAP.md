# SONORA Roadmap

This roadmap clearly separates what is **shipped in SONORA v1.0** from **planned future updates** that are intentionally deferred or require future backend infrastructure.

---

## Included in SONORA v1.0 (Current)

- Interactive 4K NASA 3D Earth 2.0 (day/night terminator, clouds, cloud shadows, topographic micro-relief, Rayleigh atmosphere, ocean Fresnel reflections) + automatic 2D satellite fallback.
- Dynamic real-time Solar System (**SONORA Cosmos**) powered by offline analytical JPL J2000 & Meeus ephemerides with astronomical time controls.
- Orbiting **SONORA-01** Observation Deck with dismissible arrival projection, **Founding Crew**, **Mission Archives**, and 8-chapter **SONORA Operations Manual**.
- Global live radio streaming (Radio Browser API + 30 curated fallback stations, HLS.js + HTML5 Audio, autonomous **Radio Intelligence Engine**, and Diagnostic Console).
- **Explorer Identity System**, **100 Original Local Space Avatars** across 8 categories, **Explorer Profile Terminal**, **Listening Intelligence Engine** (verified-only playback timing, observable personalities, explainable local recommendations), and **6 Explorer Achievements**.
- **Guardian Protocol & Guardian Centre** (Hybrid Local-by-Default IndexedDB storage, strict URL/metadata sanitisation, production CSP, opt-in local analytics buffer, JSON export, local station reporting, and confirmed deletion).

---

## Planned Future Releases (Not Yet Implemented)

### Phase A — Physical Device Validation
- Physical-device verification and tuning across iPhone (iOS Safari), iPad (iPadOS Safari), macOS Safari, and mid-range Android devices.

### Phase B — Optional Privacy-Preserving Infrastructure *(Requires Future Backend)*
- **Optional Cloud Synchronisation**: Audited, opt-in, end-to-end encrypted multi-device Explorer profile sync implementing the reserved `CloudSyncProvider` interface. SONORA will always remain 100% functional locally without sync.
- **Optional Anonymous Aggregated Analytics Ingestion**: Privacy-preserving, zero-PII aggregate telemetry endpoint (strictly opt-in, honoring Guardian Centre consent withdrawal).
- **Community Station Report Moderation Pipeline**: Optional submission of station health/safety reports to open community directories without leaking Explorer identity.

### Phase C — Explorer Universe & Planetary Expansion
- Expanded Avatar Universe (additional original character packs and unlockable mission badges).
- Curated multi-city Sonic Expeditions and shareable frequency postcards (local/client-side).
- Enhanced Listening Intelligence insights (seasonal listening summaries and deeper acoustic tag clustering, 100% local).
- Additional planetary exploration enhancements (e.g. solar eclipses, live satellite pass overlays, and ISS/orbital beacon tracking).
