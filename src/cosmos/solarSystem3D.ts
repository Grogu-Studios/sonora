import * as THREE from 'three'
import { CELESTIAL_FACTS, PLANET_ORDER } from '../core/astronomy/celestialData'
import { samplePlanetOrbitLoop } from '../core/astronomy/ephemeris'
import type {
  CelestialBodyId,
  SolarSystemSnapshot,
  ZoomScaleZone,
} from '../core/astronomy/types'
import type { GraphicsProfile } from '../core/types'
import {
  createPlanetTexture,
  createSaturnRingTexture,
  createSunCoronaTexture,
} from './planetTextures'

export interface CelestialLabelPoint {
  id: CelestialBodyId
  name: string
  x: number
  y: number
  opacity: number
  accentColor: string
}

export interface SolarSystem3DHandle {
  root: THREE.Group
  update: (params: {
    snapshot: SolarSystemSnapshot
    camera: THREE.PerspectiveCamera
    cameraDistance: number
    elapsedSec: number
    deltaSec: number
    showOrbits: boolean
    profile: GraphicsProfile
    reducedMotion: boolean
  }) => ZoomScaleZone
  raycastBody: (raycaster: THREE.Raycaster) => CelestialBodyId | null
  getBodyWorldPosition: (id: CelestialBodyId, target: THREE.Vector3) => boolean
  getVisibleLabels: (
    camera: THREE.PerspectiveCamera,
    width: number,
    height: number,
    cameraDistance: number,
  ) => CelestialLabelPoint[]
  dispose: () => void
}

const SUN_VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vNormalWorld;
  varying vec3 vPositionWorld;

  void main() {
    vUv = uv;
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vPositionWorld = wp.xyz;
    vNormalWorld = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`

const SUN_FRAGMENT_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uOpacity;

  varying vec2 vUv;
  varying vec3 vNormalWorld;
  varying vec3 vPositionWorld;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    float a = hash(i);
    float b = hash(i + vec2(1.0, 0.0));
    float c = hash(i + vec2(0.0, 1.0));
    float d = hash(i + vec2(1.0, 1.0));
    return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float amp = 0.5;
    for (int i = 0; i < 4; i++) {
      v += amp * noise(p);
      p *= 2.05;
      amp *= 0.5;
    }
    return v;
  }

  void main() {
    vec3 N = normalize(vNormalWorld);
    vec3 V = normalize(cameraPosition - vPositionWorld);
    float ndotv = max(dot(N, V), 0.0);

    vec2 uvFlow = vec2(vUv.x * 10.0 + uTime * 0.04, vUv.y * 5.0 - uTime * 0.025);
    float plasma = fbm(uvFlow + fbm(uvFlow * 1.4));

    vec3 coreCol = vec3(1.0, 0.96, 0.84);
    vec3 midCol = vec3(1.0, 0.72, 0.28);
    vec3 limbCol = vec3(0.92, 0.38, 0.08);

    vec3 col = mix(limbCol, midCol, pow(ndotv, 0.45));
    col = mix(col, coreCol, smoothstep(0.35, 0.85, plasma * 0.65 + ndotv * 0.55));
    gl_FragColor = vec4(col, uOpacity);
  }
`

const PLANET_VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vNormalWorld;
  varying vec3 vPositionWorld;

  void main() {
    vUv = uv;
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vPositionWorld = wp.xyz;
    vNormalWorld = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`

const PLANET_FRAGMENT_SHADER = /* glsl */ `
  uniform sampler2D uMap;
  uniform vec3 uSunPos;
  uniform vec3 uAtmosColor;
  uniform float uAtmosStrength;
  uniform float uOpacity;

  varying vec2 vUv;
  varying vec3 vNormalWorld;
  varying vec3 vPositionWorld;

  void main() {
    vec3 N = normalize(vNormalWorld);
    vec3 V = normalize(cameraPosition - vPositionWorld);
    vec3 L = normalize(uSunPos - vPositionWorld);

    vec3 albedo = texture2D(uMap, vUv).rgb;
    float ndotl = dot(N, L);
    // Soft physically grounded planetary terminator (accurate Moon & planet phases!)
    float diff = smoothstep(-0.08, 0.16, ndotl) * max(ndotl, 0.0);
    float lit = 0.045 + 1.08 * diff;

    vec3 color = albedo * lit;

    if (uAtmosStrength > 0.01) {
      float fresnel = pow(1.0 - max(dot(N, V), 0.0), 3.2);
      float sunWrap = smoothstep(-0.25, 0.5, ndotl);
      color += uAtmosColor * fresnel * uAtmosStrength * (0.15 + 0.85 * sunWrap);
    }

    gl_FragColor = vec4(color, uOpacity);
  }
`

const SATURN_RING_VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vPositionWorld;

  void main() {
    vUv = uv;
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vPositionWorld = wp.xyz;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`

const SATURN_RING_FRAGMENT_SHADER = /* glsl */ `
  uniform sampler2D uRingMap;
  uniform vec3 uSaturnPos;
  uniform float uSaturnRadius;
  uniform vec3 uSunPos;
  uniform float uOpacity;

  varying vec2 vUv;
  varying vec3 vPositionWorld;

  void main() {
    // Map ring vertex radial distance from UV [0..1]
    vec4 ringTex = texture2D(uRingMap, vec2(vUv.x, 0.5));
    if (ringTex.a < 0.02) discard;

    // Planetary shadow cast by Saturn onto its rings opposite the Sun
    vec3 toSun = normalize(uSunPos - uSaturnPos);
    vec3 rel = vPositionWorld - uSaturnPos;
    float proj = dot(rel, toSun);
    float shadow = 1.0;
    if (proj < 0.0) {
      vec3 perp = rel - toSun * proj;
      float distFromAxis = length(perp);
      shadow = smoothstep(uSaturnRadius * 0.94, uSaturnRadius * 1.06, distFromAxis);
    }

    vec3 col = ringTex.rgb * (0.18 + 0.92 * shadow);
    gl_FragColor = vec4(col, ringTex.a * uOpacity);
  }
`

function smoothFade(value: number, edge0: number, edge1: number): number {
  const t = Math.max(0, Math.min(1, (value - edge0) / (edge1 - edge0)))
  return t * t * (3 - 2 * t)
}

export function classifyZoomZone(camDist: number): ZoomScaleZone {
  if (camDist < 2.2) return 'close-earth'
  if (camDist < 4.4) return 'earth-orbit'
  if (camDist < 12.5) return 'lunar-orbit'
  if (camDist < 42.0) return 'inner-system'
  return 'wider-system'
}

/**
 * Lazy-initialized Dynamic 3D Solar System Renderer ("SONORA COSMOS").
 * Keeps zero GPU/memory overhead during close-up Earth exploration; progressively
 * materialises the Moon, Sun, inner planets, outer planets, Saturn's shadowed rings,
 * and an instanced asteroid belt as the user zooms out.
 */
export function createSolarSystem3D(
  renderer: THREE.WebGLRenderer,
): SolarSystem3DHandle {
  const root = new THREE.Group()
  root.name = 'SONORA_COSMOS'
  root.visible = false

  let initialized = false
  let lastBuiltHighRes = true

  const sunGroup = new THREE.Group()
  const heliocentricOrbitGroup = new THREE.Group()
  const bodiesGroup = new THREE.Group()
  root.add(heliocentricOrbitGroup)
  root.add(sunGroup)
  root.add(bodiesGroup)

  const bodyMeshes = new Map<CelestialBodyId, THREE.Mesh>()
  const bodyHitMeshes = new Map<CelestialBodyId, THREE.Mesh>()
  const planetUniforms = new Map<
    CelestialBodyId,
    { uSunPos: { value: THREE.Vector3 }; uOpacity: { value: number } }
  >()
  const orbitLines = new Map<
    Exclude<CelestialBodyId, 'sun' | 'moon'>,
    THREE.LineLoop
  >()
  const texturesToDispose: THREE.Texture[] = []

  let sunUniforms: { uTime: { value: number }; uOpacity: { value: number } } | null =
    null
  let sunCoronaMat: THREE.SpriteMaterial | null = null
  let moonOrbitLine: THREE.LineLoop | null = null
  let saturnRingMesh: THREE.Mesh | null = null
  let saturnRingUniforms: {
    uSaturnPos: { value: THREE.Vector3 }
    uSunPos: { value: THREE.Vector3 }
    uOpacity: { value: number }
  } | null = null
  let uranusRingMesh: THREE.Mesh | null = null
  let asteroidBeltMesh: THREE.InstancedMesh | null = null
  let eclipticRing: THREE.LineLoop | null = null

  const ATMOS_STYLES: Partial<
    Record<CelestialBodyId, { color: number; strength: number }>
  > = {
    venus: { color: 0xffdf9e, strength: 0.45 },
    mars: { color: 0xe38a5b, strength: 0.25 },
    jupiter: { color: 0xe6c39c, strength: 0.2 },
    saturn: { color: 0xf0deb2, strength: 0.22 },
    uranus: { color: 0x8ef0ff, strength: 0.42 },
    neptune: { color: 0x5696ff, strength: 0.46 },
  }

  const ensureInitialized = (profile: GraphicsProfile) => {
    if (initialized) return
    initialized = true
    const highRes = profile !== 'performance'
    lastBuiltHighRes = highRes
    const aniso = Math.min(renderer.capabilities.getMaxAnisotropy(), highRes ? 8 : 4)
    const sphereSegs = highRes ? 48 : 32

    // 1. Sun (emissive animated plasma photosphere + restrained radial corona sprite)
    sunUniforms = {
      uTime: { value: 0 },
      uOpacity: { value: 0 },
    }
    const sunMat = new THREE.ShaderMaterial({
      uniforms: sunUniforms,
      vertexShader: SUN_VERTEX_SHADER,
      fragmentShader: SUN_FRAGMENT_SHADER,
      transparent: true,
    })
    const sunMesh = new THREE.Mesh(
      new THREE.SphereGeometry(CELESTIAL_FACTS.sun.displayRadius, sphereSegs, 36),
      sunMat,
    )
    sunGroup.add(sunMesh)
    bodyMeshes.set('sun', sunMesh)

    const sunHit = new THREE.Mesh(
      new THREE.SphereGeometry(CELESTIAL_FACTS.sun.displayRadius * 1.45, 12, 12),
      new THREE.MeshBasicMaterial({ visible: false }),
    )
    sunHit.userData.bodyId = 'sun'
    sunMesh.add(sunHit)
    bodyHitMeshes.set('sun', sunHit)

    const coronaTex = createSunCoronaTexture()
    texturesToDispose.push(coronaTex)
    sunCoronaMat = new THREE.SpriteMaterial({
      map: coronaTex,
      color: 0xffcf7d,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
    const coronaSprite = new THREE.Sprite(sunCoronaMat)
    const coronaSize = CELESTIAL_FACTS.sun.displayRadius * 5.4
    coronaSprite.scale.set(coronaSize, coronaSize, 1)
    sunGroup.add(coronaSprite)

    // 2. Moon + Planets (all except Earth which uses the enhanced NASA 4K renderer at origin!)
    const nonEarthIds: Array<Exclude<CelestialBodyId, 'sun' | 'earth'>> = [
      'moon',
      'mercury',
      'venus',
      'mars',
      'jupiter',
      'saturn',
      'uranus',
      'neptune',
    ]

    for (const id of nonEarthIds) {
      const fact = CELESTIAL_FACTS[id]
      const tex = createPlanetTexture(id, highRes, aniso)
      texturesToDispose.push(tex)
      const atmos = ATMOS_STYLES[id]

      const uniforms = {
        uMap: { value: tex },
        uSunPos: { value: new THREE.Vector3() },
        uAtmosColor: { value: new THREE.Color(atmos?.color ?? 0x000000) },
        uAtmosStrength: { value: atmos?.strength ?? 0.0 },
        uOpacity: { value: 0 },
      }
      planetUniforms.set(id, uniforms)

      const mat = new THREE.ShaderMaterial({
        uniforms,
        vertexShader: PLANET_VERTEX_SHADER,
        fragmentShader: PLANET_FRAGMENT_SHADER,
        transparent: true,
      })
      const mesh = new THREE.Mesh(
        new THREE.SphereGeometry(fact.displayRadius, sphereSegs, 32),
        mat,
      )
      mesh.rotation.z = THREE.MathUtils.degToRad(fact.axialTiltDeg)
      bodiesGroup.add(mesh)
      bodyMeshes.set(id, mesh)

      // Generous invisible click sphere for easy planet selection from wide solar view
      const hitRadius = Math.max(fact.displayRadius * 2.1, id === 'moon' ? 0.65 : 1.5)
      const hitMesh = new THREE.Mesh(
        new THREE.SphereGeometry(hitRadius, 10, 10),
        new THREE.MeshBasicMaterial({ visible: false }),
      )
      hitMesh.userData.bodyId = id
      mesh.add(hitMesh)
      bodyHitMeshes.set(id, hitMesh)

      // Saturn's shadowed multi-band ring system (26.7° inclination!)
      if (id === 'saturn') {
        const innerR = fact.displayRadius * 1.28
        const outerR = fact.displayRadius * 2.45
        const ringGeo = new THREE.RingGeometry(innerR, outerR, 96, 1)
        // Remap radial UVs cleanly [0..1] from inner to outer edge
        const posAttr = ringGeo.attributes.position
        const uvAttr = ringGeo.attributes.uv
        for (let i = 0; i < posAttr.count; i++) {
          const x = posAttr.getX(i)
          const y = posAttr.getY(i)
          const r = Math.hypot(x, y)
          uvAttr.setXY(i, (r - innerR) / (outerR - innerR), 0.5)
        }
        ringGeo.rotateX(Math.PI / 2)

        const ringTex = createSaturnRingTexture()
        texturesToDispose.push(ringTex)
        saturnRingUniforms = {
          uSaturnPos: { value: new THREE.Vector3() },
          uSunPos: { value: new THREE.Vector3() },
          uOpacity: { value: 0 },
        }
        const ringMat = new THREE.ShaderMaterial({
          uniforms: {
            uRingMap: { value: ringTex },
            uSaturnPos: saturnRingUniforms.uSaturnPos,
            uSaturnRadius: { value: fact.displayRadius },
            uSunPos: saturnRingUniforms.uSunPos,
            uOpacity: saturnRingUniforms.uOpacity,
          },
          vertexShader: SATURN_RING_VERTEX_SHADER,
          fragmentShader: SATURN_RING_FRAGMENT_SHADER,
          side: THREE.DoubleSide,
          transparent: true,
          depthWrite: false,
        })
        saturnRingMesh = new THREE.Mesh(ringGeo, ringMat)
        mesh.add(saturnRingMesh)
      }

      // Uranus faint tilted ring
      if (id === 'uranus') {
        const uRingGeo = new THREE.RingGeometry(
          fact.displayRadius * 1.45,
          fact.displayRadius * 1.72,
          64,
        )
        uRingGeo.rotateX(Math.PI / 2)
        const uRingMat = new THREE.MeshBasicMaterial({
          color: 0x99d9e8,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0,
          depthWrite: false,
        })
        uranusRingMesh = new THREE.Mesh(uRingGeo, uRingMat)
        mesh.add(uranusRingMesh)
      }
    }

    // 3. Heliocentric Orbital Trajectories for all 8 planets
    for (const id of PLANET_ORDER) {
      const pts = samplePlanetOrbitLoop(id, 180)
      const positions = new Float32Array(pts.length * 3)
      for (let i = 0; i < pts.length; i++) {
        positions[i * 3] = pts[i].x
        positions[i * 3 + 1] = pts[i].y
        positions[i * 3 + 2] = pts[i].z
      }
      const geo = new THREE.BufferGeometry()
      geo.setAttribute('position', new THREE.BufferAttribute(positions, 3))
      const mat = new THREE.LineBasicMaterial({
        color: id === 'earth' ? 0x20efad : 0x5caed0,
        transparent: true,
        opacity: 0,
        depthWrite: false,
      })
      const loop = new THREE.LineLoop(geo, mat)
      heliocentricOrbitGroup.add(loop)
      orbitLines.set(id, loop)
    }

    // 4. Lunar orbit ring centered on Earth (0,0,0) with ~5.14° inclination
    const moonR = CELESTIAL_FACTS.moon.displayOrbitRadius
    const moonPts: THREE.Vector3[] = []
    for (let i = 0; i < 96; i++) {
      const a = (i / 96) * Math.PI * 2
      moonPts.push(new THREE.Vector3(Math.cos(a) * moonR, 0, Math.sin(a) * moonR))
    }
    const moonOrbitGeo = new THREE.BufferGeometry().setFromPoints(moonPts)
    const moonOrbitMat = new THREE.LineBasicMaterial({
      color: 0x8cc8dc,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    })
    moonOrbitLine = new THREE.LineLoop(moonOrbitGeo, moonOrbitMat)
    moonOrbitLine.rotation.x = THREE.MathUtils.degToRad(5.14)
    root.add(moonOrbitLine)

    // 5. Ecliptic reference outer compass ring (heliocentric)
    const eclPts: THREE.Vector3[] = []
    for (let i = 0; i < 160; i++) {
      const a = (i / 160) * Math.PI * 2
      eclPts.push(new THREE.Vector3(Math.cos(a) * 96, 0, Math.sin(a) * 96))
    }
    eclipticRing = new THREE.LineLoop(
      new THREE.BufferGeometry().setFromPoints(eclPts),
      new THREE.LineBasicMaterial({
        color: 0x43c9e9,
        transparent: true,
        opacity: 0,
        depthWrite: false,
      }),
    )
    heliocentricOrbitGroup.add(eclipticRing)

    // 6. Instanced Main Asteroid Belt (Mars–Jupiter gap: 1 draw call!)
    const beltCount = highRes ? 680 : 320
    const rockGeo = new THREE.DodecahedronGeometry(0.14, 0)
    const rockMat = new THREE.MeshStandardMaterial({
      color: 0x9c968d,
      roughness: 0.92,
      metalness: 0.08,
      transparent: true,
      opacity: 0,
    })
    asteroidBeltMesh = new THREE.InstancedMesh(rockGeo, rockMat, beltCount)
    const dummy = new THREE.Object3D()
    let seed = 909
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0
      return seed / 4294967296
    }
    for (let i = 0; i < beltCount; i++) {
      const angle = rand() * Math.PI * 2
      const radius = 36.4 + rand() * 6.8
      const y = (rand() - 0.5) * 1.4
      dummy.position.set(Math.cos(angle) * radius, y, Math.sin(angle) * radius)
      dummy.rotation.set(rand() * Math.PI, rand() * Math.PI, rand() * Math.PI)
      dummy.scale.set(
        0.55 + rand() * 1.15,
        0.45 + rand() * 0.95,
        0.55 + rand() * 1.15,
      )
      dummy.updateMatrix()
      asteroidBeltMesh.setMatrixAt(i, dummy.matrix)
    }
    asteroidBeltMesh.instanceMatrix.needsUpdate = true
    heliocentricOrbitGroup.add(asteroidBeltMesh)
  }

  const scratchVec = new THREE.Vector3()
  const scratchSunPos = new THREE.Vector3()

  return {
    root,
    update({
      snapshot,
      cameraDistance,
      elapsedSec,
      deltaSec,
      showOrbits,
      profile,
      reducedMotion,
    }) {
      const zone = classifyZoomZone(cameraDistance)

      // Zero rendering overhead during close-up Earth radio exploration!
      if (cameraDistance < 3.85) {
        root.visible = false
        return zone
      }

      ensureInitialized(profile)
      root.visible = true

      // Smooth progressive visibility opacities across scale zones (no abrupt pops!)
      const moonFade = smoothFade(cameraDistance, 3.85, 6.2)
      const innerFade = smoothFade(cameraDistance, 8.2, 16.0)
      const outerFade = smoothFade(cameraDistance, 22.0, 44.0)

      scratchSunPos.set(
        snapshot.sunRenderPos.x,
        snapshot.sunRenderPos.y,
        snapshot.sunRenderPos.z,
      )

      // Shift heliocentric group (orbits + asteroid belt + ecliptic) so Earth stays at (0,0,0)
      heliocentricOrbitGroup.position.copy(scratchSunPos)
      sunGroup.position.copy(scratchSunPos)
      sunGroup.visible = innerFade > 0.01

      if (sunUniforms) {
        sunUniforms.uTime.value = reducedMotion ? 0 : elapsedSec
        sunUniforms.uOpacity.value = innerFade
      }
      if (sunCoronaMat) {
        sunCoronaMat.opacity = innerFade * 0.72
      }

      // Position & light every non-Earth celestial body from real ephemeris snapshot
      const spinScale = reducedMotion ? 0 : deltaSec * 0.12
      for (const [id, mesh] of bodyMeshes.entries()) {
        if (id === 'sun') continue
        const body = snapshot.bodies[id]
        mesh.position.set(
          body.renderPosition.x,
          body.renderPosition.y,
          body.renderPosition.z,
        )
        const fade =
          id === 'moon'
            ? moonFade
            : id === 'mercury' || id === 'venus' || id === 'mars'
              ? innerFade
              : outerFade

        mesh.visible = fade > 0.01
        if (mesh.visible && id !== 'moon') {
          mesh.rotation.y += spinScale
        }
        const u = planetUniforms.get(id)
        if (u) {
          u.uSunPos.value.copy(scratchSunPos)
          u.uOpacity.value = fade
        }
        if (id === 'saturn' && saturnRingUniforms && saturnRingMesh) {
          saturnRingMesh.visible = fade > 0.01
          saturnRingUniforms.uSaturnPos.value.copy(mesh.position)
          saturnRingUniforms.uSunPos.value.copy(scratchSunPos)
          saturnRingUniforms.uOpacity.value = fade * 0.92
        }
        if (id === 'uranus' && uranusRingMesh) {
          uranusRingMesh.visible = fade > 0.01
          ;(uranusRingMesh.material as THREE.MeshBasicMaterial).opacity = fade * 0.3
        }
      }

      // Orbital trajectory lines
      if (moonOrbitLine) {
        moonOrbitLine.visible = showOrbits && moonFade > 0.01
        ;(moonOrbitLine.material as THREE.LineBasicMaterial).opacity =
          moonFade * 0.24
      }

      for (const [id, line] of orbitLines.entries()) {
        const isInner =
          id === 'mercury' || id === 'venus' || id === 'earth' || id === 'mars'
        const fade = isInner ? innerFade : outerFade
        line.visible = showOrbits && fade > 0.01
        ;(line.material as THREE.LineBasicMaterial).opacity =
          fade * (id === 'earth' ? 0.34 : 0.19)
      }

      if (eclipticRing) {
        eclipticRing.visible = showOrbits && outerFade > 0.01
        ;(eclipticRing.material as THREE.LineBasicMaterial).opacity =
          outerFade * 0.1
      }

      if (asteroidBeltMesh) {
        asteroidBeltMesh.visible = outerFade > 0.02
        ;(asteroidBeltMesh.material as THREE.MeshStandardMaterial).opacity =
          outerFade * 0.55
        if (!reducedMotion && asteroidBeltMesh.visible) {
          asteroidBeltMesh.rotation.y += deltaSec * 0.004
        }
      }

      // Unused var guard for future dynamic texture upgrades
      void lastBuiltHighRes
      return zone
    },

    raycastBody(raycaster) {
      if (!initialized || !root.visible) return null
      const targets: THREE.Object3D[] = []
      for (const [id, hitMesh] of bodyHitMeshes.entries()) {
        const parentMesh = bodyMeshes.get(id)
        if (parentMesh?.visible) {
          targets.push(hitMesh)
        }
      }
      if (targets.length === 0) return null
      const hits = raycaster.intersectObjects(targets, false)
      if (hits.length === 0) return null
      return (hits[0].object.userData.bodyId as CelestialBodyId) ?? null
    },

    getBodyWorldPosition(id, target) {
      if (id === 'earth') {
        target.set(0, 0, 0)
        return true
      }
      if (!initialized) return false
      const mesh = bodyMeshes.get(id)
      if (!mesh) return false
      mesh.getWorldPosition(target)
      return true
    },

    getVisibleLabels(camera, width, height, cameraDistance) {
      if (!initialized || !root.visible) return []
      const labels: CelestialLabelPoint[] = []
      const moonFade = smoothFade(cameraDistance, 4.2, 6.5)
      const innerFade = smoothFade(cameraDistance, 9.5, 17.5)
      const outerFade = smoothFade(cameraDistance, 24.0, 44.0)

      const allIds: CelestialBodyId[] = [
        'sun',
        'mercury',
        'venus',
        'earth',
        'moon',
        'mars',
        'jupiter',
        'saturn',
        'uranus',
        'neptune',
      ]

      for (const id of allIds) {
        const fade =
          id === 'moon' || id === 'earth'
            ? moonFade
            : id === 'sun' || id === 'mercury' || id === 'venus' || id === 'mars'
              ? innerFade
              : outerFade
        if (fade < 0.15) continue

        if (id === 'earth') {
          scratchVec.set(0, 1.35, 0)
        } else {
          const mesh = bodyMeshes.get(id)
          if (!mesh || !mesh.visible) continue
          mesh.getWorldPosition(scratchVec)
          scratchVec.y += CELESTIAL_FACTS[id].displayRadius * 1.25 + 0.3
        }

        scratchVec.project(camera)
        if (scratchVec.z >= 1 || scratchVec.z < -1) continue
        const x = (scratchVec.x * 0.5 + 0.5) * width
        const y = (-scratchVec.y * 0.5 + 0.5) * height
        if (x < -40 || x > width + 40 || y < 50 || y > height - 80) continue

        labels.push({
          id,
          name: CELESTIAL_FACTS[id].name,
          x: Math.round(x),
          y: Math.round(y),
          opacity: Number(fade.toFixed(2)),
          accentColor: CELESTIAL_FACTS[id].accentColor,
        })
      }

      return labels
    },

    dispose() {
      for (const tex of texturesToDispose) tex.dispose()
      texturesToDispose.length = 0
      root.traverse((obj) => {
        if (obj instanceof THREE.Mesh || obj instanceof THREE.LineLoop) {
          obj.geometry.dispose()
          if (Array.isArray(obj.material)) {
            obj.material.forEach((m) => m.dispose())
          } else {
            obj.material.dispose()
          }
        }
      })
      sunCoronaMat?.dispose()
    },
  }
}
