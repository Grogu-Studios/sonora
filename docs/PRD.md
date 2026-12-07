# SONORA — Product Requirements Document

## Product vision

SONORA is a browser-first global radio exploration experience. People discover and listen to real radio stations by exploring places around the world.

**Tagline:** The world is broadcasting. Are you listening?

## Product principles

1. Browser-first and responsive.
2. Free/open-source-first development and infrastructure.
3. Broad browser compatibility through progressive enhancement.
4. The radio engine must remain independent from the globe renderer.
5. A useful fallback must exist when WebGL is unavailable or underpowered.
6. Respect stream availability, provider terms, station rights and user privacy.

## Initial experience

A short, skippable loading sequence leads into a dark, cinematic interface. The Earth is the main visual focus. Users can explore radio stations by location, search for a city or station, select a station and listen.

## MVP scope

- Responsive website shell.
- Interactive globe with pan/rotate/zoom.
- Station markers based on real station coordinates.
- Search by station, city and country.
- Station details.
- Audio playback with play/pause and clear loading/error states.
- Favourites stored locally in the browser.
- Recently played stations stored locally.
- Accessible list-based alternative to the globe.
- Reduced-motion support.
- 2D/list fallback for unsupported or weak 3D environments.

## Not in MVP

- Accounts and cloud synchronisation.
- Social features or multiplayer.
- AI travel companion.
- Weather overlays.
- Game integration.
- User-submitted stations.
- Paid services or paid APIs.

## Design direction

- Earth: blend realistic satellite imagery with a cinematic space presentation.
- Interface: realistic geography with futuristic controls.
- Palette: deep space navy/black, radio green and electric cyan.
- Opening: minimal, skippable loading sequence.
- Globe should be the visual centrepiece without blocking station search or playback.

## Compatibility target

Support current stable releases of Chrome, Edge, Firefox and Safari, plus major mobile browsers. Test Chromium-based alternatives such as Brave and Opera where practical. Do not claim universal compatibility without testing. Use feature detection, semantic HTML, keyboard support, reduced-motion support and a non-WebGL fallback.

## Success criteria for MVP

- A user can find a station without needing the 3D globe.
- A user can start, pause and stop a supported stream.
- A failed stream produces a helpful error and does not break the app.
- The interface remains usable at 320px wide.
- Core discovery and playback controls work with keyboard and screen readers.
- The production build has no TypeScript errors.
- No paid API or paid runtime service is required.
