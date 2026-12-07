export interface MissionArchiveChapter {
  id: string
  code: string
  title: string
  eyebrow: string
  paragraphs: string[]
  highlights: string[]
}

/**
 * SONORA 3.0 — MISSION ARCHIVES ("WHY WE BUILT SONORA") for SONORA-01 Terminal 02.
 */
export const MISSION_ARCHIVES_CONFIG = {
  terminalCode: 'TERMINAL 02 // MISSION ARCHIVES',
  archiveTitle: 'MISSION ARCHIVES',
  title: 'WHY WE BUILT SONORA',
  subtitle: 'GROGU STUDIOS · PLANETARY SOUND CHRONICLE',
  tagline: 'The world is broadcasting. Are you listening?',
  statementParagraphs: [
    'Radio has always connected the world.',
    'Across continents, languages, cultures and generations, people have shared their stories through sound.',
    'SONORA was created to make that connection tangible again.',
    'Instead of searching through endless lists of stations, Explorers can travel across a living representation of our planet, discover broadcasts from distant places and experience the world through its frequencies.',
    'Every station represents a place.\nEvery broadcast represents a voice.\nEvery journey reveals something new.',
    'SONORA is not simply a radio player.',
    'It is a planetary exploration system powered by sound.',
  ],
  chapters: [
    {
      id: 'our-vision',
      code: 'ARC-01',
      title: 'Our Vision',
      eyebrow: 'PLANETARY CONNECTION THROUGH SOUND',
      paragraphs: [
        'We envision a world where crossing borders takes a single spin of the globe—where anyone can tune into a jazz club in Paris, a coastal station in Tokyo, a community broadcast in Nairobi, or a late-night talk show in Buenos Aires without algorithmic walls.',
        'SONORA treats global radio as a living planetary commons: immediate, human, geographic, and deeply atmospheric.',
      ],
      highlights: [
        'Make global culture tangible through live geography.',
        'Replace sterile dropdown lists with spatial discovery.',
        'Preserve wonder, curiosity, and respect for every listener.',
      ],
    },
    {
      id: 'our-mission',
      code: 'ARC-02',
      title: 'Our Mission',
      eyebrow: 'WHY WE BUILT SONORA',
      paragraphs: [
        'Our mission is to unite real-time planetary visualization, reliable open radio streaming, intelligent personal discovery, and privacy-first engineering inside one cohesive spacecraft-grade experience.',
        'Every Explorer should feel recognised and empowered to explore freely—without mandatory accounts, hidden trackers, or paywalls.',
      ],
      highlights: [
        '100% open-source, browser-first planetary radio exploration.',
        'Local-by-default Explorer identity and Guardian Protocol privacy.',
        'Uninterrupted live listening across Earth, Space, and SONORA-01.',
      ],
    },
    {
      id: 'story-of-sonora',
      code: 'ARC-03',
      title: 'The Story of SONORA',
      eyebrow: 'FROM FIRST SIGNAL TO SONORA 3.0',
      paragraphs: [
        'SONORA began at GROGU STUDIOS as an ambitious question: what if exploring live radio felt like piloting an orbital communications console above a living Earth?',
        'Through rapid iterations—1.0 Global Earth, 1.1 Visual Fidelity & Radio Intelligence Engine, 2.0 Orbital Spatial Interface & SONORA-01, 2.2 Real-Time Solar System, and now 3.0 The Explorer Universe & Guardian Protocol—human creative direction and AI engineering collaborated to evolve every layer while protecting what worked.',
      ],
      highlights: [
        'SONORA 1.0–1.1: 4K NASA Earth & Autonomous Radio Intelligence Engine.',
        'SONORA 2.0–2.2: Spatial Glass UI, SONORA-01 Cupola & Dynamic Solar System.',
        'SONORA 3.0: Explorer Universe, 100 Original Avatars & Guardian Protocol.',
      ],
    },
    {
      id: 'technology',
      code: 'ARC-04',
      title: 'The Technology Behind the Mission',
      eyebrow: 'ENGINEERING & TELEMETRY STACK',
      paragraphs: [
        'Under the glass, SONORA combines custom GLSL atmospheric and planetary shaders in Three.js, an analytical JPL J2000 & Meeus solar-system ephemeris engine, a framework-independent playback core with HLS.js + autonomous stall diagnosis, and a local IndexedDB Listening Intelligence engine.',
        'Guardian Protocol sanitises all external radio metadata as untrusted input, validates stream URLs strictly, and keeps Explorer profiles on the user’s device by default.',
      ],
      highlights: [
        'High-refresh WebGL rendering with ULTRA, BALANCED, PERFORMANCE & 2D fallback.',
        'Verified-only playback telemetry that never counts failed streams.',
        'Strict URL validation, metadata sanitisation, and opt-in-only analytics.',
      ],
    },
    {
      id: 'future-of-sonora',
      code: 'ARC-05',
      title: 'The Future of SONORA',
      eyebrow: 'NEXT HORIZONS',
      paragraphs: [
        'SONORA is built to evolve modularly. The Guardian Protocol already lays the architectural boundary for optional opt-in cloud synchronisation when a secure, zero-knowledge backend is ready—while guaranteeing SONORA always works completely locally.',
        'Ahead lie deeper acoustic maps, richer collaborative station curation, expanded orbital missions, and ever more ways to hear our shared planet in real time.',
      ],
      highlights: [
        'Local-first forever, with optional opt-in sync reserved for future secure infrastructure.',
        'Expanded Explorer missions, seasonal transmissions, and curated sonic expeditions.',
        'Guided by one principle: the world is broadcasting—are you listening?',
      ],
    },
  ] as MissionArchiveChapter[],
}
