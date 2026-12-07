export interface ManualSection {
  heading: string
  body: string
  bullets?: string[]
  callout?: string
}

export interface FlightManualChapter {
  number: string
  code: string
  title: string
  summary: string
  diagramType:
    | 'orbital-overview'
    | 'globe-navigation'
    | 'signal-discovery'
    | 'player-capsule'
    | 'archive-flow'
    | 'intelligence-loop'
    | 'diagnostics-tree'
    | 'command-matrix'
  sections: ManualSection[]
}

/**
 * Complete 8-chapter SONORA Operations Manual.
 * Every control, shortcut, monitor, and recovery rule documented here matches
 * the actual implemented SONORA codebase verbatim.
 */
export const FLIGHT_MANUAL_CHAPTERS: FlightManualChapter[] = [
  {
    number: '01',
    code: 'DOC-01 // BRIEFING',
    title: 'MISSION BRIEFING',
    summary:
      'Overview of SONORA’s global radio communications architecture and dual-experience design.',
    diagramType: 'orbital-overview',
    sections: [
      {
        heading: 'SYSTEM PURPOSE',
        body: 'SONORA is a browser-first planetary radio exploration platform. It combines an interactive 3D NASA satellite Earth with live global audio streams sourced from the public Radio Browser directory and verified global HTTPS broadcasters.',
      },
      {
        heading: 'ARCHITECTURE SEPARATION',
        body: 'The radio discovery service, playback controller, persistent intelligence database, and user library run independently of the 3D Three.js renderer. If WebGL is unavailable or switched off, SONORA continues operating smoothly through its interactive 2D NASA satellite map.',
      },
      {
        heading: 'TWO CONNECTED EXPERIENCES',
        body: 'Planetary Exploration lets you spin Earth, lock onto live city hubs, and stream global broadcasts. Orbital Exploration aboard SONORA-01 provides mission documentation and spacecraft systems while your active radio stream continues playing uninterrupted.',
      },
    ],
  },
  {
    number: '02',
    code: 'DOC-02 // NAVIGATION',
    title: 'PLANETARY NAVIGATION',
    summary:
      'Rotating, zooming, framing the globe, switching visual layers, and managing graphics profiles.',
    diagramType: 'globe-navigation',
    sections: [
      {
        heading: 'DIRECT GLOBE CONTROLS',
        body: 'Drag anywhere on Earth to rotate the planet with smooth inertia damping. Scroll or pinch to zoom closer to dense regions—rotation sensitivity automatically slows as you zoom in for precise city selection.',
        bullets: [
          'Click any glowing emerald hub to lock onto that location and tune in.',
          'Click open terrain near a populated region to snap to the nearest broadcasting hub within range.',
          'Click the SONORA brand emblem in the top-left HUD—or the Reset button on the right instrument rail—to return to the default orbital framing.',
        ],
      },
      {
        heading: 'ATMOSPHERIC & VIEWPORT CONTROLS',
        body: 'The floating instrument rail on the right edge lets you toggle live UTC Day/Night solar lighting (Moon/Sun icon), drifting 4K cloud cover (Cloud icon), Earth auto-rotation (Orbit icon), and 3D Globe vs. 2D Satellite Map mode.',
      },
      {
        heading: 'GRAPHICS PROFILES & PERFORMANCE',
        body: 'Open the Sliders icon on the right rail to switch live between ULTRA (4K NASA day/night/water/clouds + topographic relief), BALANCED (4K day + optimised GPU load), and PERFORMANCE (2K lightweight rendering), or toggle Adaptive Resolution and the live Performance HUD.',
      },
    ],
  },
  {
    number: '03',
    code: 'DOC-03 // ACQUISITION',
    title: 'SIGNAL ACQUISITION',
    summary:
      'Locating live broadcasts via globe hubs, instant + remote search, genres, and country browsing.',
    diagramType: 'signal-discovery',
    sections: [
      {
        heading: 'GLOBAL DIRECTORY SEARCH',
        body: 'Use the floating search bar at the top center (or press / anywhere outside text fields) to search by station name, city, country, or genre. SONORA returns instant local matches immediately while querying the live Radio Browser HTTPS directory in parallel.',
        callout:
          'When focused with an empty query, the search bar displays quick-jump chips for major cities and genres.',
      },
      {
        heading: 'EXPLORE DRAWER & GENRE RIBBON',
        body: 'Click Explore in the top-right HUD to browse Featured signals, filter across 12 genres (All, Jazz, Electronic, Indie, Ambient, Rock, Classical, Pop, Soul & Funk, World, News & Talk, Hip-Hop), or open the Countries tab to drill down by nation.',
        bullets: [
          'The genre strip supports mouse-wheel horizontal scrolling, trackpad swipe, touch scroll, left/right chevron arrows, and ArrowLeft / ArrowRight keyboard navigation.',
        ],
      },
      {
        heading: 'RANDOM GLOBAL FREQUENCY',
        body: 'Click the Shuffle button in either the right instrument rail or the bottom player capsule to fly to and tune into a healthy, geographically located station anywhere on Earth.',
      },
    ],
  },
  {
    number: '04',
    code: 'DOC-04 // FREQUENCY',
    title: 'FREQUENCY CONTROL',
    summary:
      'Operating the floating audio control capsule, switching broadcasts, and managing volume.',
    diagramType: 'player-capsule',
    sections: [
      {
        heading: 'PLAYER CAPSULE CONTROLS',
        body: 'The floating bottom capsule provides Previous, Play/Pause, Next, and Shuffle (random signal) controls alongside an animated waveform, codec/bitrate readout, and live status telemetry.',
        bullets: [
          'Previous / Next cycles through healthy stations within the currently locked city hub, or through featured global signals.',
          'Click the Crosshair (Locate) button to smoothly fly the 3D Earth camera back to the currently playing broadcaster.',
          'Use the Mute button or range slider on desktop to adjust audio output level; volume preference is saved automatically.',
        ],
      },
      {
        heading: 'MULTI-STAGE CONNECTION TELEMETRY',
        body: 'SONORA distinguishes Initiating Connection, Connected, Metadata Received, Playing (Verifying Audio), Live Signal, Buffering, Recovering Signal, Paused, Interrupted, and Stream Unavailable—and only marks playback confirmed once audio clock progression is verified.',
      },
    ],
  },
  {
    number: '05',
    code: 'DOC-05 // ARCHIVE',
    title: 'MISSION ARCHIVE',
    summary:
      'Saving Favourites, revisiting Recently Played history, and local browser persistence.',
    diagramType: 'archive-flow',
    sections: [
      {
        heading: 'SAVED FAVOURITES',
        body: 'Tap the Heart icon inside the Station Panel, Explore Drawer rows, or the bottom Player Capsule to save or remove a station. Saved stations appear under the Saved tab in the top navigation bar and persist locally in browser storage.',
      },
      {
        heading: 'RECENTLY PLAYED HISTORY',
        body: 'Every station that achieves live playback is automatically logged to the Recent tab (up to 24 deduplicated entries with relative timestamps) and can be cleared anytime with the Clear button.',
      },
      {
        heading: 'PRIVACY & LOCAL STORAGE',
        body: 'No user account or cloud server is required. Favourites, listening history, display preferences, and station reliability telemetry stay strictly in local browser storage.',
      },
    ],
  },
  {
    number: '06',
    code: 'DOC-06 // INTELLIGENCE',
    title: 'SIGNAL INTELLIGENCE',
    summary:
      'How SONORA’s three independent monitors and autonomous recovery engine protect live playback.',
    diagramType: 'intelligence-loop',
    sections: [
      {
        heading: 'THREE INDEPENDENT MONITORS',
        body: 'SONORA separates network, audio decoder, and application lifecycle telemetry so it can diagnose failures accurately:',
        bullets: [
          'Connection Monitor: Tracks connection handshake latency, buffered depth, stalls, server disconnects, and timeouts.',
          'Audio Clock Monitor: Verifies continuous playback time progression every second, catching frozen decoders (playing with no advancing clock), repeated buffering, and unexpected non-user pauses without misclassifying a quiet live broadcast.',
          'Application Monitor: Guards adapter callback attachment, audio element generations, competing rapid tune requests, and user-vs-app pauses.',
        ],
      },
      {
        heading: 'BOUNDED AUTONOMOUS RECOVERY',
        body: 'When a recoverable fault occurs (such as a frozen audio clock, unexpected pause, transient disconnect, or HLS drop), the Radio Intelligence Engine schedules up to 3 bounded exponential-backoff recovery attempts (retry connection, reinitialise HTMLAudioElement pipeline, or in-place HLS recovery).',
        callout:
          'SONORA never silently switches you to a different station without permission and never penalises a station for user pauses, autoplay blocks, or offline devices.',
      },
    ],
  },
  {
    number: '07',
    code: 'DOC-07 // DIAGNOSTICS',
    title: 'SYSTEM DIAGNOSTICS',
    summary:
      'Opening the Radio Intelligence Console, running URL tests, and recovering from stream errors.',
    diagramType: 'diagnostics-tree',
    sections: [
      {
        heading: 'RADIO INTELLIGENCE CONSOLE',
        body: 'Click the Brain icon in the top-right HUD (or press Shift+I) to open the Radio Intelligence Console. It displays engine status, live playback timer, Station Reliability score (0–100%), all three monitor readouts, active diagnosis, and an expandable millisecond Diagnostic Timeline.',
      },
      {
        heading: 'CONSOLE ACTIONS & RECOVERY OPTIONS',
        body: 'Use the four diagnostic actions inside the console whenever a broadcast misbehaves:',
        bullets: [
          'Retry: Clears the automatic retry counter and reconnects with a fresh cache-busted stream request.',
          'Diagnose: Evaluates all three monitors immediately and logs a structured root-cause classification.',
          'Test URL: Probes stream reachability and response headers (clearly reporting CORS-opaque hosts when broadcaster policies hide headers).',
          'Alternative: Displays healthy Same-City and Nearby (distance-sorted) broadcasters so you can switch with one click.',
        ],
      },
    ],
  },
  {
    number: '08',
    code: 'DOC-08 // PROTOCOLS',
    title: 'COMMAND PROTOCOLS',
    summary:
      'Verified keyboard shortcuts, HUD controls, and orbital spacecraft interactions.',
    diagramType: 'command-matrix',
    sections: [
      {
        heading: 'VERIFIED KEYBOARD SHORTCUTS',
        body: 'The following keyboard shortcuts are active whenever focus is outside a text input field:',
        bullets: [
          '/  — Focus the global search bar immediately.',
          'Escape  — Close the search results dropdown (or exit an active dialog).',
          'Shift + I  — Toggle the Radio Intelligence Console.',
          'Shift + P  — Toggle the live FPS & Frame-Time Developer Performance HUD.',
          'ArrowLeft / ArrowRight  — Cycle genres when focus is inside the Explore Drawer genre ribbon.',
        ],
      },
      {
        heading: 'ORBITAL SATELLITE ACCESS',
        body: 'Locate SONORA-01 orbiting along the inclined telemetry ring around Earth. Hover to inspect its orbital status and click the spacecraft to enter the observation cabin; activate RETURN TO PLANET to pull smoothly back to your previous Earth position and zoom level.',
      },
    ],
  },
]
