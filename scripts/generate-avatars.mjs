import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const PROJECT_ROOT = path.resolve(__dirname, '..')
const PUBLIC_AVATARS_DIR = path.join(PROJECT_ROOT, 'public', 'avatars')
const CATALOG_OUT_PATH = path.join(PROJECT_ROOT, 'src', 'core', 'avatars', 'catalog.ts')

/**
 * 100 Original SONORA 3.0 Space Avatar Specifications across 8 categories:
 * - Astronauts: 15
 * - Space Explorers: 15
 * - Alien Species: 15
 * - Androids and Robots: 15
 * - Galactic Pilots: 10
 * - Cosmic Beings: 10
 * - Space Commanders: 10
 * - Mysterious Entities: 10
 * Total: 100 distinct character designs (zero franchise/copyrighted designs).
 */
const AVATAR_SPECS = [
  // ==================== 1. ASTRONAUTS (15) ====================
  { id: 'ast-01', category: 'astronauts', name: 'Aurelia Sol', designation: 'EVA-01 LUNAR WALKER', tags: ['gold visor', 'eva', 'orbital'], bio: 'Deep-orbit spacewalk specialist calibrated for solar glare.', pal: ['#071829', '#133a54', '#dce6ee', '#f6b94c', '#20efad'], v: { helmet: 'dome', visor: 'gold-wide', extra: 'comms-ant', suit: 'apollo-collar', hud: 'arc' } },
  { id: 'ast-02', category: 'astronauts', name: 'Kaelen Voss', designation: 'EVA-02 DEEP HABITAT', tags: ['cyan visor', 'titanium', 'station'], bio: 'External hull technician stationed on high-inclination relays.', pal: ['#061320', '#0e2d44', '#c8d7e0', '#43c9e9', '#20efad'], v: { helmet: 'angular', visor: 'split-hex', extra: 'dual-lamps', suit: 'ribbed-eva', hud: 'ticks' } },
  { id: 'ast-03', category: 'astronauts', name: 'Nadia Orlova', designation: 'EVA-03 CRYO DIVER', tags: ['ice', 'europa', 'pressurised'], bio: 'Sub-surface ice-moon hydro-acoustics mission specialist.', pal: ['#051526', '#103c5c', '#e6f4f8', '#78ecff', '#53a8ff'], v: { helmet: 'bubble-tall', visor: 'panoramic', extra: 'frost-crest', suit: 'thermal-ring', hud: 'rings' } },
  { id: 'ast-04', category: 'astronauts', name: 'Tariq Al-Mansoor', designation: 'EVA-04 SOLAR SHIELD', tags: ['amber', 'heliosphere', 'shielded'], bio: 'Operates inside Mercury-bound radiation-hardened suits.', pal: ['#190d07', '#442010', '#d8cfc4', '#ff9d3b', '#ffda78'], v: { helmet: 'reinforced', visor: 'narrow-shield', extra: 'rad-fins', suit: 'heavy-plate', hud: 'cross' } },
  { id: 'ast-05', category: 'astronauts', name: 'Sora Takahashi', designation: 'EVA-05 ZERO-G ACOUSTICS', tags: ['emerald', 'telemetry', 'orbital'], bio: 'Calibrates orbital antenna dishes listening to Pacific broadcasts.', pal: ['#041a18', '#0c3f39', '#d2e6e3', '#20efad', '#43c9e9'], v: { helmet: 'sleek-oval', visor: 'emerald-mirror', extra: 'dish-ear', suit: 'aerospace-trim', hud: 'wave' } },
  { id: 'ast-06', category: 'astronauts', name: 'Henrik Lindqvist', designation: 'EVA-06 MAG-BOOTS', tags: ['obsidian', 'stealth', 'tether'], bio: 'Night-side orbital maintenance specialist using magnetic anchors.', pal: ['#090c16', '#1a2238', '#334257', '#43c9e9', '#9ab4ff'], v: { helmet: 'carbon-hex', visor: 'tinted-chevron', extra: 'laser-pod', suit: 'stealth-suit', hud: 'grid' } },
  { id: 'ast-07', category: 'astronauts', name: 'Elena Morales', designation: 'EVA-07 BIO-DOME', tags: ['botany', 'clear dome', 'greenhouse'], bio: 'Maintains closed-loop orbital biospheres and living oxygen domes.', pal: ['#061b12', '#12462d', '#e4efe8', '#60f7a8', '#b6ffd2'], v: { helmet: 'clear-bio', visor: 'face-visible-1', extra: 'leaf-emblem', suit: 'white-stripe', hud: 'orbit' } },
  { id: 'ast-08', category: 'astronauts', name: 'Devon Brooks', designation: 'EVA-08 TETHER CORPS', tags: ['rescue', 'orange', 'beacon'], bio: 'Rapid-response orbital retrieval specialist in high-vis flight gear.', pal: ['#1c0f08', '#482510', '#ef7d3b', '#43c9e9', '#ffd166'], v: { helmet: 'dome', visor: 'cyan-deep', extra: 'strobe-top', suit: 'rescue-harness', hud: 'arc' } },
  { id: 'ast-09', category: 'astronauts', name: 'Priya Nair', designation: 'EVA-09 GRAV-SURVEY', tags: ['violet', 'gravity', 'sensor'], bio: 'Maps micro-gravity anomalies across Lagrange point relays.', pal: ['#100922', '#2b1b59', '#cfd5ec', '#a985ff', '#43c9e9'], v: { helmet: 'teardrop', visor: 'violet-band', extra: 'tri-sensor', suit: 'ribbed-eva', hud: 'rings' } },
  { id: 'ast-10', category: 'astronauts', name: 'Mateo Silva', designation: 'EVA-10 SAT-WRIGHT', tags: ['repair', 'chrome', 'welder'], bio: 'Precision laser-welder for deep-space communications arrays.', pal: ['#0b131c', '#203245', '#b5c2cc', '#ffd166', '#ff8c42'], v: { helmet: 'welder-hood', visor: 'slit-amber', extra: 'spark-guard', suit: 'heavy-plate', hud: 'ticks' } },
  { id: 'ast-11', category: 'astronauts', name: 'Freya Lindholm', designation: 'EVA-11 POLAR ORBIT', tags: ['aurora', 'polar', 'teal'], bio: 'Tracks geomagnetic aurora interference across polar radio bands.', pal: ['#041921', '#0d4252', '#ddeef2', '#2ef2c9', '#88f7ff'], v: { helmet: 'sleek-oval', visor: 'aurora-grad', extra: 'dual-ant', suit: 'thermal-ring', hud: 'wave' } },
  { id: 'ast-12', category: 'astronauts', name: 'Marcus Vance', designation: 'EVA-12 ASTEROID CORE', tags: ['mining', 'cobalt', 'heavy'], bio: 'Heavy-exosuit specialist sampling metallic main-belt asteroids.', pal: ['#0c1118', '#232f3e', '#7b8a99', '#5ce1e6', '#f7b267'], v: { helmet: 'bulky-cage', visor: 'dual-pane', extra: 'flood-bar', suit: 'heavy-plate', hud: 'cross' } },
  { id: 'ast-13', category: 'astronauts', name: 'Yuki Sato', designation: 'EVA-13 CUPOLA WATCH', tags: ['crimson', 'observation', 'eva'], bio: 'Leads panoramic Earth observation watches aboard orbital decks.', pal: ['#180812', '#42142d', '#e6dce2', '#ff5d8f', '#43c9e9'], v: { helmet: 'dome', visor: 'rose-tint', extra: 'halo-collar', suit: 'aerospace-trim', hud: 'orbit' } },
  { id: 'ast-14', category: 'astronauts', name: 'Amara Okafor', designation: 'EVA-14 DEEP RELAY', tags: ['gold', 'comms', 'deep space'], bio: 'Builds long-baseline deep-space optical transponders.', pal: ['#08151d', '#143949', '#e2d7c2', '#f7c948', '#20efad'], v: { helmet: 'angular', visor: 'gold-wide', extra: 'dish-ear', suit: 'apollo-collar', hud: 'grid' } },
  { id: 'ast-15', category: 'astronauts', name: 'Lukas Weber', designation: 'EVA-15 RADIATION GUARD', tags: ['lime', 'hazard', 'shield'], bio: 'Tests next-generation plasma deflection shielding in high orbit.', pal: ['#07190e', '#144424', '#c2d4c8', '#7cf542', '#20efad'], v: { helmet: 'reinforced', visor: 'emerald-mirror', extra: 'dual-lamps', suit: 'stealth-suit', hud: 'ticks' } },

  // ==================== 2. SPACE EXPLORERS (15) ====================
  { id: 'exp-01', category: 'space-explorers', name: 'Lyra Vance', designation: 'SCOUT-01 DUNE TRACKER', tags: ['scarf', 'desert', 'goggles'], bio: 'Charts arid exoplanet canyons with long-range portable receivers.', pal: ['#1d1108', '#4e2b11', '#d99b66', '#43c9e9', '#ffcf70'], v: { hood: 'nomad-scarf', optics: 'twin-goggles', mask: 'rebreather', extra: 'shoulder-ant' } },
  { id: 'exp-02', category: 'space-explorers', name: 'Ronan Kestrel', designation: 'SCOUT-02 FROST RANGER', tags: ['parka', 'arctic', 'visor'], bio: 'Navigates methane snowfields on distant icy moons.', pal: ['#061524', '#133a5c', '#c8e1f0', '#5be8ff', '#a3f7ff'], v: { hood: 'cryo-parka', optics: 'ski-visor', mask: 'vent-grille', extra: 'ice-beacon' } },
  { id: 'exp-03', category: 'space-explorers', name: 'Zara Chen', designation: 'SCOUT-03 SIGNAL CARTOGRAPHER', tags: ['monocle', 'holo', 'map'], bio: 'Pinpoints lost shortwave transmitters across uncharted archipelagos.', pal: ['#051a1d', '#0e4248', '#2d515e', '#20efad', '#43c9e9'], v: { hood: 'collar-high', optics: 'holo-monocle', mask: 'half-collar', extra: 'holo-compass' } },
  { id: 'exp-04', category: 'space-explorers', name: 'Darius Thorne', designation: 'SCOUT-04 CANYON DRIFTER', tags: ['amber', 'rugged', 'pathfinder'], bio: 'Traverses red-dust rift valleys recording seismic audio waves.', pal: ['#1f0c0a', '#591e17', '#b85c42', '#ffaa44', '#ffd996'], v: { hood: 'wide-brim-tech', optics: 'amber-lenses', mask: 'dust-wrap', extra: 'cable-pack' } },
  { id: 'exp-05', category: 'space-explorers', name: 'Mina Alverez', designation: 'SCOUT-05 CAVE SONAR', tags: ['spelunker', 'headlamp', 'lava tube'], bio: 'Explores lunar lava tubes using acoustic sonar mapping.', pal: ['#09121e', '#1a314c', '#58728a', '#20efad', '#8fffe0'], v: { hood: 'caving-shell', optics: 'tri-lamp-brow', mask: 'rebreather', extra: 'sonar-coil' } },
  { id: 'exp-06', category: 'space-explorers', name: 'Orin Bell', designation: 'SCOUT-06 JUNGLE CANOPY', tags: ['emerald', 'bio-scanner', 'frontier'], bio: 'Catalogues bioluminescent flora frequencies on humid ocean worlds.', pal: ['#041b11', '#0e4d2e', '#376e52', '#39ff9c', '#9dffd0'], v: { hood: 'leaf-cloak', optics: 'visor-band', mask: 'half-collar', extra: 'bio-probe' } },
  { id: 'exp-07', category: 'space-explorers', name: 'Kira Solis', designation: 'SCOUT-07 HORIZON RUNNER', tags: ['fast', 'sleek', 'cyan'], bio: 'High-speed hover-skiff courier linking remote weather beacons.', pal: ['#071326', '#143261', '#3d5e94', '#43c9e9', '#99ecff'], v: { hood: 'aero-cowl', optics: 'wrap-cyan', mask: 'chin-guard', extra: 'wing-fin' } },
  { id: 'exp-08', category: 'space-explorers', name: 'Soren Halvorsen', designation: 'SCOUT-08 VOLCANIC PROBE', tags: ['magma', 'thermal', 'shield'], bio: 'Operates thermal acoustic buoys along sulfurous tectonic ridges.', pal: ['#1c0906', '#4d1910', '#4f4644', '#ff6433', '#ffc15e'], v: { hood: 'thermal-hood', optics: 'slit-glow', mask: 'heavy-filter', extra: 'heat-vents' } },
  { id: 'exp-09', category: 'space-explorers', name: 'Amina Diallo', designation: 'SCOUT-09 STAR NAVIGATOR', tags: ['celestial', 'gold', 'astrolabe'], bio: 'Combines optical sextants with radio interferometry in deep space.', pal: ['#0d0d24', '#26235c', '#524b8a', '#ffd166', '#43c9e9'], v: { hood: 'nomad-scarf', optics: 'astrolabe-eye', mask: 'half-collar', extra: 'halo-arc' } },
  { id: 'exp-10', category: 'space-explorers', name: 'Caleb Frost', designation: 'SCOUT-10 GRAVITY RAPPEL', tags: ['climber', 'cliff', 'slate'], bio: 'Scales towering exo-cliffs to mount solar repeater towers.', pal: ['#0c141c', '#21364a', '#7c92a6', '#20efad', '#d7f4ff'], v: { hood: 'caving-shell', optics: 'twin-goggles', mask: 'chin-guard', extra: 'shoulder-ant' } },
  { id: 'exp-11', category: 'space-explorers', name: 'Noor Haddad', designation: 'SCOUT-11 STORM CHASER', tags: ['lightning', 'gas giant', 'cyan'], bio: 'Rides upper-atmosphere skimmers listening to electrical storm bands.', pal: ['#081024', '#182b59', '#4c658f', '#6df5ff', '#c6b4ff'], v: { hood: 'aero-cowl', optics: 'ski-visor', mask: 'rebreather', extra: 'lightning-rod' } },
  { id: 'exp-12', category: 'space-explorers', name: 'Juno Park', designation: 'SCOUT-12 RELIC ARCHIVIST', tags: ['violet', 'scanner', 'ruins'], bio: 'Decodes ancient orbital drift probes left by early expeditions.', pal: ['#130b24', '#331d5e', '#6f5c9e', '#c78dff', '#20efad'], v: { hood: 'collar-high', optics: 'holo-monocle', mask: 'dust-wrap', extra: 'holo-compass' } },
  { id: 'exp-13', category: 'space-explorers', name: 'Toby Mercer', designation: 'SCOUT-13 OUTPOST MEDIC', tags: ['emerald', 'field', 'beacon'], bio: 'Field support specialist keeping frontier relay crews operational.', pal: ['#061a16', '#10453a', '#d7ece6', '#20efad', '#ff7b8a'], v: { hood: 'cryo-parka', optics: 'visor-band', mask: 'vent-grille', extra: 'med-beacon' } },
  { id: 'exp-14', category: 'space-explorers', name: 'Vespera Lin', designation: 'SCOUT-14 TWILIGHT NOMAD', tags: ['indigo', 'terminator', 'walker'], bio: 'Walks the permanent twilight band of tidally locked worlds.', pal: ['#0c0a21', '#271e59', '#3b3c69', '#ff7eb6', '#43c9e9'], v: { hood: 'nomad-scarf', optics: 'wrap-cyan', mask: 'dust-wrap', extra: 'halo-arc' } },
  { id: 'exp-15', category: 'space-explorers', name: 'Bram Kowalski', designation: 'SCOUT-15 DEEP DRILLER', tags: ['ochre', 'geology', 'heavy'], bio: 'Records sub-crustal acoustic resonances beneath crater rims.', pal: ['#191408', '#423314', '#8f7b52', '#ffcf56', '#20efad'], v: { hood: 'thermal-hood', optics: 'tri-lamp-brow', mask: 'heavy-filter', extra: 'sonar-coil' } },

  // ==================== 3. ALIEN SPECIES (15) ====================
  { id: 'aln-01', category: 'alien-species', name: 'Xylar of Vell', designation: 'XENO-01 BIOLUME CEPHALOPOD', tags: ['bioluminescent', 'aquatic', 'tentacles'], bio: 'Oceanic acoustic sage who hears radio harmonics across water.', pal: ['#041a24', '#0c445c', '#20b5c9', '#20efad', '#8cf7ff'], v: { species: 'cephalopod', eyes: 'luminous-oval', crest: 'fin-frill', mark: 'bio-dots' } },
  { id: 'aln-02', category: 'alien-species', name: 'Krystallis-9', designation: 'XENO-02 QUARTZ PRISM', tags: ['crystal', 'prism', 'harmonic'], bio: 'Silicon-based entity whose faceted crest resonates with FM signals.', pal: ['#100926', '#2c1863', '#8c6eff', '#5ef2ff', '#f3c6ff'], v: { species: 'crystalline', eyes: 'prism-slits', crest: 'crystal-crown', mark: 'facet-lines' } },
  { id: 'aln-03', category: 'alien-species', name: 'Aeryn Korr', designation: 'XENO-03 AVIAN STARFARER', tags: ['feathers', 'avian', 'crest'], bio: 'High-altitude glider from a low-gravity amber atmosphere.', pal: ['#1c1108', '#4f2d12', '#d4843e', '#ffd166', '#43c9e9'], v: { species: 'avian', eyes: 'keen-gold', crest: 'plume-crest', mark: 'cheek-stripes' } },
  { id: 'aln-04', category: 'alien-species', name: 'Zek-Thal', designation: 'XENO-04 CHITIN SCOUT', tags: ['insectoid', 'antennae', 'compound'], bio: 'Sensitive dual-antennae listener attuned to faint cosmic static.', pal: ['#081b0c', '#184a22', '#4c8c4a', '#9dff57', '#20efad'], v: { species: 'insectoid', eyes: 'compound-hex', crest: 'twin-antennae', mark: 'mandibles' } },
  { id: 'aln-05', category: 'alien-species', name: 'Oruun Tri-Sight', designation: 'XENO-05 TRI-OCULAR SAGE', tags: ['three eyes', 'violet', 'telepath'], bio: 'Three-eyed cartographer who maps starlanes by sound patterns.', pal: ['#140821', '#38175c', '#7f5ab8', '#43c9e9', '#ff9ae5'], v: { species: 'tri-ocular', eyes: 'three-glow', crest: 'brow-ridge', mark: 'runic-cheek' } },
  { id: 'aln-06', category: 'alien-species', name: 'Nereia Thalassa', designation: 'XENO-06 CORAL DIPLOMAT', tags: ['coral', 'fins', 'reef'], bio: 'Ambassador from an archipelago moon of singing coral reefs.', pal: ['#061b21', '#114d59', '#ff7b89', '#43c9e9', '#ffd6a5'], v: { species: 'frilled', eyes: 'deep-pearl', crest: 'coral-frills', mark: 'gill-slits' } },
  { id: 'aln-07', category: 'alien-species', name: 'Vorgath Obsidian', designation: 'XENO-07 HORNED NOMAD', tags: ['horned', 'obsidian', 'ember'], bio: 'Volcanic-world wanderer with sweeping thermal-dissipating horns.', pal: ['#1c090b', '#4d141c', '#63414a', '#ff6b4a', '#ffcb6b'], v: { species: 'horned', eyes: 'ember-slits', crest: 'swept-horns', mark: 'ash-marks' } },
  { id: 'aln-08', category: 'alien-species', name: 'Sylphira Bloom', designation: 'XENO-08 FLORA BOTANIST', tags: ['plant', 'emerald', 'petals'], bio: 'Photosynthetic traveller crowned in luminous star-petals.', pal: ['#051d13', '#0e4f32', '#39b879', '#a6ff78', '#20efad'], v: { species: 'botanical', eyes: 'amber-dews', crest: 'petal-halo', mark: 'vine-veins' } },
  { id: 'aln-09', category: 'alien-species', name: 'Elo-Varn', designation: 'XENO-09 GREY CARTOGRAPHER', tags: ['silver', 'starfarer', 'minimal'], bio: 'Quiet silver-skinned observer cataloguing Earth jazz broadcasts.', pal: ['#09111c', '#1c2f47', '#9bb2c7', '#43c9e9', '#e2f5ff'], v: { species: 'elongated', eyes: 'vast-cosmos', crest: 'smooth-ridge', mark: 'temple-glow' } },
  { id: 'aln-10', category: 'alien-species', name: 'Kraxus Deep', designation: 'XENO-10 ABYSSAL LISTENER', tags: ['angler', 'biolum', 'deep'], bio: 'Uses a glowing cranial lure to tune resonant low-frequency waves.', pal: ['#040d1f', '#0d2654', '#2e598c', '#20efad', '#72f7ff'], v: { species: 'abyssal', eyes: 'pinpoint-cyan', crest: 'lure-filament', mark: 'gill-slits' } },
  { id: 'aln-11', category: 'alien-species', name: 'Tala-Mir', designation: 'XENO-11 AURORA FELINE', tags: ['feline', 'ears', 'golden'], bio: 'Acute-eared acoustic tracker from a savanna exoplanet.', pal: ['#191207', '#453011', '#d49d57', '#20efad', '#ffe099'], v: { species: 'feline', eyes: 'vertical-emerald', crest: 'tufted-ears', mark: 'cheek-stripes' } },
  { id: 'aln-12', category: 'alien-species', name: 'Quorix Shell', designation: 'XENO-12 CARAPACE ENGINEER', tags: ['armoured', 'turtle', 'teal'], bio: 'Plated orbital shipwright built to withstand extreme vacuum pressure.', pal: ['#071819', '#134245', '#4f8580', '#ffbe55', '#43c9e9'], v: { species: 'carapace', eyes: 'wide-amber', crest: 'ridge-plates', mark: 'hex-scales' } },
  { id: 'aln-13', category: 'alien-species', name: 'Lumina Vex', designation: 'XENO-13 MOTH NAVIGATOR', tags: ['moth', 'feathered', 'night'], bio: 'Nocturnal navigator drawn to bright metropolitan night broadcasts.', pal: ['#120a1f', '#341c57', '#b7a6db', '#ff85d0', '#ffe380'], v: { species: 'moth', eyes: 'luminous-oval', crest: 'plume-antennae', mark: 'bio-dots' } },
  { id: 'aln-14', category: 'alien-species', name: 'Drak-Sol', designation: 'XENO-14 SAURIAN ENVOY', tags: ['reptilian', 'crest', 'emerald'], bio: 'Crested diplomatic courier representing outer-rim trade stations.', pal: ['#081a0f', '#174729', '#3d9960', '#ffd166', '#20efad'], v: { species: 'saurian', eyes: 'keen-gold', crest: 'dorsal-fins', mark: 'hex-scales' } },
  { id: 'aln-15', category: 'alien-species', name: 'Velora Echo', designation: 'XENO-15 ACOUSTIC AMPHIBIAN', tags: ['amphibian', 'sonar', 'indigo'], bio: 'Twin-frilled resonator capable of mimicking any global station chime.', pal: ['#081026', '#1b2b63', '#5a7de0', '#20efad', '#9eeeff'], v: { species: 'frilled', eyes: 'vast-cosmos', crest: 'sonar-frills', mark: 'bio-dots' } },

  // ==================== 4. ANDROIDS & ROBOTS (15) ====================
  { id: 'rob-01', category: 'androids-and-robots', name: 'Aegis-07', designation: 'UNIT-01 CYCLOPS SENTINEL', tags: ['cyclops', 'optic', 'titanium'], bio: 'Single-lens precision optical droid built for telemetry tracking.', pal: ['#08131d', '#163147', '#b4c6d4', '#20efad', '#43c9e9'], v: { chassis: 'dome-bot', face: 'cyclops-lens', top: 'fin-ant', jaw: 'vent-slits' } },
  { id: 'rob-02', category: 'androids-and-robots', name: 'Seraphina-AI', designation: 'UNIT-02 PORCELAIN SYNTH', tags: ['humanoid', 'porcelain', 'gold'], bio: 'Refined diplomatic android crafted from ivory-ceramic plates.', pal: ['#0c1220', '#202e4d', '#e5ecf2', '#43c9e9', '#ffd166'], v: { chassis: 'humanoid-sleek', face: 'twin-glow-eyes', top: 'crown-seam', jaw: 'seam-chin' } },
  { id: 'rob-03', category: 'androids-and-robots', name: 'Volt-99', designation: 'UNIT-03 RELAY DROID', tags: ['antenna', 'yellow', 'industrial'], bio: 'Rugged yellow-alloy orbital relay technician with twin masts.', pal: ['#191406', '#45360e', '#e8b93c', '#43c9e9', '#20efad'], v: { chassis: 'box-chamfer', face: 'led-visor', top: 'twin-masts', jaw: 'grille-heavy' } },
  { id: 'rob-04', category: 'androids-and-robots', name: 'Echo-CRT', designation: 'UNIT-04 RETRO MONITOR', tags: ['retro', 'screen', 'waveform'], bio: 'Beloved broadcast-booth droid displaying live audio waveforms on its face.', pal: ['#061918', '#0f423e', '#9fb5b8', '#20efad', '#62f5ff'], v: { chassis: 'crt-head', face: 'waveform-screen', top: 'rabbit-ears', jaw: 'speaker-base' } },
  { id: 'rob-05', category: 'androids-and-robots', name: 'Kestrel-X4', designation: 'UNIT-05 TRI-PRISM CORE', tags: ['triangular', 'stealth', 'cyan'], bio: 'Angular stealth-recon unit with magnetic floating head modules.', pal: ['#070d1c', '#16254a', '#394b6b', '#43c9e9', '#73f7ff'], v: { chassis: 'prism-head', face: 'tri-optic', top: 'halo-float', jaw: 'floating-chin' } },
  { id: 'rob-06', category: 'androids-and-robots', name: 'Atlas-Heavy', designation: 'UNIT-06 CARGO MECH', tags: ['heavy', 'armoured', 'orange'], bio: 'Industrial docking-bay titan reinforced for zero-g cargo transfer.', pal: ['#1a0d08', '#472113', '#7f8b96', '#ff8c42', '#ffd166'], v: { chassis: 'bulky-visor', face: 'slit-scanner', top: 'warning-light', jaw: 'grille-heavy' } },
  { id: 'rob-07', category: 'androids-and-robots', name: 'Nyx-Cyber', designation: 'UNIT-07 CARBON SYNTH', tags: ['obsidian', 'neon', 'cyber'], bio: 'Dark-carbon intelligence chassis with emerald neural-mesh lighting.', pal: ['#070c12', '#12222e', '#263642', '#20efad', '#43c9e9'], v: { chassis: 'humanoid-sleek', face: 'cyber-visor', top: 'side-fins', jaw: 'seam-chin' } },
  { id: 'rob-08', category: 'androids-and-robots', name: 'Orbis-360', designation: 'UNIT-08 GYRO SPHERE', tags: ['sphere', 'gyro', 'floating'], bio: 'Omnidirectional floating sphere droid orbiting observation decks.', pal: ['#091224', '#1b305c', '#ccd9e8', '#43c9e9', '#20efad'], v: { chassis: 'gyro-sphere', face: 'aperture-eye', top: 'orbit-ring', jaw: 'none' } },
  { id: 'rob-09', category: 'androids-and-robots', name: 'Brass-Astrolabe', designation: 'UNIT-09 CLOCKWORK MECH', tags: ['brass', 'gold', 'vintage'], bio: 'Precision brass-titanium navigational automaton with golden optics.', pal: ['#191208', '#453015', '#c99c55', '#ffe17d', '#43c9e9'], v: { chassis: 'dome-bot', face: 'twin-lens-brass', top: 'radar-dish', jaw: 'vent-slits' } },
  { id: 'rob-10', category: 'androids-and-robots', name: 'Pulse-Matrix', designation: 'UNIT-10 HOLO-MATRIX', tags: ['matrix', 'dots', 'violet'], bio: 'Expressive LED-matrix face android tuned for multi-language broadcasts.', pal: ['#120924', '#2e1859', '#4a436e', '#c07bff', '#43c9e9'], v: { chassis: 'rounded-pod', face: 'dot-matrix', top: 'twin-masts', jaw: 'speaker-base' } },
  { id: 'rob-11', category: 'androids-and-robots', name: 'Radar-7', designation: 'UNIT-11 DISH SCANNER', tags: ['dish', 'radar', 'white'], bio: 'Parabolic-crowned listening unit dedicated to weak shortwave relays.', pal: ['#071620', '#133b52', '#dde8ef', '#20efad', '#43c9e9'], v: { chassis: 'box-chamfer', face: 'cyclops-lens', top: 'radar-dish', jaw: 'vent-slits' } },
  { id: 'rob-12', category: 'androids-and-robots', name: 'Valkyrie-09', designation: 'UNIT-12 WINGED ANDROID', tags: ['crimson', 'winged', 'sleek'], bio: 'Aerodynamic atmospheric-entry android with swept crest fins.', pal: ['#1b0811', '#4a142c', '#d1c2cb', '#ff5983', '#ffd166'], v: { chassis: 'humanoid-sleek', face: 'cyber-visor', top: 'wing-ears', jaw: 'seam-chin' } },
  { id: 'rob-13', category: 'androids-and-robots', name: 'Hex-Guard', designation: 'UNIT-13 HEX SENTINEL', tags: ['hexagon', 'emerald', 'shield'], bio: 'Cyber-security guardian automaton built for Guardian Protocol audits.', pal: ['#041914', '#0b4235', '#2a4a45', '#20efad', '#7affd4'], v: { chassis: 'hex-head', face: 'led-visor', top: 'crown-seam', jaw: 'floating-chin' } },
  { id: 'rob-14', category: 'androids-and-robots', name: 'Lumen-Pod', designation: 'UNIT-14 FLOATING COMPANION', tags: ['cute', 'companion', 'cyan'], bio: 'Cheerful cabin companion bot that logs favourite radio frequencies.', pal: ['#061624', '#123e5e', '#e6f3fa', '#43c9e9', '#20efad'], v: { chassis: 'rounded-pod', face: 'happy-optics', top: 'halo-float', jaw: 'none' } },
  { id: 'rob-15', category: 'androids-and-robots', name: 'Titan-Core', designation: 'UNIT-15 REACTOR UNIT', tags: ['cobalt', 'heavy', 'reactor'], bio: 'Deep-space power-core maintenance android with triple optic sensors.', pal: ['#081020', '#182d54', '#5c7291', '#5ce1e6', '#ff9f43'], v: { chassis: 'bulky-visor', face: 'tri-optic', top: 'fin-ant', jaw: 'grille-heavy' } },

  // ==================== 5. GALACTIC PILOTS (10) ====================
  { id: 'plt-01', category: 'galactic-pilots', name: 'Ace Meridian', designation: 'WING-01 INTERCEPTOR', tags: ['fighter', 'stripe', 'amber'], bio: 'Supersonic atmospheric interceptor pilot with dual-chevron helmet.', pal: ['#170e07', '#422510', '#d8dee4', '#ffae3b', '#43c9e9'], v: { helm: 'aero-stripe', visor: 'amber-hud', mask: 'o2-hose', collar: 'flight-jacket' } },
  { id: 'plt-02', category: 'galactic-pilots', name: 'Nova Sterling', designation: 'WING-02 ORBITAL SHUTTLE', tags: ['shuttle', 'cyan', 'clean'], bio: 'Precision orbital docking pilot guiding vessels to SONORA-01.', pal: ['#061524', '#123b5e', '#e3edf5', '#43c9e9', '#20efad'], v: { helm: 'shuttle-sleek', visor: 'cyan-wrap', mask: 'mic-boom', collar: 'white-flight' } },
  { id: 'plt-03', category: 'galactic-pilots', name: 'Jett Kuroda', designation: 'WING-03 NIGHT RUNNER', tags: ['stealth', 'emerald', 'visor'], bio: 'Flies low-signature night courier skiffs across dark-side relays.', pal: ['#061414', '#103636', '#283842', '#20efad', '#43c9e9'], v: { helm: 'stealth-fin', visor: 'emerald-tact', mask: 'o2-hose', collar: 'dark-flight' } },
  { id: 'plt-04', category: 'galactic-pilots', name: 'Cassia Vane', designation: 'WING-04 SOLAR RACER', tags: ['crimson', 'racer', 'speed'], bio: 'Solar-sail regatta champion navigating inner-system wind streams.', pal: ['#1c080f', '#521528', '#e8d7dd', '#ff5978', '#ffd166'], v: { helm: 'racer-swept', visor: 'gold-hud', mask: 'chin-aero', collar: 'red-trim' } },
  { id: 'plt-05', category: 'galactic-pilots', name: 'Dante Reyes', designation: 'WING-05 FREIGHT CAPTAIN', tags: ['freighter', 'rugged', 'comms'], bio: 'Veteran outer-belt cargo pilot who never flies without late-night blues.', pal: ['#141009', '#382c16', '#9e8868', '#f5b95b', '#20efad'], v: { helm: 'open-comms', visor: 'flip-tint', mask: 'mic-boom', collar: 'flight-jacket' } },
  { id: 'plt-06', category: 'galactic-pilots', name: 'Vega Lind', designation: 'WING-06 STRATOSPHERE', tags: ['high altitude', 'cobalt', 'mask'], bio: 'Tests sub-orbital hypersonic gliders at the edge of space.', pal: ['#081226', '#193266', '#c5d7f0', '#5be8ff', '#a8c6ff'], v: { helm: 'shuttle-sleek', visor: 'cobalt-mirror', mask: 'o2-hose', collar: 'white-flight' } },
  { id: 'plt-07', category: 'galactic-pilots', name: 'Rico Castellanos', designation: 'WING-07 ASTEROID SLALOM', tags: ['belt', 'emerald', 'agile'], bio: 'Threads dense main-belt debris fields on micro-thruster vectors.', pal: ['#061a12', '#124732', '#507065', '#20efad', '#ffd166'], v: { helm: 'aero-stripe', visor: 'emerald-tact', mask: 'chin-aero', collar: 'dark-flight' } },
  { id: 'plt-08', category: 'galactic-pilots', name: 'Selene Cho', designation: 'WING-08 LUNAR FERRY', tags: ['lunar', 'violet', 'smooth'], bio: 'Pilots daily Earth-Moon transit shuttles with clockwork precision.', pal: ['#100a24', '#2c1b61', '#d8d2ed', '#b48cff', '#43c9e9'], v: { helm: 'racer-swept', visor: 'cyan-wrap', mask: 'mic-boom', collar: 'white-flight' } },
  { id: 'plt-09', category: 'galactic-pilots', name: 'Hector Blaze', designation: 'WING-09 RE-ENTRY ACE', tags: ['plasma', 'orange', 'shielded'], bio: 'Specialises in fiery atmospheric skip-reentries and precision landings.', pal: ['#1d0c06', '#542210', '#c7b8ad', '#ff7b39', '#ffe07d'], v: { helm: 'stealth-fin', visor: 'amber-hud', mask: 'o2-hose', collar: 'red-trim' } },
  { id: 'plt-10', category: 'galactic-pilots', name: 'Iris Beaumont', designation: 'WING-10 SKY CARTOGRAPHER', tags: ['cloud', 'teal', 'recon'], bio: 'Charts planetary jet streams from ultra-long-endurance solar aircraft.', pal: ['#051921', '#104457', '#d1e8ed', '#39f0d1', '#6ce4ff'], v: { helm: 'open-comms', visor: 'cyan-wrap', mask: 'mic-boom', collar: 'dark-flight' } },

  // ==================== 6. COSMIC BEINGS (10) ====================
  { id: 'cos-01', category: 'cosmic-beings', name: 'Helios Prime', designation: 'ASTRAL-01 SOLAR CORONA', tags: ['sun', 'corona', 'gold'], bio: 'Radiant plasma entity forged in the outer loops of a yellow star.', pal: ['#1f0d04', '#5c2509', '#ff9933', '#ffe478', '#fff5cc'], v: { form: 'solar-flare', aura: 'corona-rays', core: 'sun-eyes' } },
  { id: 'cos-02', category: 'cosmic-beings', name: 'Nebula Seraph', designation: 'ASTRAL-02 STAR NURSERY', tags: ['nebula', 'violet', 'cyan'], bio: 'Luminous star-cloud silhouette shimmering with newborn starlight.', pal: ['#0f0724', '#331466', '#a855f7', '#43c9e9', '#ff85d0'], v: { form: 'nebula-veil', aura: 'star-halo', core: 'starlight-eyes' } },
  { id: 'cos-03', category: 'cosmic-beings', name: 'Kronos Ring', designation: 'ASTRAL-03 RINGED CELESTIAL', tags: ['saturn', 'rings', 'gold'], bio: 'Planetary-ringed guardian orbiting the silent outer reaches.', pal: ['#0d1221', '#223154', '#d9c296', '#43c9e9', '#ffe5a3'], v: { form: 'ringed-orb', aura: 'tilted-rings', core: 'band-glow' } },
  { id: 'cos-04', category: 'cosmic-beings', name: 'Astraea Lines', designation: 'ASTRAL-04 CONSTELLATION', tags: ['stars', 'geometry', 'indigo'], bio: 'Living star-chart whose visage connects ancient navigational stars.', pal: ['#050b1f', '#122659', '#3b64b8', '#73f7ff', '#ffffff'], v: { form: 'constellation', aura: 'astrolabe-rings', core: 'star-nodes' } },
  { id: 'cos-05', category: 'cosmic-beings', name: 'Pulsar-V', designation: 'ASTRAL-05 NEUTRON BEAT', tags: ['pulsar', 'beams', 'electric'], bio: 'Rhythmic celestial being pulsing at exact millisecond radio intervals.', pal: ['#041421', '#0b3859', '#2095d6', '#20efad', '#a8ffff'], v: { form: 'pulsar-core', aura: 'polar-jets', core: 'beam-eyes' } },
  { id: 'cos-06', category: 'cosmic-beings', name: 'Borealis', designation: 'ASTRAL-06 AURORA VEIL', tags: ['aurora', 'emerald', 'ribbon'], bio: 'Magnetospheric spirit woven from emerald and cyan polar ribbons.', pal: ['#031917', '#0a4a42', '#20efad', '#43c9e9', '#a6ffea'], v: { form: 'aurora-form', aura: 'ribbon-wave', core: 'starlight-eyes' } },
  { id: 'cos-07', category: 'cosmic-beings', name: 'Umbra Eclipse', designation: 'ASTRAL-07 TOTALITY CROWN', tags: ['eclipse', 'dark', 'gold rim'], bio: 'Born in the fleeting diamond-ring silence of a total solar eclipse.', pal: ['#080912', '#1b1d33', '#10121f', '#ffd166', '#ff8c42'], v: { form: 'eclipse-disc', aura: 'diamond-ring', core: 'crescent-glow' } },
  { id: 'cos-08', category: 'cosmic-beings', name: 'Halley Drift', designation: 'ASTRAL-08 COMET LUMINARY', tags: ['comet', 'ice', 'tail'], bio: 'Icy nomadic luminary trailing ionized cyan stardust across centuries.', pal: ['#051324', '#10345c', '#63c5f0', '#b5f8ff', '#20efad'], v: { form: 'comet-head', aura: 'swept-tail', core: 'starlight-eyes' } },
  { id: 'cos-09', category: 'cosmic-beings', name: 'Aether Prism', designation: 'ASTRAL-09 SPECTRUM HARMONIC', tags: ['prism', 'rainbow', 'crystal'], bio: 'Splits cosmic radio wavelengths into visible harmonic bands.', pal: ['#0c0a21', '#211c54', '#5852a8', '#20efad', '#ff7eb6'], v: { form: 'prism-astral', aura: 'spectrum-arcs', core: 'star-nodes' } },
  { id: 'cos-10', category: 'cosmic-beings', name: 'Void-Gold', designation: 'ASTRAL-10 DARK MATTER WEAVER', tags: ['dark matter', 'gold', 'filament'], bio: 'Sculpted from dark-matter filaments illuminated by gilded gravity threads.', pal: ['#08080f', '#1a1829', '#1f1c2e', '#f5c451', '#43c9e9'], v: { form: 'nebula-veil', aura: 'astrolabe-rings', core: 'sun-eyes' } },

  // ==================== 7. SPACE COMMANDERS (10) ====================
  { id: 'cmd-01', category: 'space-commanders', name: 'Admiral Vance-Kerr', designation: 'CMD-01 FLEET ADMIRAL', tags: ['admiral', 'cap', 'gold'], bio: 'Commands deep-space orbital traffic from the flagship bridge.', pal: ['#071121', '#142b52', '#1d3557', '#f5c451', '#43c9e9'], v: { hat: 'admiral-cap', visor: 'tactical-eye', uniform: 'gold-epaulettes', rank: 4 } },
  { id: 'cmd-02', category: 'space-commanders', name: 'Commander Lin Zhao', designation: 'CMD-02 ORBITAL DIRECTOR', tags: ['director', 'emerald', 'collar'], bio: 'Oversees global satellite constellation health and signal routing.', pal: ['#051717', '#0e3d3d', '#18363b', '#20efad', '#d7f7f0'], v: { hat: 'high-collar', visor: 'holo-glasses', uniform: 'emerald-trim', rank: 3 } },
  { id: 'cmd-03', category: 'space-commanders', name: 'Captain Helena Rostova', designation: 'CMD-03 BRIDGE CAPTAIN', tags: ['captain', 'white', 'formal'], bio: 'Leads scientific survey expeditions into the outer solar system.', pal: ['#0a1320', '#1c3452', '#dce5ee', '#43c9e9', '#ffd166'], v: { hat: 'dress-cap', visor: 'earpiece', uniform: 'white-dress', rank: 4 } },
  { id: 'cmd-04', category: 'space-commanders', name: 'Marshal Osei Boateng', designation: 'CMD-04 GUARDIAN CHIEF', tags: ['marshal', 'shield', 'cobalt'], bio: 'Architect of orbital safety corridors and comms security doctrine.', pal: ['#081024', '#182c5c', '#20365e', '#43c9e9', '#20efad'], v: { hat: 'beret-crest', visor: 'tactical-eye', uniform: 'gold-epaulettes', rank: 4 } },
  { id: 'cmd-05', category: 'space-commanders', name: 'Commodore Astrid Holm', designation: 'CMD-05 POLAR FLEET', tags: ['commodore', 'silver', 'cape'], bio: 'Directs polar-orbit observation arrays under ceremonial mantle.', pal: ['#09141f', '#1b3852', '#4c6780', '#73f2ff', '#eef9ff'], v: { hat: 'high-collar', visor: 'none', uniform: 'cape-clasp', rank: 3 } },
  { id: 'cmd-06', category: 'space-commanders', name: 'General Samir Patel', designation: 'CMD-06 DEEP RELAY', tags: ['crimson', 'medals', 'senior'], bio: 'Established the first trans-lunar emergency radio beacon network.', pal: ['#190910', '#451629', '#3d222e', '#ffbf5e', '#ff6b8b'], v: { hat: 'admiral-cap', visor: 'earpiece', uniform: 'crimson-dress', rank: 4 } },
  { id: 'cmd-07', category: 'space-commanders', name: 'Captain Maya Delgado', designation: 'CMD-07 STATION WARDEN', tags: ['warden', 'teal', 'visor'], bio: 'Keeps SONORA-01 observation decks calibrated and welcoming.', pal: ['#05181d', '#10414d', '#1e424a', '#20efad', '#43c9e9'], v: { hat: 'dress-cap', visor: 'holo-glasses', uniform: 'emerald-trim', rank: 3 } },
  { id: 'cmd-08', category: 'space-commanders', name: 'Legate Viktor Novak', designation: 'CMD-08 ASTRO-TACTICIAN', tags: ['obsidian', 'gold', 'stern'], bio: 'Calculates multi-body slingshot trajectories for probe fleets.', pal: ['#0b0d14', '#1f2536', '#282f42', '#f5c451', '#7dd3fc'], v: { hat: 'high-collar', visor: 'tactical-eye', uniform: 'cape-clasp', rank: 4 } },
  { id: 'cmd-09', category: 'space-commanders', name: 'Commander Mei-Ling Wu', designation: 'CMD-09 SOLAR WATCH', tags: ['violet', 'ceremonial', 'comms'], bio: 'Coordinates solar-weather alerts for planetary radio operators.', pal: ['#110a24', '#2e1b5c', '#3c2a63', '#c09bff', '#43c9e9'], v: { hat: 'beret-crest', visor: 'holo-glasses', uniform: 'white-dress', rank: 3 } },
  { id: 'cmd-10', category: 'space-commanders', name: 'Captain Rafael Costa', designation: 'CMD-10 HORIZON LEAD', tags: ['navy', 'gold', 'explorer'], bio: 'Veteran captain of the first circumnavigational orbital radio survey.', pal: ['#07121f', '#132f4f', '#1c3b5c', '#ffd166', '#20efad'], v: { hat: 'admiral-cap', visor: 'earpiece', uniform: 'gold-epaulettes', rank: 3 } },

  // ==================== 8. MYSTERIOUS ENTITIES (10) ====================
  { id: 'mys-01', category: 'mysterious-entities', name: 'The Signal Keeper', designation: 'ENIGMA-01 OBSIDIAN COWL', tags: ['hood', 'shadow', 'emerald'], bio: 'A hooded watcher glimpsed only between distant shortwave sweeps.', pal: ['#050a10', '#0e2229', '#122029', '#20efad', '#43c9e9'], v: { silhouette: 'deep-cowl', mask: 'twin-eyes', motif: 'signal-rings' } },
  { id: 'mys-02', category: 'mysterious-entities', name: 'Facet Zero', designation: 'ENIGMA-02 MIRROR MASK', tags: ['mask', 'geometric', 'silver'], bio: 'Wears a floating geometric mirror reflecting the listener’s horizon.', pal: ['#0a0d17', '#1c243d', '#8e9eb8', '#43c9e9', '#eef7ff'], v: { silhouette: 'cloaked', mask: 'poly-mask', motif: 'floating-shards' } },
  { id: 'mys-03', category: 'mysterious-entities', name: 'Cipher-404', designation: 'ENIGMA-03 WAVE PHANTOM', tags: ['waveform', 'phantom', 'cyan'], bio: 'Manifests as an oscillating frequency wave beneath a dark hood.', pal: ['#04101a', '#0c2b42', '#102436', '#43c9e9', '#20efad'], v: { silhouette: 'deep-cowl', mask: 'wave-face', motif: 'orbit-halo' } },
  { id: 'mys-04', category: 'mysterious-entities', name: 'Monolith Whisper', designation: 'ENIGMA-04 RUNED SLAB', tags: ['monolith', 'gold', 'ancient'], bio: 'An obsidian silhouette inscribed with luminous orbital glyphs.', pal: ['#09080f', '#1c192e', '#1a1a26', '#f5c451', '#ff9944'], v: { silhouette: 'monolith', mask: 'rune-slit', motif: 'orbit-halo' } },
  { id: 'mys-05', category: 'mysterious-entities', name: 'Vesper Veil', designation: 'ENIGMA-05 STARLIGHT CLOAK', tags: ['cloak', 'violet', 'stars'], bio: 'Draped in a cloak stitched from deep-field midnight skies.', pal: ['#0e071c', '#29144f', '#1c1233', '#c88cff', '#43c9e9'], v: { silhouette: 'cloaked', mask: 'star-veil', motif: 'signal-rings' } },
  { id: 'mys-06', category: 'mysterious-entities', name: 'Eclipse Watcher', designation: 'ENIGMA-06 RINGED MASK', tags: ['eclipse', 'crimson', 'masked'], bio: 'Observes planetary transitions from the umbra of Earth’s shadow.', pal: ['#14070c', '#3b1222', '#211018', '#ff5d7d', '#ffd166'], v: { silhouette: 'deep-cowl', mask: 'eclipse-mask', motif: 'orbit-halo' } },
  { id: 'mys-07', category: 'mysterious-entities', name: 'Null Meridian', designation: 'ENIGMA-07 SHATTERED PRISM', tags: ['shattered', 'teal', 'abstract'], bio: 'Suspended crystalline fragments orbiting a silent emerald core.', pal: ['#041517', '#0c383d', '#1c4045', '#20efad', '#7cf7ff'], v: { silhouette: 'shattered', mask: 'core-eye', motif: 'floating-shards' } },
  { id: 'mys-08', category: 'mysterious-entities', name: 'Nocturne-IX', designation: 'ENIGMA-08 LATE-NIGHT ECHO', tags: ['night', 'indigo', 'hooded'], bio: 'Known to appear on receivers tuned past midnight over open ocean.', pal: ['#060a1c', '#131f4d', '#121b38', '#68b8ff', '#20efad'], v: { silhouette: 'cloaked', mask: 'twin-eyes', motif: 'signal-rings' } },
  { id: 'mys-09', category: 'mysterious-entities', name: 'Keystone Oracle', designation: 'ENIGMA-09 TRI-MASK', tags: ['oracle', 'amber', 'tri'], bio: 'A tri-slit ceremonial mask tuned to harmonic prime frequencies.', pal: ['#140e06', '#3b2810', '#2b2014', '#ffbe55', '#43c9e9'], v: { silhouette: 'monolith', mask: 'poly-mask', motif: 'floating-shards' } },
  { id: 'mys-10', category: 'mysterious-entities', name: 'Sovereign Static', designation: 'ENIGMA-10 VOID CROWN', tags: ['crown', 'cyan', 'mysterious'], bio: 'Crowned in orbiting frequency arcs, neither human nor machine.', pal: ['#070b14', '#162138', '#151f30', '#43c9e9', '#a8ffea'], v: { silhouette: 'shattered', mask: 'wave-face', motif: 'orbit-halo' } },
]

const CATEGORY_LABELS = {
  astronauts: 'Astronauts',
  'space-explorers': 'Space Explorers',
  'alien-species': 'Alien Species',
  'androids-and-robots': 'Androids and Robots',
  'galactic-pilots': 'Galactic Pilots',
  'cosmic-beings': 'Cosmic Beings',
  'space-commanders': 'Space Commanders',
  'mysterious-entities': 'Mysterious Entities',
}

function hashSeed(str) {
  let h = 2166136261
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}

function makeRng(seedStr) {
  let s = hashSeed(seedStr) || 1
  return () => {
    s = (Math.imul(1664525, s) + 1013904223) >>> 0
    return s / 4294967296
  }
}

function renderStars(id, accent) {
  const rand = makeRng(id)
  let out = ''
  for (let i = 0; i < 18; i++) {
    const x = (12 + rand() * 232).toFixed(1)
    const y = (10 + rand() * 190).toFixed(1)
    const r = (0.6 + rand() * 1.4).toFixed(2)
    const o = (0.25 + rand() * 0.65).toFixed(2)
    const fill = i % 5 === 0 ? accent : '#e9f7ff'
    out += `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" opacity="${o}"/>`
  }
  return out
}

function renderBackdrop(spec) {
  const [bg0, bg1, , acc1, acc2] = spec.pal
  const rand = makeRng(spec.id + '-bg')
  const cx = (90 + rand() * 76).toFixed(0)
  const cy = (70 + rand() * 70).toFixed(0)
  return `
  <defs>
    <radialGradient id="bg" cx="${cx}%" cy="${cy}%" r="85%">
      <stop offset="0%" stop-color="${bg1}"/>
      <stop offset="100%" stop-color="${bg0}"/>
    </radialGradient>
    <radialGradient id="halo" cx="50%" cy="46%" r="48%">
      <stop offset="0%" stop-color="${acc1}" stop-opacity="0.34"/>
      <stop offset="65%" stop-color="${acc2}" stop-opacity="0.08"/>
      <stop offset="100%" stop-color="${bg0}" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="rim" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${acc1}" stop-opacity="0.75"/>
      <stop offset="50%" stop-color="${acc2}" stop-opacity="0.25"/>
      <stop offset="100%" stop-color="${acc1}" stop-opacity="0.6"/>
    </linearGradient>
    <linearGradient id="visorG" x1="15%" y1="10%" x2="85%" y2="90%">
      <stop offset="0%" stop-color="${acc2}"/>
      <stop offset="55%" stop-color="${acc1}"/>
      <stop offset="100%" stop-color="${bg0}"/>
    </linearGradient>
    <linearGradient id="bodyG" x1="20%" y1="0%" x2="80%" y2="100%">
      <stop offset="0%" stop-color="${spec.pal[2]}"/>
      <stop offset="100%" stop-color="${bg1}"/>
    </linearGradient>
  </defs>
  <rect width="256" height="256" rx="28" fill="url(#bg)"/>
  <circle cx="128" cy="122" r="106" fill="url(#halo)"/>
  ${renderStars(spec.id, acc1)}
  <circle cx="128" cy="128" r="112" fill="none" stroke="${acc1}" stroke-opacity="0.16" stroke-width="1" stroke-dasharray="4 7"/>
  `
}

function renderAstronaut(spec) {
  const [bg0, bg1, primary, acc1, acc2] = spec.pal
  const { helmet, visor, extra, suit, hud } = spec.v

  let shoulders = `<path d="M40 256 C46 196 80 176 128 176 C176 176 210 196 216 256 Z" fill="url(#bodyG)" stroke="${acc1}" stroke-opacity="0.45" stroke-width="2"/>`
  if (suit === 'heavy-plate') {
    shoulders = `<path d="M32 256 L48 192 L88 176 L168 176 L208 192 L224 256 Z" fill="url(#bodyG)" stroke="${acc1}" stroke-width="2.2"/><path d="M74 186 L92 256 M182 186 L164 256" stroke="${bg0}" stroke-width="4" opacity="0.5"/>`
  } else if (suit === 'rescue-harness') {
    shoulders += `<path d="M84 182 L94 256 M172 182 L162 256" stroke="${acc2}" stroke-width="6"/><rect x="108" y="208" width="40" height="22" rx="5" fill="${bg0}" stroke="${acc1}" stroke-width="1.8"/>`
  } else if (suit === 'ribbed-eva') {
    shoulders += `<path d="M76 204 Q128 216 180 204 M70 222 Q128 234 186 222" fill="none" stroke="${bg0}" stroke-width="3" opacity="0.4"/>`
  }
  const collar = `<ellipse cx="128" cy="180" rx="50" ry="13" fill="${bg1}" stroke="${acc1}" stroke-width="2.5"/><ellipse cx="128" cy="179" rx="41" ry="8" fill="${bg0}"/>`

  let helmPath = `<circle cx="128" cy="116" r="64" fill="url(#bodyG)" stroke="${acc2}" stroke-opacity="0.55" stroke-width="2.2"/>`
  if (helmet === 'angular') {
    helmPath = `<path d="M68 134 L72 78 L104 52 L152 52 L184 78 L188 134 L164 176 L92 176 Z" fill="url(#bodyG)" stroke="${acc1}" stroke-width="2.2"/>`
  } else if (helmet === 'bubble-tall') {
    helmPath = `<ellipse cx="128" cy="114" rx="58" ry="68" fill="url(#bodyG)" stroke="${acc2}" stroke-width="2.2"/>`
  } else if (helmet === 'reinforced' || helmet === 'bulky-cage') {
    helmPath = `<rect x="64" y="54" width="128" height="122" rx="40" fill="url(#bodyG)" stroke="${acc1}" stroke-width="2.6"/><path d="M64 114 H192" stroke="${bg0}" stroke-width="3" opacity="0.45"/>`
  } else if (helmet === 'carbon-hex') {
    helmPath = `<polygon points="128,48 184,78 184,148 128,178 72,148 72,78" fill="url(#bodyG)" stroke="${acc1}" stroke-width="2.4"/>`
  } else if (helmet === 'clear-bio') {
    helmPath = `<circle cx="128" cy="116" r="65" fill="${acc1}" fill-opacity="0.14" stroke="${acc2}" stroke-width="2.4"/>`
  } else if (helmet === 'teardrop') {
    helmPath = `<path d="M128 46 C174 46 190 92 184 136 C178 166 154 178 128 178 C102 178 78 166 72 136 C66 92 82 46 128 46 Z" fill="url(#bodyG)" stroke="${acc1}" stroke-width="2.2"/>`
  } else if (helmet === 'welder-hood') {
    helmPath = `<path d="M66 102 C66 64 94 50 128 50 C162 50 190 64 190 102 L182 164 L128 180 L74 164 Z" fill="url(#bodyG)" stroke="${acc1}" stroke-width="2.4"/>`
  }

  let visorSvg = `<path d="M78 112 C78 82 100 72 128 72 C156 72 178 82 178 112 C178 144 156 156 128 156 C100 156 78 144 78 112 Z" fill="url(#visorG)" stroke="${acc2}" stroke-width="2"/>`
  if (visor === 'split-hex') {
    visorSvg = `<polygon points="84,96 128,78 172,96 166,144 128,156 90,144" fill="url(#visorG)" stroke="${acc2}" stroke-width="2"/><line x1="128" y1="82" x2="128" y2="152" stroke="${bg0}" stroke-width="2" opacity="0.5"/>`
  } else if (visor === 'narrow-shield' || visor === 'slit-amber') {
    visorSvg = `<rect x="78" y="98" width="100" height="32" rx="12" fill="url(#visorG)" stroke="${acc2}" stroke-width="2.2"/>`
  } else if (visor === 'tinted-chevron') {
    visorSvg = `<path d="M80 94 L128 110 L176 94 L168 142 L128 154 L88 142 Z" fill="url(#visorG)" stroke="${acc1}" stroke-width="2"/>`
  } else if (visor === 'dual-pane') {
    visorSvg = `<rect x="82" y="92" width="42" height="44" rx="10" fill="url(#visorG)" stroke="${acc2}" stroke-width="2"/><rect x="132" y="92" width="42" height="44" rx="10" fill="url(#visorG)" stroke="${acc2}" stroke-width="2"/>`
  } else if (visor === 'face-visible-1') {
    visorSvg = `<circle cx="128" cy="118" r="38" fill="#8b6b5c"/><path d="M90 112 C92 78 164 78 166 112 C152 96 104 96 90 112 Z" fill="#182430"/><circle cx="114" cy="118" r="4" fill="#0d1820"/><circle cx="142" cy="118" r="4" fill="#0d1820"/><path d="M118 134 Q128 141 138 134" fill="none" stroke="#3c2620" stroke-width="2.5" stroke-linecap="round"/>`
  }

  let extraSvg = ''
  if (extra === 'comms-ant' || extra === 'dual-ant') {
    extraSvg += `<line x1="186" y1="96" x2="202" y2="42" stroke="${acc1}" stroke-width="3" stroke-linecap="round"/><circle cx="202" cy="40" r="4.5" fill="${acc2}"/>`
    if (extra === 'dual-ant') {
      extraSvg += `<line x1="70" y1="96" x2="54" y2="42" stroke="${acc1}" stroke-width="3" stroke-linecap="round"/><circle cx="54" cy="40" r="4.5" fill="${acc2}"/>`
    }
  } else if (extra === 'dual-lamps') {
    extraSvg += `<rect x="54" y="96" width="14" height="24" rx="4" fill="${bg1}" stroke="${acc1}" stroke-width="2"/><circle cx="61" cy="108" r="4" fill="${acc2}"/><rect x="188" y="96" width="14" height="24" rx="4" fill="${bg1}" stroke="${acc1}" stroke-width="2"/><circle cx="195" cy="108" r="4" fill="${acc2}"/>`
  } else if (extra === 'strobe-top' || extra === 'flood-bar') {
    extraSvg += `<rect x="104" y="42" width="48" height="12" rx="6" fill="${bg1}" stroke="${acc1}" stroke-width="2"/><circle cx="128" cy="48" r="4" fill="${acc2}"/>`
  } else if (extra === 'dish-ear') {
    extraSvg += `<path d="M188 86 Q214 114 188 142" fill="none" stroke="${acc1}" stroke-width="3.5"/><circle cx="206" cy="114" r="4" fill="${acc2}"/>`
  } else if (extra === 'rad-fins') {
    extraSvg += `<path d="M128 36 L136 56 L120 56 Z" fill="${acc1}"/><path d="M56 106 L72 100 L72 128 L56 122 Z" fill="${acc1}" opacity="0.75"/><path d="M200 106 L184 100 L184 128 L200 122 Z" fill="${acc1}" opacity="0.75"/>`
  } else if (extra === 'tri-sensor') {
    extraSvg += `<circle cx="116" cy="60" r="4" fill="${acc1}"/><circle cx="128" cy="56" r="5" fill="${acc2}"/><circle cx="140" cy="60" r="4" fill="${acc1}"/>`
  }

  const glare = visor === 'face-visible-1' ? '' : `<path d="M94 92 Q114 80 144 86" fill="none" stroke="#ffffff" stroke-width="4" stroke-linecap="round" opacity="0.45"/><circle cx="152" cy="96" r="3" fill="#ffffff" opacity="0.5"/>`
  const chestBadge = `<rect x="108" y="212" width="40" height="22" rx="6" fill="${bg0}" stroke="${acc1}" stroke-width="1.6"/><circle cx="118" cy="223" r="3" fill="${acc2}"/><line x1="126" y1="220" x2="142" y2="220" stroke="${acc1}" stroke-width="2"/><line x1="126" y1="226" x2="138" y2="226" stroke="${primary}" stroke-width="2" opacity="0.7"/>`
  const hudSvg = hud === 'wave' ? `<path d="M88 134 Q102 122 114 134 T140 134 T166 134" fill="none" stroke="#ffffff" stroke-width="1.6" opacity="0.55"/>` : ''

  return `${shoulders}${collar}${extraSvg}${helmPath}${visorSvg}${glare}${hudSvg}${chestBadge}`
}

function renderExplorer(spec) {
  const [bg0, bg1, primary, acc1, acc2] = spec.pal
  const { hood, optics, mask, extra } = spec.v

  const cloak = `<path d="M34 256 C44 190 76 174 128 174 C180 174 212 190 222 256 Z" fill="url(#bodyG)" stroke="${acc1}" stroke-opacity="0.45" stroke-width="2"/>`
  let headWrap = `<path d="M62 152 C58 84 82 48 128 48 C174 48 198 84 194 152 L176 184 L80 184 Z" fill="${primary}" stroke="${acc1}" stroke-width="2"/>`
  if (hood === 'wide-brim-tech') {
    headWrap = `<ellipse cx="128" cy="78" rx="84" ry="18" fill="${primary}" stroke="${acc1}" stroke-width="2"/><path d="M76 78 C78 46 178 46 180 78 L174 156 L128 176 L82 156 Z" fill="${primary}" stroke="${acc2}" stroke-width="1.8"/>`
  } else if (hood === 'cryo-parka') {
    headWrap = `<ellipse cx="128" cy="116" rx="68" ry="70" fill="${acc2}" fill-opacity="0.22" stroke="${acc2}" stroke-width="3" stroke-dasharray="6 4"/><circle cx="128" cy="116" r="56" fill="${primary}" stroke="${acc1}" stroke-width="2"/>`
  } else if (hood === 'aero-cowl') {
    headWrap = `<path d="M128 42 L184 82 L178 158 L128 182 L78 158 L72 82 Z" fill="${primary}" stroke="${acc1}" stroke-width="2.2"/>`
  }

  const faceInner = `<ellipse cx="128" cy="122" rx="44" ry="50" fill="${bg0}" stroke="${bg1}" stroke-width="2"/>`

  let opticsSvg = ''
  if (optics === 'twin-goggles') {
    opticsSvg = `<circle cx="108" cy="110" r="16" fill="url(#visorG)" stroke="${acc2}" stroke-width="3"/><circle cx="148" cy="110" r="16" fill="url(#visorG)" stroke="${acc2}" stroke-width="3"/><line x1="124" y1="110" x2="132" y2="110" stroke="${acc1}" stroke-width="4"/><circle cx="104" cy="105" r="4" fill="#fff" opacity="0.55"/><circle cx="144" cy="105" r="4" fill="#fff" opacity="0.55"/>`
  } else if (optics === 'holo-monocle' || optics === 'astrolabe-eye') {
    opticsSvg = `<circle cx="109" cy="112" r="5" fill="${acc2}"/><circle cx="147" cy="112" r="18" fill="${acc1}" fill-opacity="0.24" stroke="${acc1}" stroke-width="2.5"/><circle cx="147" cy="112" r="10" fill="none" stroke="${acc2}" stroke-width="1.5" stroke-dasharray="3 3"/><circle cx="147" cy="112" r="4" fill="${acc2}"/>`
  } else if (optics === 'tri-lamp-brow') {
    opticsSvg = `<rect x="92" y="78" width="72" height="16" rx="8" fill="${bg1}" stroke="${acc1}" stroke-width="2"/><circle cx="106" cy="86" r="4" fill="${acc2}"/><circle cx="128" cy="86" r="5.5" fill="#fff"/><circle cx="150" cy="86" r="4" fill="${acc2}"/><rect x="92" y="102" width="72" height="22" rx="9" fill="url(#visorG)" stroke="${acc1}" stroke-width="2"/>`
  } else {
    opticsSvg = `<path d="M86 104 Q128 94 170 104 L164 128 Q128 134 92 128 Z" fill="url(#visorG)" stroke="${acc2}" stroke-width="2"/><path d="M98 110 Q128 104 158 110" fill="none" stroke="#fff" stroke-width="2.5" opacity="0.45"/>`
  }

  let maskSvg = `<path d="M96 138 L128 132 L160 138 L154 166 L128 176 L102 166 Z" fill="${bg1}" stroke="${acc1}" stroke-width="2"/><line x1="112" y1="150" x2="144" y2="150" stroke="${acc2}" stroke-width="2"/><line x1="116" y1="158" x2="140" y2="158" stroke="${acc1}" stroke-width="2"/>`
  if (mask === 'dust-wrap') {
    maskSvg = `<path d="M76 144 Q128 164 180 144 L172 192 Q128 208 84 192 Z" fill="${primary}" stroke="${acc2}" stroke-width="2"/><path d="M84 162 Q128 178 172 162" fill="none" stroke="${bg0}" stroke-width="3" opacity="0.4"/>`
  }

  let extraSvg = ''
  if (extra === 'shoulder-ant' || extra === 'lightning-rod') {
    extraSvg = `<line x1="196" y1="196" x2="210" y2="62" stroke="${acc1}" stroke-width="3"/><circle cx="210" cy="58" r="5" fill="${acc2}"/>`
  } else if (extra === 'holo-compass' || extra === 'halo-arc') {
    extraSvg = `<circle cx="196" cy="96" r="22" fill="none" stroke="${acc1}" stroke-width="1.8" stroke-dasharray="4 3"/><circle cx="196" cy="96" r="6" fill="${acc2}" opacity="0.8"/>`
  } else if (extra === 'med-beacon') {
    extraSvg = `<rect x="114" y="206" width="28" height="28" rx="6" fill="${bg0}" stroke="${acc2}" stroke-width="1.8"/><path d="M128 212 V228 M120 220 H136" stroke="${acc2}" stroke-width="3.5"/>`
  }

  return `${cloak}${headWrap}${faceInner}${opticsSvg}${maskSvg}${extraSvg}`
}

function renderAlien(spec) {
  const [bg0, bg1, primary, acc1, acc2] = spec.pal
  const { species, eyes, crest, mark } = spec.v

  const neck = `<path d="M54 256 C62 204 88 186 128 186 C168 186 194 204 202 256 Z" fill="${bg1}" stroke="${acc1}" stroke-width="2"/><path d="M106 164 L106 196 L150 196 L150 164 Z" fill="${primary}" opacity="0.85"/>`

  let crestSvg = ''
  if (crest === 'crystal-crown') {
    crestSvg = `<polygon points="128,24 144,68 112,68" fill="${acc2}" stroke="#fff" stroke-width="1.2"/><polygon points="94,38 114,76 84,82" fill="${acc1}" opacity="0.9"/><polygon points="162,38 172,82 142,76" fill="${acc1}" opacity="0.9"/>`
  } else if (crest === 'swept-horns') {
    crestSvg = `<path d="M84 88 C52 72 44 42 64 26 C64 52 76 66 96 74 Z" fill="${acc1}"/><path d="M172 88 C204 72 212 42 192 26 C192 52 180 66 160 74 Z" fill="${acc1}"/>`
  } else if (crest === 'twin-antennae' || crest === 'plume-antennae') {
    crestSvg = `<path d="M104 70 Q80 34 62 38" fill="none" stroke="${acc1}" stroke-width="3.5" stroke-linecap="round"/><circle cx="60" cy="38" r="5" fill="${acc2}"/><path d="M152 70 Q176 34 194 38" fill="none" stroke="${acc1}" stroke-width="3.5" stroke-linecap="round"/><circle cx="196" cy="38" r="5" fill="${acc2}"/>`
  } else if (crest === 'coral-frills' || crest === 'sonar-frills' || crest === 'fin-frill') {
    crestSvg = `<path d="M74 96 C40 78 36 124 68 142 Z" fill="${acc1}" opacity="0.82"/><path d="M182 96 C216 78 220 124 188 142 Z" fill="${acc1}" opacity="0.82"/><path d="M86 68 C94 38 162 38 170 68 Z" fill="${acc2}" opacity="0.5"/>`
  } else if (crest === 'petal-halo') {
    crestSvg = `<circle cx="128" cy="112" r="76" fill="none" stroke="${acc1}" stroke-width="10" stroke-dasharray="18 10" opacity="0.65"/>`
  } else if (crest === 'tufted-ears') {
    crestSvg = `<polygon points="78,96 64,38 112,68" fill="${primary}" stroke="${acc1}" stroke-width="2"/><polygon points="178,96 192,38 144,68" fill="${primary}" stroke="${acc1}" stroke-width="2"/>`
  } else if (crest === 'lure-filament') {
    crestSvg = `<path d="M128 58 Q154 22 172 44" fill="none" stroke="${acc1}" stroke-width="2.5"/><circle cx="174" cy="48" r="8" fill="${acc2}" opacity="0.9"/><circle cx="174" cy="48" r="14" fill="${acc1}" opacity="0.25"/>`
  } else if (crest === 'plume-crest' || crest === 'dorsal-fins') {
    crestSvg = `<path d="M128 24 L144 68 L128 58 L112 68 Z" fill="${acc1}"/><path d="M104 38 L118 72 L96 72 Z" fill="${acc2}" opacity="0.8"/><path d="M152 38 L160 72 L138 72 Z" fill="${acc2}" opacity="0.8"/>`
  }

  let headSvg = `<path d="M76 110 C74 68 98 52 128 52 C158 52 182 68 180 110 C178 152 152 178 128 178 C104 178 78 152 76 110 Z" fill="url(#bodyG)" stroke="${acc1}" stroke-width="2"/>`
  if (species === 'crystalline') {
    headSvg = `<polygon points="128,46 180,82 168,148 128,180 88,148 76,82" fill="url(#bodyG)" stroke="${acc2}" stroke-width="2.2"/><path d="M128 46 L128 180 M76 82 L180 82" stroke="#fff" stroke-opacity="0.2" stroke-width="1.5"/>`
  } else if (species === 'cephalopod') {
    headSvg = `<ellipse cx="128" cy="102" rx="58" ry="52" fill="url(#bodyG)" stroke="${acc1}" stroke-width="2"/><path d="M96 144 Q88 182 76 196 M114 148 Q112 186 106 202 M142 148 Q144 186 150 202 M160 144 Q168 182 180 196" fill="none" stroke="${primary}" stroke-width="9" stroke-linecap="round"/>`
  } else if (species === 'avian') {
    headSvg = `<path d="M80 112 C80 66 104 52 128 52 C152 52 176 66 176 112 L156 160 L128 178 L100 160 Z" fill="url(#bodyG)" stroke="${acc1}" stroke-width="2"/><polygon points="128,124 142,146 128,162 114,146" fill="${acc1}" stroke="${bg0}" stroke-width="1.5"/>`
  } else if (species === 'elongated') {
    headSvg = `<path d="M76 96 C74 52 100 40 128 40 C156 40 182 52 180 96 C176 140 146 178 128 178 C110 178 80 140 76 96 Z" fill="url(#bodyG)" stroke="${acc1}" stroke-width="2"/>`
  }

  let eyesSvg = `<ellipse cx="106" cy="112" rx="12" ry="8" transform="rotate(14 106 112)" fill="${acc1}"/><ellipse cx="150" cy="112" rx="12" ry="8" transform="rotate(-14 150 112)" fill="${acc1}"/><circle cx="106" cy="112" r="3.5" fill="${bg0}"/><circle cx="150" cy="112" r="3.5" fill="${bg0}"/>`
  if (eyes === 'three-glow') {
    eyesSvg = `<circle cx="104" cy="116" r="8" fill="${acc1}"/><circle cx="152" cy="116" r="8" fill="${acc1}"/><ellipse cx="128" cy="88" rx="11" ry="7" fill="${acc2}"/><circle cx="128" cy="88" r="3.5" fill="${bg0}"/>`
  } else if (eyes === 'compound-hex') {
    eyesSvg = `<polygon points="90,104 106,94 120,104 118,124 102,130 88,120" fill="${acc1}" stroke="${acc2}" stroke-width="1.8"/><polygon points="166,104 150,94 136,104 138,124 154,130 168,120" fill="${acc1}" stroke="${acc2}" stroke-width="1.8"/>`
  } else if (eyes === 'vast-cosmos') {
    eyesSvg = `<ellipse cx="104" cy="110" rx="16" ry="11" transform="rotate(18 104 110)" fill="${bg0}" stroke="${acc1}" stroke-width="2"/><ellipse cx="152" cy="110" rx="16" ry="11" transform="rotate(-18 152 110)" fill="${bg0}" stroke="${acc1}" stroke-width="2"/><circle cx="100" cy="107" r="3" fill="${acc2}"/><circle cx="148" cy="107" r="3" fill="${acc2}"/>`
  } else if (eyes === 'vertical-emerald') {
    eyesSvg = `<ellipse cx="106" cy="112" rx="11" ry="8" fill="${acc1}"/><ellipse cx="150" cy="112" rx="11" ry="8" fill="${acc1}"/><ellipse cx="106" cy="112" rx="2.5" ry="7" fill="${bg0}"/><ellipse cx="150" cy="112" rx="2.5" ry="7" fill="${bg0}"/>`
  }

  let markSvg = ''
  if (mark === 'bio-dots') {
    markSvg = `<circle cx="96" cy="136" r="2.5" fill="${acc2}"/><circle cx="104" cy="144" r="2" fill="${acc1}"/><circle cx="160" cy="136" r="2.5" fill="${acc2}"/><circle cx="152" cy="144" r="2" fill="${acc1}"/>`
  } else if (mark === 'runic-cheek' || mark === 'temple-glow') {
    markSvg = `<path d="M90 132 L102 140 M166 132 L154 140 M128 62 V74" stroke="${acc2}" stroke-width="2.2" stroke-linecap="round"/>`
  }

  return `${neck}${crestSvg}${headSvg}${eyesSvg}${markSvg}`
}

function renderAndroid(spec) {
  const [bg0, bg1, primary, acc1, acc2] = spec.pal
  const { chassis, face, top, jaw } = spec.v

  const torso = `<path d="M48 256 L64 192 L102 178 L154 178 L192 192 L208 256 Z" fill="url(#bodyG)" stroke="${acc1}" stroke-width="2"/><circle cx="128" cy="218" r="14" fill="${bg0}" stroke="${acc1}" stroke-width="2.2"/><circle cx="128" cy="218" r="6" fill="${acc2}"/>`

  let topSvg = ''
  if (top === 'twin-masts' || top === 'rabbit-ears') {
    topSvg = `<line x1="94" y1="64" x2="80" y2="28" stroke="${acc1}" stroke-width="3.5" stroke-linecap="round"/><circle cx="80" cy="26" r="4.5" fill="${acc2}"/><line x1="162" y1="64" x2="176" y2="28" stroke="${acc1}" stroke-width="3.5" stroke-linecap="round"/><circle cx="176" cy="26" r="4.5" fill="${acc2}"/>`
  } else if (top === 'radar-dish') {
    topSvg = `<path d="M94 36 Q128 60 162 36" fill="none" stroke="${acc1}" stroke-width="4"/><line x1="128" y1="48" x2="128" y2="24" stroke="${acc2}" stroke-width="2.5"/><circle cx="128" cy="22" r="4.5" fill="${acc2}"/>`
  } else if (top === 'halo-float' || top === 'orbit-ring') {
    topSvg = `<ellipse cx="128" cy="46" rx="48" ry="10" fill="none" stroke="${acc1}" stroke-width="2.5"/>`
  } else if (top === 'wing-ears') {
    topSvg = `<polygon points="74,98 44,68 62,126" fill="${acc1}"/><polygon points="182,98 212,68 194,126" fill="${acc1}"/>`
  } else if (top === 'fin-ant') {
    topSvg = `<polygon points="128,26 136,62 120,62" fill="${acc1}"/>`
  }

  let headSvg = `<rect x="74" y="62" width="108" height="104" rx="24" fill="url(#bodyG)" stroke="${acc1}" stroke-width="2.2"/>`
  if (chassis === 'dome-bot') {
    headSvg = `<path d="M72 132 C72 68 96 52 128 52 C160 52 184 68 184 132 L176 168 L80 168 Z" fill="url(#bodyG)" stroke="${acc1}" stroke-width="2.2"/>`
  } else if (chassis === 'humanoid-sleek') {
    headSvg = `<path d="M82 104 C82 62 104 52 128 52 C152 52 174 62 174 104 L164 156 L128 176 L92 156 Z" fill="url(#bodyG)" stroke="${acc1}" stroke-width="2.2"/>`
  } else if (chassis === 'prism-head') {
    headSvg = `<polygon points="128,50 186,104 160,168 96,168 70,104" fill="url(#bodyG)" stroke="${acc1}" stroke-width="2.4"/>`
  } else if (chassis === 'gyro-sphere') {
    headSvg = `<circle cx="128" cy="116" r="58" fill="url(#bodyG)" stroke="${acc1}" stroke-width="2.5"/><ellipse cx="128" cy="116" rx="74" ry="20" fill="none" stroke="${acc2}" stroke-width="2.2" transform="rotate(-18 128 116)"/>`
  } else if (chassis === 'hex-head') {
    headSvg = `<polygon points="128,52 180,82 180,144 128,174 76,144 76,82" fill="url(#bodyG)" stroke="${acc1}" stroke-width="2.4"/>`
  } else if (chassis === 'crt-head') {
    headSvg = `<rect x="66" y="64" width="124" height="96" rx="18" fill="url(#bodyG)" stroke="${acc1}" stroke-width="2.4"/><rect x="78" y="76" width="100" height="72" rx="10" fill="${bg0}" stroke="${acc2}" stroke-width="1.8"/>`
  } else if (chassis === 'rounded-pod') {
    headSvg = `<ellipse cx="128" cy="114" rx="58" ry="52" fill="url(#bodyG)" stroke="${acc1}" stroke-width="2.2"/>`
  }

  let faceSvg = ''
  if (face === 'cyclops-lens' || face === 'aperture-eye') {
    faceSvg = `<circle cx="128" cy="112" r="24" fill="${bg0}" stroke="${acc1}" stroke-width="3"/><circle cx="128" cy="112" r="13" fill="${acc1}"/><circle cx="128" cy="112" r="6" fill="${acc2}"/><circle cx="122" cy="106" r="3" fill="#fff"/>`
  } else if (face === 'waveform-screen') {
    faceSvg = `<path d="M86 112 L98 112 L106 94 L118 130 L128 100 L140 126 L150 112 L170 112" fill="none" stroke="${acc1}" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>`
  } else if (face === 'led-visor' || face === 'cyber-visor' || face === 'slit-scanner') {
    faceSvg = `<rect x="86" y="98" width="84" height="22" rx="10" fill="${bg0}" stroke="${acc1}" stroke-width="2"/><rect x="94" y="105" width="68" height="8" rx="4" fill="${acc1}"/>`
  } else if (face === 'tri-optic') {
    faceSvg = `<circle cx="106" cy="114" r="9" fill="${acc1}"/><circle cx="150" cy="114" r="9" fill="${acc1}"/><circle cx="128" cy="92" r="11" fill="${acc2}" stroke="${bg0}" stroke-width="2"/>`
  } else if (face === 'dot-matrix') {
    faceSvg = `<rect x="88" y="92" width="80" height="44" rx="12" fill="${bg0}" stroke="${acc1}" stroke-width="2"/><circle cx="110" cy="110" r="5" fill="${acc1}"/><circle cx="146" cy="110" r="5" fill="${acc1}"/><circle cx="118" cy="124" r="2.5" fill="${acc2}"/><circle cx="128" cy="127" r="2.5" fill="${acc2}"/><circle cx="138" cy="124" r="2.5" fill="${acc2}"/>`
  } else if (face === 'happy-optics') {
    faceSvg = `<rect x="86" y="90" width="84" height="48" rx="22" fill="${bg0}" stroke="${acc1}" stroke-width="2"/><path d="M102 114 Q112 102 122 114 M134 114 Q144 102 154 114" fill="none" stroke="${acc2}" stroke-width="4" stroke-linecap="round"/>`
  } else {
    faceSvg = `<circle cx="108" cy="108" r="10" fill="${bg0}" stroke="${acc1}" stroke-width="2.2"/><circle cx="108" cy="108" r="5" fill="${acc2}"/><circle cx="148" cy="108" r="10" fill="${bg0}" stroke="${acc1}" stroke-width="2.2"/><circle cx="148" cy="108" r="5" fill="${acc2}"/>`
  }

  let jawSvg = ''
  if (jaw === 'vent-slits' || jaw === 'grille-heavy') {
    jawSvg = `<rect x="104" y="142" width="48" height="16" rx="4" fill="${bg0}" stroke="${acc1}" stroke-width="1.5"/><line x1="114" y1="142" x2="114" y2="158" stroke="${acc1}" stroke-width="1.5"/><line x1="128" y1="142" x2="128" y2="158" stroke="${acc1}" stroke-width="1.5"/><line x1="142" y1="142" x2="142" y2="158" stroke="${acc1}" stroke-width="1.5"/>`
  }

  return `${torso}${topSvg}${headSvg}${faceSvg}${jawSvg}`
}

function renderPilot(spec) {
  const [bg0, bg1, primary, acc1, acc2] = spec.pal
  const { helm, visor, mask, collar } = spec.v

  let jacket = `<path d="M36 256 L56 188 L128 176 L200 188 L220 256 Z" fill="${bg1}" stroke="${acc1}" stroke-width="2"/><path d="M96 180 L128 228 L160 180" fill="none" stroke="${acc2}" stroke-width="3.5"/>`
  if (collar === 'flight-jacket') {
    jacket += `<path d="M84 182 Q128 198 172 182 L162 204 Q128 214 94 204 Z" fill="${primary}" opacity="0.9"/>`
  }

  let helmetSvg = `<path d="M68 124 C66 70 92 48 128 48 C164 48 190 70 188 124 L174 168 L82 168 Z" fill="url(#bodyG)" stroke="${acc1}" stroke-width="2.2"/>`
  if (helm === 'aero-stripe') {
    helmetSvg += `<path d="M118 48 L138 48 L134 94 L122 94 Z" fill="${acc1}"/><path d="M128 58 L142 74 L128 68 L114 74 Z" fill="${acc2}"/>`
  } else if (helm === 'stealth-fin') {
    helmetSvg = `<path d="M128 36 L184 80 L184 140 L166 170 L90 170 L72 140 L72 80 Z" fill="url(#bodyG)" stroke="${acc1}" stroke-width="2.2"/>`
  }

  const visorSvg = `<path d="M78 96 Q128 84 178 96 L172 134 Q128 144 84 134 Z" fill="url(#visorG)" stroke="${acc2}" stroke-width="2.2"/><path d="M92 104 Q128 96 164 104" fill="none" stroke="#fff" stroke-width="3" opacity="0.45"/>`
  let maskSvg = ''
  if (mask === 'o2-hose') {
    maskSvg = `<polygon points="104,136 152,136 144,174 112,174" fill="${bg0}" stroke="${acc1}" stroke-width="2"/><path d="M128 174 C128 202 152 214 162 256" fill="none" stroke="${acc1}" stroke-width="9" stroke-dasharray="6 4"/>`
  } else if (mask === 'mic-boom') {
    maskSvg = `<path d="M174 136 Q156 156 128 156" fill="none" stroke="${acc2}" stroke-width="3.5"/><circle cx="126" cy="156" r="6" fill="${bg0}" stroke="${acc1}" stroke-width="2"/>`
  } else {
    maskSvg = `<path d="M94 140 L128 154 L162 140 L152 172 L128 180 L104 172 Z" fill="${bg0}" stroke="${acc1}" stroke-width="2"/>`
  }

  const wingBadge = `<path d="M72 224 L92 218 L88 228 L72 224 Z M184 224 L164 218 L168 228 L184 224 Z" fill="${acc1}"/>`
  return `${jacket}${helmetSvg}${visorSvg}${maskSvg}${wingBadge}`
}

function renderCosmic(spec) {
  const [bg0, bg1, primary, acc1, acc2] = spec.pal
  const { form, aura, core } = spec.v

  const body = `<path d="M56 256 C68 194 94 174 128 174 C162 174 188 194 200 256 Z" fill="${primary}" fill-opacity="0.48" stroke="${acc1}" stroke-width="1.8"/>`

  let auraSvg = ''
  if (aura === 'corona-rays') {
    auraSvg = `<circle cx="128" cy="114" r="78" fill="none" stroke="${acc1}" stroke-width="12" stroke-dasharray="6 10" opacity="0.65"/>`
  } else if (aura === 'tilted-rings') {
    auraSvg = `<ellipse cx="128" cy="116" rx="98" ry="26" fill="none" stroke="${acc1}" stroke-width="5" transform="rotate(-20 128 116)"/><ellipse cx="128" cy="116" rx="84" ry="20" fill="none" stroke="${acc2}" stroke-width="2" transform="rotate(-20 128 116)"/>`
  } else if (aura === 'polar-jets') {
    auraSvg = `<line x1="128" y1="16" x2="128" y2="236" stroke="${acc2}" stroke-width="5" opacity="0.55"/><circle cx="128" cy="116" r="72" fill="none" stroke="${acc1}" stroke-width="2" stroke-dasharray="10 6"/>`
  } else if (aura === 'diamond-ring') {
    auraSvg = `<circle cx="128" cy="114" r="60" fill="none" stroke="${acc1}" stroke-width="4"/><circle cx="172" cy="74" r="10" fill="#ffffff"/><circle cx="172" cy="74" r="20" fill="${acc1}" opacity="0.4"/>`
  } else {
    auraSvg = `<circle cx="128" cy="114" r="74" fill="none" stroke="${acc1}" stroke-width="2" opacity="0.6"/><circle cx="128" cy="114" r="88" fill="none" stroke="${acc2}" stroke-width="1.2" stroke-dasharray="3 8" opacity="0.55"/>`
  }

  let headSvg = `<circle cx="128" cy="114" r="52" fill="url(#bodyG)" stroke="${acc2}" stroke-width="2.2"/>`
  if (form === 'eclipse-disc') {
    headSvg = `<circle cx="128" cy="114" r="54" fill="${bg0}" stroke="${acc1}" stroke-width="3"/>`
  } else if (form === 'prism-astral') {
    headSvg = `<polygon points="128,46 182,114 128,176 74,114" fill="url(#bodyG)" stroke="${acc2}" stroke-width="2.4"/>`
  } else if (form === 'constellation') {
    headSvg = `<circle cx="128" cy="114" r="52" fill="${bg1}" fill-opacity="0.7" stroke="${acc1}" stroke-width="2"/><path d="M98 98 L128 84 L158 102 L144 138 L110 134 Z" fill="none" stroke="${acc2}" stroke-width="1.8"/>`
  }

  let coreSvg = `<circle cx="110" cy="112" r="6" fill="#ffffff"/><circle cx="146" cy="112" r="6" fill="#ffffff"/><circle cx="110" cy="112" r="12" fill="${acc1}" opacity="0.35"/><circle cx="146" cy="112" r="12" fill="${acc1}" opacity="0.35"/>`
  if (core === 'star-nodes') {
    coreSvg = `<circle cx="98" cy="98" r="4.5" fill="#fff"/><circle cx="128" cy="84" r="5.5" fill="${acc1}"/><circle cx="158" cy="102" r="4.5" fill="#fff"/><circle cx="144" cy="138" r="4" fill="${acc2}"/><circle cx="110" cy="134" r="4" fill="${acc2}"/>`
  } else if (core === 'crescent-glow') {
    coreSvg = `<path d="M104 114 Q128 134 152 114 Q128 122 104 114 Z" fill="${acc1}"/>`
  }

  return `${auraSvg}${body}${headSvg}${coreSvg}`
}

function renderCommander(spec) {
  const [bg0, bg1, primary, acc1, acc2] = spec.pal
  const { hat, visor, uniform, rank } = spec.v

  const coat = `<path d="M36 256 L54 186 L96 172 L160 172 L202 186 L220 256 Z" fill="${primary}" stroke="${acc1}" stroke-width="2.2"/><path d="M128 176 L128 256" stroke="${acc1}" stroke-width="2.5"/><rect x="56" y="182" width="34" height="12" rx="4" fill="${acc1}"/><rect x="166" y="182" width="34" height="12" rx="4" fill="${acc1}"/>`
  let pips = ''
  for (let i = 0; i < rank; i++) {
    pips += `<circle cx="${152 + i * 10}" cy="214" r="3" fill="${acc1}"/>`
  }
  const cape = uniform === 'cape-clasp' ? `<path d="M84 184 Q128 202 172 184" fill="none" stroke="${acc2}" stroke-width="4"/><circle cx="84" cy="184" r="6" fill="${acc1}"/><circle cx="172" cy="184" r="6" fill="${acc1}"/>` : ''

  const face = `<path d="M88 106 C88 68 106 58 128 58 C150 58 168 68 168 106 L160 156 L128 174 L96 156 Z" fill="${bg1}" stroke="${acc2}" stroke-width="1.8"/><path d="M98 112 H118 M138 112 H158" stroke="${acc1}" stroke-width="3" stroke-linecap="round"/><path d="M116 144 H140" stroke="${acc2}" stroke-width="2.4" stroke-linecap="round"/>`

  let hatSvg = ''
  if (hat === 'admiral-cap' || hat === 'dress-cap') {
    hatSvg = `<path d="M74 78 L88 44 L168 44 L182 78 Z" fill="${primary}" stroke="${acc1}" stroke-width="2.2"/><path d="M72 78 Q128 94 184 78 L176 92 Q128 104 80 92 Z" fill="${bg0}" stroke="${acc1}" stroke-width="1.8"/><polygon points="128,54 134,66 122,66" fill="${acc1}"/>`
  } else if (hat === 'beret-crest') {
    hatSvg = `<path d="M76 84 C74 52 122 44 176 64 C180 76 172 88 164 88 L82 88 Z" fill="${primary}" stroke="${acc1}" stroke-width="2"/><circle cx="152" cy="70" r="6" fill="${acc1}"/>`
  } else {
    hatSvg = `<path d="M72 184 L82 142 L100 174 M184 184 L174 142 L156 174" fill="none" stroke="${acc1}" stroke-width="3.5"/>`
  }

  let visorSvg = ''
  if (visor === 'holo-glasses') {
    visorSvg = `<rect x="90" y="102" width="76" height="20" rx="6" fill="${acc2}" fill-opacity="0.28" stroke="${acc2}" stroke-width="2"/>`
  } else if (visor === 'tactical-eye') {
    visorSvg = `<rect x="132" y="102" width="34" height="18" rx="4" fill="${acc1}" fill-opacity="0.32" stroke="${acc1}" stroke-width="2"/>`
  }

  return `${coat}${cape}${pips}${face}${hatSvg}${visorSvg}`
}

function renderMysterious(spec) {
  const [bg0, bg1, primary, acc1, acc2] = spec.pal
  const { silhouette, mask, motif } = spec.v

  let motifSvg = ''
  if (motif === 'signal-rings') {
    motifSvg = `<circle cx="128" cy="116" r="82" fill="none" stroke="${acc1}" stroke-width="1.6" stroke-dasharray="12 8" opacity="0.55"/><circle cx="128" cy="116" r="98" fill="none" stroke="${acc2}" stroke-width="1" stroke-dasharray="4 10" opacity="0.45"/>`
  } else if (motif === 'orbit-halo') {
    motifSvg = `<ellipse cx="128" cy="116" rx="92" ry="28" fill="none" stroke="${acc1}" stroke-width="2.2" transform="rotate(18 128 116)"/><ellipse cx="128" cy="116" rx="92" ry="28" fill="none" stroke="${acc2}" stroke-width="1.4" transform="rotate(-18 128 116)"/>`
  } else {
    motifSvg = `<polygon points="56,74 68,62 72,82" fill="${acc1}" opacity="0.7"/><polygon points="200,74 188,62 184,82" fill="${acc2}" opacity="0.7"/><polygon points="62,164 74,154 70,174" fill="${acc2}" opacity="0.6"/><polygon points="194,164 182,154 186,174" fill="${acc1}" opacity="0.6"/>`
  }

  let hoodSvg = `<path d="M40 256 L66 132 C72 64 96 42 128 42 C160 42 184 64 190 132 L216 256 Z" fill="${primary}" stroke="${acc1}" stroke-width="2.2"/><path d="M84 134 C86 80 104 64 128 64 C152 64 170 80 172 134 L152 178 L104 178 Z" fill="${bg0}"/>`
  if (silhouette === 'monolith') {
    hoodSvg = `<path d="M68 256 L82 62 L128 42 L174 62 L188 256 Z" fill="${primary}" stroke="${acc1}" stroke-width="2.4"/>`
  } else if (silhouette === 'shattered') {
    hoodSvg = `<polygon points="128,44 176,84 164,164 128,186 92,164 80,84" fill="${primary}" stroke="${acc1}" stroke-width="2.2"/><path d="M54 256 L84 194 L172 194 L202 256 Z" fill="${bg1}" stroke="${acc2}" stroke-width="1.8"/>`
  }

  let maskSvg = ''
  if (mask === 'twin-eyes') {
    maskSvg = `<polygon points="98,112 118,118 102,124" fill="${acc1}"/><polygon points="158,112 138,118 154,124" fill="${acc1}"/>`
  } else if (mask === 'poly-mask') {
    maskSvg = `<polygon points="128,74 162,108 148,162 128,174 108,162 94,108" fill="url(#bodyG)" stroke="${acc2}" stroke-width="2"/><line x1="128" y1="74" x2="128" y2="174" stroke="${bg0}" stroke-width="2"/><circle cx="114" cy="116" r="4" fill="${acc1}"/><circle cx="142" cy="116" r="4" fill="${acc1}"/>`
  } else if (mask === 'wave-face') {
    maskSvg = `<path d="M92 118 Q106 96 118 118 T142 118 T164 118" fill="none" stroke="${acc1}" stroke-width="3.5" stroke-linecap="round"/><path d="M98 134 Q112 120 128 134 T158 134" fill="none" stroke="${acc2}" stroke-width="2" opacity="0.7"/>`
  } else if (mask === 'rune-slit') {
    maskSvg = `<line x1="128" y1="84" x2="128" y2="164" stroke="${acc1}" stroke-width="4" stroke-linecap="round"/><circle cx="128" cy="112" r="10" fill="none" stroke="${acc2}" stroke-width="2.2"/><circle cx="128" cy="112" r="4" fill="${acc1}"/>`
  } else if (mask === 'eclipse-mask') {
    maskSvg = `<circle cx="128" cy="116" r="32" fill="${bg0}" stroke="${acc1}" stroke-width="3"/><circle cx="136" cy="116" r="24" fill="${primary}"/><circle cx="110" cy="116" r="4" fill="${acc2}"/>`
  } else {
    maskSvg = `<circle cx="128" cy="116" r="18" fill="${acc1}" fill-opacity="0.22" stroke="${acc1}" stroke-width="2.5"/><circle cx="128" cy="116" r="7" fill="${acc2}"/>`
  }

  return `${motifSvg}${hoodSvg}${maskSvg}`
}

function buildAvatarSvg(spec) {
  let art = ''
  switch (spec.category) {
    case 'astronauts': art = renderAstronaut(spec); break
    case 'space-explorers': art = renderExplorer(spec); break
    case 'alien-species': art = renderAlien(spec); break
    case 'androids-and-robots': art = renderAndroid(spec); break
    case 'galactic-pilots': art = renderPilot(spec); break
    case 'cosmic-beings': art = renderCosmic(spec); break
    case 'space-commanders': art = renderCommander(spec); break
    case 'mysterious-entities': art = renderMysterious(spec); break
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256" width="256" height="256" role="img" aria-label="${spec.name}">
${renderBackdrop(spec)}
${art}
<rect x="3" y="3" width="250" height="250" rx="26" fill="none" stroke="url(#rim)" stroke-width="2.4"/>
</svg>`
}

function run() {
  fs.rmSync(PUBLIC_AVATARS_DIR, { recursive: true, force: true })
  const hashes = new Set()
  const counts = {}
  const catalogEntries = []

  for (const spec of AVATAR_SPECS) {
    const dir = path.join(PUBLIC_AVATARS_DIR, spec.category)
    fs.mkdirSync(dir, { recursive: true })
    const svg = buildAvatarSvg(spec)
    const hash = crypto.createHash('sha256').update(svg).digest('hex')
    if (hashes.has(hash)) {
      throw new Error(`Duplicate avatar SVG detected for ${spec.id}`)
    }
    hashes.add(hash)

    const outPath = path.join(dir, `${spec.id}.svg`)
    fs.writeFileSync(outPath, svg, 'utf8')
    counts[spec.category] = (counts[spec.category] || 0) + 1

    catalogEntries.push({
      id: spec.id,
      name: spec.name,
      designation: spec.designation,
      category: spec.category,
      categoryLabel: CATEGORY_LABELS[spec.category],
      tags: spec.tags,
      accentColor: spec.pal[3],
      assetPath: `/avatars/${spec.category}/${spec.id}.svg`,
      bio: spec.bio,
    })
  }

  const tsContent = `// Auto-generated static catalog of 100 original SONORA 3.0 space avatars.
// Static optimised SVG portraits live under /public/avatars/<category>/<id>.svg.

export type AvatarCategory =
  | 'astronauts'
  | 'space-explorers'
  | 'alien-species'
  | 'androids-and-robots'
  | 'galactic-pilots'
  | 'cosmic-beings'
  | 'space-commanders'
  | 'mysterious-entities'

export interface SpaceAvatar {
  id: string
  name: string
  designation: string
  category: AvatarCategory
  categoryLabel: string
  tags: string[]
  accentColor: string
  assetPath: string
  bio: string
}

export const AVATAR_CATEGORIES: Array<{
  id: 'all' | AvatarCategory
  label: string
  count: number
}> = [
  { id: 'all', label: 'All Avatars', count: ${catalogEntries.length} },
  { id: 'astronauts', label: 'Astronauts', count: ${counts.astronauts} },
  { id: 'space-explorers', label: 'Space Explorers', count: ${counts['space-explorers']} },
  { id: 'alien-species', label: 'Alien Species', count: ${counts['alien-species']} },
  { id: 'androids-and-robots', label: 'Androids & Robots', count: ${counts['androids-and-robots']} },
  { id: 'galactic-pilots', label: 'Galactic Pilots', count: ${counts['galactic-pilots']} },
  { id: 'cosmic-beings', label: 'Cosmic Beings', count: ${counts['cosmic-beings']} },
  { id: 'space-commanders', label: 'Space Commanders', count: ${counts['space-commanders']} },
  { id: 'mysterious-entities', label: 'Mysterious Entities', count: ${counts['mysterious-entities']} },
]

export const AVATAR_CATALOG: SpaceAvatar[] = ${JSON.stringify(catalogEntries, null, 2)}

const AVATAR_MAP = new Map<string, SpaceAvatar>(
  AVATAR_CATALOG.map((avatar) => [avatar.id, avatar]),
)

export const DEFAULT_AVATAR_ID = 'ast-01'

export function getAvatarById(id: string | null | undefined): SpaceAvatar {
  if (id && AVATAR_MAP.has(id)) {
    return AVATAR_MAP.get(id)!
  }
  return AVATAR_CATALOG[0]
}
`

  fs.mkdirSync(path.dirname(CATALOG_OUT_PATH), { recursive: true })
  fs.writeFileSync(CATALOG_OUT_PATH, tsContent, 'utf8')

  console.log(JSON.stringify({ total: catalogEntries.length, uniqueHashes: hashes.size, counts }, null, 2))
}

run()
