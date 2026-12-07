import * as THREE from 'three'

export interface SonoraSatelliteHandle {
  group: THREE.Group
  hitMesh: THREE.Mesh
  orbitLine: THREE.LineLoop
  orbitRadius: number
  update: (
    deltaSec: number,
    elapsedSec: number,
    cameraPos: THREE.Vector3,
    sunDir: THREE.Vector3,
    reducedMotion: boolean,
  ) => void
  getWorldPosition: (target: THREE.Vector3) => THREE.Vector3
  setHovered: (hovered: boolean) => void
  setVisible: (visible: boolean) => void
  dispose: () => void
}

function createSolarPanelTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = 256
  canvas.height = 128
  const ctx = canvas.getContext('2d')
  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, 256, 128)
    grad.addColorStop(0, '#092238')
    grad.addColorStop(0.5, '#0e3450')
    grad.addColorStop(1, '#071c2e')
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, 256, 128)

    // Photovoltaic cell grid
    ctx.strokeStyle = 'rgba(67, 201, 233, 0.42)'
    ctx.lineWidth = 1.5
    for (let x = 0; x <= 256; x += 32) {
      ctx.beginPath()
      ctx.moveTo(x, 0)
      ctx.lineTo(x, 128)
      ctx.stroke()
    }
    for (let y = 0; y <= 128; y += 32) {
      ctx.beginPath()
      ctx.moveTo(0, y)
      ctx.lineTo(256, y)
      ctx.stroke()
    }
    // Fine emerald bus traces
    ctx.strokeStyle = 'rgba(32, 239, 173, 0.28)'
    ctx.lineWidth = 1
    for (let y = 16; y < 128; y += 32) {
      ctx.beginPath()
      ctx.moveTo(0, y)
      ctx.lineTo(256, y)
      ctx.stroke()
    }
  }
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 4
  return tex
}

function createInsigniaTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = 256
  canvas.height = 128
  const ctx = canvas.getContext('2d')
  if (ctx) {
    ctx.fillStyle = '#0e1821'
    ctx.fillRect(0, 0, 256, 128)

    ctx.strokeStyle = 'rgba(32, 239, 173, 0.72)'
    ctx.lineWidth = 3
    ctx.strokeRect(8, 8, 240, 112)

    // Emblem circle
    ctx.beginPath()
    ctx.arc(48, 64, 22, 0, Math.PI * 2)
    ctx.strokeStyle = '#20efad'
    ctx.lineWidth = 3
    ctx.stroke()

    ctx.fillStyle = '#20efad'
    ctx.font = 'bold 24px sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText('S', 48, 65)

    // Insignia lettering
    ctx.textAlign = 'left'
    ctx.fillStyle = '#eef8fa'
    ctx.font = 'bold 24px monospace'
    ctx.fillText('SONORA-01', 82, 54)

    ctx.fillStyle = '#43c9e9'
    ctx.font = '13px monospace'
    ctx.fillText('ORBITAL COMMS', 84, 80)
  }
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 4
  return tex
}

/**
 * Builds SONORA-01: a genuine 3D metallic orbital communications satellite
 * integrated cleanly into Three.js with low draw-call cost for 200Hz performance.
 */
export function createSonoraSatellite(): SonoraSatelliteHandle {
  const ORBIT_RADIUS = 1.245
  const INCLINATION_Z = 0.42 // ~24 deg orbital inclination matching orbital telemetry ring
  const INCLINATION_X = 0.24

  // Pre-compute inclined orbital quaternion once (zero per-frame GC!)
  const orbitEuler = new THREE.Euler(INCLINATION_X, 0, INCLINATION_Z, 'XYZ')
  const orbitQuat = new THREE.Quaternion().setFromEuler(orbitEuler)

  // Visible delicate orbital trajectory ring aligned identically with SONORA-01
  const curve = new THREE.EllipseCurve(0, 0, ORBIT_RADIUS, ORBIT_RADIUS, 0, Math.PI * 2, false, 0)
  const pts2d = curve.getPoints(180)
  const pts3d = pts2d.map((p) => new THREE.Vector3(p.x, 0, p.y).applyQuaternion(orbitQuat))
  const orbitGeo = new THREE.BufferGeometry().setFromPoints(pts3d)
  const orbitMat = new THREE.LineBasicMaterial({
    color: 0x43c9e9,
    transparent: true,
    opacity: 0.14,
    depthWrite: false,
  })
  const orbitLine = new THREE.LineLoop(orbitGeo, orbitMat)

  const root = new THREE.Group()
  root.name = 'SONORA-01'

  const craft = new THREE.Group()
  root.add(craft)

  // Shared materials (low GPU state switches)
  const titaniumMat = new THREE.MeshStandardMaterial({
    color: 0xb9c9d4,
    metalness: 0.84,
    roughness: 0.28,
  })
  const darkHullMat = new THREE.MeshStandardMaterial({
    color: 0x162430,
    metalness: 0.72,
    roughness: 0.36,
  })
  const goldFoilMat = new THREE.MeshStandardMaterial({
    color: 0xd9a84e,
    metalness: 0.88,
    roughness: 0.26,
  })
  const solarTex = createSolarPanelTexture()
  const solarMat = new THREE.MeshStandardMaterial({
    map: solarTex,
    metalness: 0.55,
    roughness: 0.22,
    emissive: new THREE.Color(0x092434),
    emissiveIntensity: 0.45,
  })
  const insigniaTex = createInsigniaTexture()
  const insigniaMat = new THREE.MeshStandardMaterial({
    map: insigniaTex,
    metalness: 0.3,
    roughness: 0.35,
    emissive: new THREE.Color(0x165e54),
    emissiveIntensity: 0.4,
  })
  const emeraldGlowMat = new THREE.MeshBasicMaterial({
    color: 0x20efad,
    toneMapped: false,
  })
  const cyanGlowMat = new THREE.MeshBasicMaterial({
    color: 0x43c9e9,
    toneMapped: false,
  })

  // 1. Hexagonal Central Bus + Thermal Gold Foil Core
  const busGeo = new THREE.CylinderGeometry(0.55, 0.55, 1.35, 6)
  busGeo.rotateZ(Math.PI / 2)
  const busMesh = new THREE.Mesh(busGeo, titaniumMat)
  craft.add(busMesh)

  const foilCoreGeo = new THREE.CylinderGeometry(0.57, 0.57, 0.55, 6)
  foilCoreGeo.rotateZ(Math.PI / 2)
  const foilMesh = new THREE.Mesh(foilCoreGeo, goldFoilMat)
  craft.add(foilMesh)

  // Panoramic Observation Cupola Dome (faces Earth along -Z in local craft frame!)
  const cupolaFrameGeo = new THREE.CylinderGeometry(0.32, 0.38, 0.16, 12)
  cupolaFrameGeo.rotateX(Math.PI / 2)
  const cupolaFrame = new THREE.Mesh(cupolaFrameGeo, darkHullMat)
  cupolaFrame.position.set(0, 0, -0.52)
  craft.add(cupolaFrame)

  const cupolaGlassGeo = new THREE.SphereGeometry(0.28, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.55)
  cupolaGlassGeo.rotateX(-Math.PI / 2)
  const cupolaGlass = new THREE.Mesh(
    cupolaGlassGeo,
    new THREE.MeshStandardMaterial({
      color: 0x2496b5,
      emissive: new THREE.Color(0x104c5c),
      emissiveIntensity: 0.75,
      metalness: 0.9,
      roughness: 0.08,
    }),
  )
  cupolaGlass.position.set(0, 0, -0.56)
  craft.add(cupolaGlass)

  // SONORA-01 Insignia Plate on upper hull
  const plateGeo = new THREE.PlaneGeometry(0.82, 0.41)
  const plateTop = new THREE.Mesh(plateGeo, insigniaMat)
  plateTop.position.set(0, 0.505, 0)
  plateTop.rotation.x = -Math.PI / 2
  craft.add(plateTop)

  // 2. Twin Articulated Solar Wing Arrays
  const wingStrutGeo = new THREE.CylinderGeometry(0.045, 0.045, 3.8, 8)
  wingStrutGeo.rotateZ(Math.PI / 2)
  const wingStrut = new THREE.Mesh(wingStrutGeo, titaniumMat)
  craft.add(wingStrut)

  const panelFrameGeo = new THREE.BoxGeometry(1.55, 0.045, 0.78)
  const panelCellGeo = new THREE.BoxGeometry(1.48, 0.055, 0.72)

  for (const side of [-1, 1]) {
    const innerFrame = new THREE.Mesh(panelFrameGeo, darkHullMat)
    innerFrame.position.set(side * 1.48, 0, 0)
    craft.add(innerFrame)
    const innerCells = new THREE.Mesh(panelCellGeo, solarMat)
    innerCells.position.set(side * 1.48, 0, 0)
    craft.add(innerCells)

    const outerFrame = new THREE.Mesh(panelFrameGeo, darkHullMat)
    outerFrame.position.set(side * 3.12, 0, 0)
    craft.add(outerFrame)
    const outerCells = new THREE.Mesh(panelCellGeo, solarMat)
    outerCells.position.set(side * 3.12, 0, 0)
    craft.add(outerCells)

    // Wingtip emerald navigation strobe
    const strobe = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 10), emeraldGlowMat)
    strobe.position.set(side * 3.92, 0.04, 0)
    craft.add(strobe)
  }

  // 3. High-Gain Parabolic Communications Dish + Feed Horn + Dipole Array
  const dishPoints = [
    new THREE.Vector2(0.01, 0),
    new THREE.Vector2(0.16, 0.03),
    new THREE.Vector2(0.32, 0.11),
    new THREE.Vector2(0.45, 0.24),
  ]
  const dishGeo = new THREE.LatheGeometry(dishPoints, 18)
  const dishMesh = new THREE.Mesh(dishGeo, titaniumMat)
  dishMesh.position.set(0, 0.62, 0.15)
  dishMesh.rotation.x = 0.35
  craft.add(dishMesh)

  const feedHorn = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.035, 0.32, 8), goldFoilMat)
  feedHorn.position.set(0, 0.79, 0.21)
  feedHorn.rotation.x = 0.35
  craft.add(feedHorn)

  const feedTip = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 8), cyanGlowMat)
  feedTip.position.set(0, 0.94, 0.26)
  craft.add(feedTip)

  // Secondary ventral telemetry antenna
  const whipGeo = new THREE.CylinderGeometry(0.014, 0.022, 0.72, 6)
  const whip = new THREE.Mesh(whipGeo, titaniumMat)
  whip.position.set(0.3, -0.78, -0.1)
  craft.add(whip)

  // 4. Subtle Emerald Orbital Beacon Halo (brightens smoothly on hover)
  const hoverRingGeo = new THREE.RingGeometry(1.1, 1.24, 32)
  const hoverRingMat = new THREE.MeshBasicMaterial({
    color: 0x20efad,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.22,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  })
  const hoverRing = new THREE.Mesh(hoverRingGeo, hoverRingMat)
  root.add(hoverRing)

  // 5. Generous invisible hit sphere for effortless hover/click detection across zoom levels
  const hitGeo = new THREE.SphereGeometry(2.4, 12, 12)
  const hitMat = new THREE.MeshBasicMaterial({ visible: false })
  const hitMesh = new THREE.Mesh(hitGeo, hitMat)
  hitMesh.name = 'SONORA-01-HIT'
  root.add(hitMesh)

  // Start SONORA-01 in a discoverable orbital position over Europe / Atlantic
  let orbitAngle = 0.58
  let isHovered = false
  const scratchPos = new THREE.Vector3()
  const scratchOrigin = new THREE.Vector3(0, 0, 0)

  const updatePosition = () => {
    scratchPos
      .set(
        Math.cos(orbitAngle) * ORBIT_RADIUS,
        0,
        Math.sin(orbitAngle) * ORBIT_RADIUS,
      )
      .applyQuaternion(orbitQuat)
    root.position.copy(scratchPos)
    // Keep observation cupola / nadir facing Earth smoothly
    craft.lookAt(scratchOrigin)
  }

  updatePosition()

  return {
    group: root,
    hitMesh,
    orbitLine,
    orbitRadius: ORBIT_RADIUS,
    update(deltaSec, elapsedSec, cameraPos, _sunDir, reducedMotion) {
      if (!reducedMotion) {
        orbitAngle += deltaSec * 0.055 // Believable continuous LEO orbital motion
      }
      updatePosition()

      // Scale smoothly across camera zoom levels so SONORA-01 stays discoverable yet realistic
      const distToCam = cameraPos.distanceTo(root.position)
      const baseScale = THREE.MathUtils.clamp(distToCam * 0.0145, 0.015, 0.036)
      const hoverBoost = isHovered ? 1.18 : 1.0
      root.scale.setScalar(baseScale * hoverBoost)

      // Keep subtle hover beacon facing the camera
      hoverRing.lookAt(cameraPos)
      const pulse = reducedMotion ? 0.5 : 0.5 + 0.5 * Math.sin(elapsedSec * 3.4)
      hoverRingMat.opacity = isHovered ? 0.62 + pulse * 0.25 : 0.16 + pulse * 0.14
      orbitMat.opacity = isHovered ? 0.36 : 0.13
    },
    getWorldPosition(target: THREE.Vector3) {
      return target.copy(root.position)
    },
    setHovered(hovered: boolean) {
      isHovered = hovered
    },
    setVisible(visible: boolean) {
      root.visible = visible
      orbitLine.visible = visible
    },
    dispose() {
      orbitGeo.dispose()
      orbitMat.dispose()
      solarTex.dispose()
      insigniaTex.dispose()
      root.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry.dispose()
          if (Array.isArray(obj.material)) {
            obj.material.forEach((m) => m.dispose())
          } else {
            obj.material.dispose()
          }
        }
      })
    },
  }
}
