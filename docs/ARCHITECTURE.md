# SONORA — Architecture

## High-level structure

```text
SONORA
├── Experience layer
│   ├── Web UI (React)
│   ├── Globe renderer (Three.js; replaceable)
│   └── Accessible station list / 2D fallback
├── Application core (framework-independent TypeScript)
│   ├── Station discovery
│   ├── Search and filtering
│   ├── Playback controller
│   ├── Favourites and history
│   └── User preferences
└── Adapters
    ├── Radio directory adapter
    ├── Browser audio adapter
    └── Future game-engine adapter
```

## Key boundary

The application core must not import React, Three.js, DOM elements or game-engine APIs. It should expose typed data and commands that different interfaces can consume.

## Proposed domain model

```ts
export interface RadioStation {
  id: string
  name: string
  country: string
  countryCode?: string
  state?: string
  city?: string
  latitude?: number
  longitude?: number
  tags: string[]
  homepage?: string
  streamUrl: string
  codec?: string
  bitrate?: number
  isHttps: boolean
}
```

## Radio provider

Initial discovery adapter: Radio Browser public API. Implement provider selection/failover carefully, respect the service's usage guidance, cache where appropriate, and avoid hammering endpoints. Treat directory records as untrusted input and validate stream URLs before playback.

## Playback

Use the browser's native audio element as the initial playback backend. Browser autoplay restrictions mean playback should begin only after a user gesture. Handle CORS limitations, mixed-content restrictions, unsupported codecs, timeouts and unavailable streams.

## Future game integration

Keep the core API independent. A future Godot adapter can consume the same station data contract and implement playback through Godot's audio/network capabilities. The web UI and Three.js renderer are not intended to be embedded wholesale into a game.

## Performance and compatibility

- Lazy-load Three.js and globe assets.
- Detect WebGL support before creating the globe.
- Provide a useful list/2D fallback.
- Respect `prefers-reduced-motion`.
- Use responsive layouts and avoid hover-only interactions.
- Keep station discovery and playback usable without WebGL.
- Avoid requiring the latest browser APIs for essential workflows.
