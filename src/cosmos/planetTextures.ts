import * as THREE from 'three'
import type { CelestialBodyId } from '../core/astronomy/types'

/**
 * Deterministic seeded PRNG (Mulberry32) so procedural planetary features
 * (craters, cloud belts, storms, maria) look identical and authentic every load.
 */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  aniso = 8,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.wrapS = THREE.RepeatWrapping
  tex.wrapT = THREE.ClampToEdgeWrapping
  tex.minFilter = THREE.LinearMipmapLinearFilter
  tex.magFilter = THREE.LinearFilter
  tex.generateMipmaps = true
  tex.anisotropy = aniso
  tex.needsUpdate = true
  return tex
}

function drawCraters(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  rand: () => number,
  count: number,
  darkColor: string,
  rimColor: string,
): void {
  for (let i = 0; i < count; i++) {
    const cx = rand() * w
    const cy = h * (0.08 + rand() * 0.84)
    const r = (1.8 + Math.pow(rand(), 2.6) * 20) * (w / 512)
    // Rim highlight
    ctx.beginPath()
    ctx.arc(cx + r * 0.14, cy + r * 0.14, r * 1.06, 0, Math.PI * 2)
    ctx.fillStyle = rimColor
    ctx.fill()
    // Basin floor
    ctx.beginPath()
    ctx.arc(cx, cy, r, 0, Math.PI * 2)
    ctx.fillStyle = darkColor
    ctx.fill()
  }
}

export function createPlanetTexture(
  id: Exclude<CelestialBodyId, 'sun' | 'earth'>,
  highRes = true,
  aniso = 8,
): THREE.CanvasTexture {
  const w = highRes ? 1024 : 512
  const h = highRes ? 512 : 256
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')!

  switch (id) {
    case 'moon': {
      const rand = mulberry32(101)
      ctx.fillStyle = '#aeb4bd'
      ctx.fillRect(0, 0, w, h)
      // Lunar basaltic maria (large dark volcanic basins)
      for (let i = 0; i < 22; i++) {
        const x = rand() * w
        const y = h * (0.18 + rand() * 0.64)
        const rx = (28 + rand() * 75) * (w / 512)
        const ry = rx * (0.55 + rand() * 0.45)
        const g = ctx.createRadialGradient(x, y, rx * 0.1, x, y, rx)
        g.addColorStop(0, 'rgba(66, 72, 82, 0.56)')
        g.addColorStop(0.7, 'rgba(78, 84, 94, 0.25)')
        g.addColorStop(1, 'rgba(78, 84, 94, 0)')
        ctx.fillStyle = g
        ctx.beginPath()
        ctx.ellipse(x, y, rx, ry, rand() * Math.PI, 0, Math.PI * 2)
        ctx.fill()
      }
      // Bright highland mottling
      for (let i = 0; i < 160; i++) {
        const x = rand() * w
        const y = rand() * h
        const r = (4 + rand() * 18) * (w / 512)
        ctx.fillStyle =
          rand() > 0.5 ? 'rgba(222,226,232,0.12)' : 'rgba(84,90,98,0.14)'
        ctx.beginPath()
        ctx.arc(x, y, r, 0, Math.PI * 2)
        ctx.fill()
      }
      drawCraters(ctx, w, h, rand, 180, 'rgba(82,86,94,0.42)', 'rgba(224,228,234,0.28)')
      break
    }

    case 'mercury': {
      const rand = mulberry32(202)
      ctx.fillStyle = '#8b8782'
      ctx.fillRect(0, 0, w, h)
      for (let i = 0; i < 120; i++) {
        const x = rand() * w
        const y = rand() * h
        const r = (6 + rand() * 26) * (w / 512)
        ctx.fillStyle =
          rand() > 0.5 ? 'rgba(176,170,162,0.15)' : 'rgba(74,70,66,0.2)'
        ctx.beginPath()
        ctx.arc(x, y, r, 0, Math.PI * 2)
        ctx.fill()
      }
      drawCraters(ctx, w, h, rand, 240, 'rgba(62,59,56,0.48)', 'rgba(205,198,188,0.3)')
      break
    }

    case 'venus': {
      const rand = mulberry32(303)
      const base = ctx.createLinearGradient(0, 0, 0, h)
      base.addColorStop(0, '#c8ae7d')
      base.addColorStop(0.25, '#e2c58f')
      base.addColorStop(0.5, '#edd29c')
      base.addColorStop(0.75, '#dcb87c')
      base.addColorStop(1, '#bfa270')
      ctx.fillStyle = base
      ctx.fillRect(0, 0, w, h)
      // Swirling sulfuric acid cloud streaks
      for (let i = 0; i < 90; i++) {
        const y = rand() * h
        const bandH = (4 + rand() * 18) * (h / 256)
        ctx.fillStyle =
          rand() > 0.45
            ? 'rgba(255, 241, 206, 0.16)'
            : 'rgba(164, 122, 68, 0.14)'
        ctx.beginPath()
        ctx.moveTo(0, y)
        const amp = (4 + rand() * 14) * (h / 256)
        for (let x = 0; x <= w; x += w / 16) {
          ctx.lineTo(x, y + Math.sin((x / w) * Math.PI * 2 + i) * amp)
        }
        ctx.lineTo(w, y + bandH)
        ctx.lineTo(0, y + bandH)
        ctx.closePath()
        ctx.fill()
      }
      break
    }

    case 'mars': {
      const rand = mulberry32(404)
      const grad = ctx.createLinearGradient(0, 0, 0, h)
      grad.addColorStop(0, '#c97b54')
      grad.addColorStop(0.5, '#bf643c')
      grad.addColorStop(1, '#a95836')
      ctx.fillStyle = grad
      ctx.fillRect(0, 0, w, h)
      // Dark basaltic plains (Syrtis Major / Acidalia style regions)
      for (let i = 0; i < 36; i++) {
        const x = rand() * w
        const y = h * (0.14 + rand() * 0.72)
        const rx = (22 + rand() * 68) * (w / 512)
        const ry = rx * (0.45 + rand() * 0.4)
        const g = ctx.createRadialGradient(x, y, rx * 0.1, x, y, rx)
        g.addColorStop(0, 'rgba(92, 42, 26, 0.46)')
        g.addColorStop(1, 'rgba(92, 42, 26, 0)')
        ctx.fillStyle = g
        ctx.beginPath()
        ctx.ellipse(x, y, rx, ry, rand() * Math.PI, 0, Math.PI * 2)
        ctx.fill()
      }
      // Ochre dust basins
      for (let i = 0; i < 40; i++) {
        const x = rand() * w
        const y = h * (0.12 + rand() * 0.76)
        const r = (14 + rand() * 38) * (w / 512)
        ctx.fillStyle = 'rgba(232, 152, 102, 0.18)'
        ctx.beginPath()
        ctx.arc(x, y, r, 0, Math.PI * 2)
        ctx.fill()
      }
      drawCraters(ctx, w, h, rand, 75, 'rgba(84,38,24,0.28)', 'rgba(234,158,112,0.18)')
      // Crisp polar ice caps
      const northCap = ctx.createLinearGradient(0, 0, 0, h * 0.1)
      northCap.addColorStop(0, '#f3f5f8')
      northCap.addColorStop(0.65, 'rgba(240,242,246,0.75)')
      northCap.addColorStop(1, 'rgba(240,242,246,0)')
      ctx.fillStyle = northCap
      ctx.fillRect(0, 0, w, h * 0.1)

      const southCap = ctx.createLinearGradient(0, h, 0, h * 0.91)
      southCap.addColorStop(0, '#f0f2f6')
      southCap.addColorStop(0.65, 'rgba(236,240,245,0.68)')
      southCap.addColorStop(1, 'rgba(236,240,245,0)')
      ctx.fillStyle = southCap
      ctx.fillRect(0, h * 0.91, w, h * 0.09)
      break
    }

    case 'jupiter': {
      const rand = mulberry32(505)
      const bands: Array<[number, string]> = [
        [0.0, '#7c7066'],
        [0.12, '#b99c7c'],
        [0.2, '#e3d2b9'],
        [0.29, '#b8774e'],
        [0.37, '#ead9bf'],
        [0.45, '#d5a87e'],
        [0.52, '#efe2cc'],
        [0.6, '#b76c44'],
        [0.69, '#e0cbb0'],
        [0.78, '#9f7f64'],
        [0.88, '#b9a087'],
        [1.0, '#756a62'],
      ]
      const g = ctx.createLinearGradient(0, 0, 0, h)
      for (const [stop, color] of bands) g.addColorStop(stop, color)
      ctx.fillStyle = g
      ctx.fillRect(0, 0, w, h)

      // Turbulent ammonia jet stream waves
      for (let i = 0; i < 85; i++) {
        const y = h * (0.06 + rand() * 0.88)
        const thick = (2 + rand() * 7) * (h / 256)
        ctx.fillStyle =
          rand() > 0.5 ? 'rgba(255,244,226,0.2)' : 'rgba(148,84,48,0.18)'
        ctx.beginPath()
        ctx.moveTo(0, y)
        const freq = 2 + Math.floor(rand() * 4)
        const amp = (1.5 + rand() * 5) * (h / 256)
        for (let x = 0; x <= w; x += w / 32) {
          ctx.lineTo(x, y + Math.sin((x / w) * Math.PI * 2 * freq + i) * amp)
        }
        ctx.lineTo(w, y + thick)
        ctx.lineTo(0, y + thick)
        ctx.closePath()
        ctx.fill()
      }

      // Iconic Great Red Spot anticyclone in southern tropical belt
      const spotX = w * 0.62
      const spotY = h * 0.64
      const rx = w * 0.058
      const ry = h * 0.044
      const spotGrad = ctx.createRadialGradient(spotX, spotY, rx * 0.1, spotX, spotY, rx)
      spotGrad.addColorStop(0, '#c85832')
      spotGrad.addColorStop(0.55, '#b64c2c')
      spotGrad.addColorStop(0.82, '#e2a37d')
      spotGrad.addColorStop(1, 'rgba(226,163,125,0)')
      ctx.fillStyle = spotGrad
      ctx.beginPath()
      ctx.ellipse(spotX, spotY, rx, ry, -0.06, 0, Math.PI * 2)
      ctx.fill()
      break
    }

    case 'saturn': {
      const rand = mulberry32(606)
      const g = ctx.createLinearGradient(0, 0, 0, h)
      g.addColorStop(0, '#9e9176')
      g.addColorStop(0.16, '#cfb98c')
      g.addColorStop(0.32, '#e8d7ae')
      g.addColorStop(0.48, '#d9c294')
      g.addColorStop(0.64, '#ecdcb5')
      g.addColorStop(0.82, '#c8b284')
      g.addColorStop(1, '#92856c')
      ctx.fillStyle = g
      ctx.fillRect(0, 0, w, h)
      for (let i = 0; i < 45; i++) {
        const y = rand() * h
        ctx.fillStyle =
          rand() > 0.5 ? 'rgba(255,248,224,0.12)' : 'rgba(156,132,92,0.12)'
        ctx.fillRect(0, y, w, (1.5 + rand() * 5) * (h / 256))
      }
      break
    }

    case 'uranus': {
      const g = ctx.createLinearGradient(0, 0, 0, h)
      g.addColorStop(0, '#9ce7f0')
      g.addColorStop(0.28, '#83dce8')
      g.addColorStop(0.52, '#73d0df')
      g.addColorStop(0.78, '#85dde9')
      g.addColorStop(1, '#9be5ef')
      ctx.fillStyle = g
      ctx.fillRect(0, 0, w, h)
      ctx.fillStyle = 'rgba(218, 252, 255, 0.14)'
      ctx.fillRect(0, h * 0.22, w, h * 0.08)
      ctx.fillRect(0, h * 0.68, w, h * 0.06)
      break
    }

    case 'neptune': {
      const rand = mulberry32(808)
      const g = ctx.createLinearGradient(0, 0, 0, h)
      g.addColorStop(0, '#2a4fb3')
      g.addColorStop(0.26, '#3463d6')
      g.addColorStop(0.5, '#2b58cc')
      g.addColorStop(0.75, '#3b6fe0')
      g.addColorStop(1, '#25449c')
      ctx.fillStyle = g
      ctx.fillRect(0, 0, w, h)
      // High-altitude pale methane cirrus bands
      for (let i = 0; i < 28; i++) {
        const y = h * (0.14 + rand() * 0.72)
        const x = rand() * w
        const len = (40 + rand() * 140) * (w / 512)
        ctx.fillStyle = 'rgba(176, 218, 255, 0.22)'
        ctx.fillRect(x, y, len, (1.2 + rand() * 2.5) * (h / 256))
      }
      // Subtle dark anticyclonic storm oval
      const sg = ctx.createRadialGradient(w * 0.38, h * 0.58, 4, w * 0.38, h * 0.58, w * 0.045)
      sg.addColorStop(0, 'rgba(18, 34, 96, 0.62)')
      sg.addColorStop(1, 'rgba(18, 34, 96, 0)')
      ctx.fillStyle = sg
      ctx.beginPath()
      ctx.ellipse(w * 0.38, h * 0.58, w * 0.045, h * 0.032, 0, 0, Math.PI * 2)
      ctx.fill()
      break
    }
  }

  return finalizeTexture(canvas, aniso)
}

/**
 * Generates radial 1D-striped RGBA ring texture for Saturn (C, B, Cassini Division, A, Encke gap).
 */
export function createSaturnRingTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 16
  const ctx = canvas.getContext('2d')!
  ctx.clearRect(0, 0, 512, 16)

  for (let x = 0; x < 512; x++) {
    const t = x / 511 // 0 = inner radius, 1 = outer radius
    let alpha = 0
    let r = 216
    let g = 198
    let b = 164

    if (t > 0.04 && t < 0.22) {
      // Translucent C ring
      alpha = 0.22 + 0.1 * Math.sin(t * 95)
      r = 168
      g = 154
      b = 132
    } else if (t >= 0.22 && t < 0.62) {
      // Bright dense B ring
      alpha = 0.72 + 0.18 * Math.sin(t * 140) + 0.08 * Math.cos(t * 290)
      r = 232
      g = 214
      b = 178
    } else if (t >= 0.62 && t < 0.69) {
      // Prominent Cassini Division gap
      alpha = 0.06
    } else if (t >= 0.69 && t < 0.96) {
      // Outer A ring with Encke gap
      if (t > 0.87 && t < 0.895) {
        alpha = 0.08
      } else {
        alpha = 0.56 + 0.12 * Math.sin(t * 180)
        r = 212
        g = 198
        b = 170
      }
    }

    ctx.fillStyle = `rgba(${r},${g},${b},${Math.max(0, Math.min(1, alpha)).toFixed(3)})`
    ctx.fillRect(x, 0, 1, 16)
  }

  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.wrapS = THREE.ClampToEdgeWrapping
  tex.wrapT = THREE.ClampToEdgeWrapping
  tex.needsUpdate = true
  return tex
}

/**
 * Radial glow sprite texture for the Sun's restrained corona.
 */
export function createSunCoronaTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = 256
  canvas.height = 256
  const ctx = canvas.getContext('2d')!
  const grad = ctx.createRadialGradient(128, 128, 18, 128, 128, 128)
  grad.addColorStop(0, 'rgba(255, 246, 214, 0.95)')
  grad.addColorStop(0.22, 'rgba(255, 206, 118, 0.58)')
  grad.addColorStop(0.5, 'rgba(255, 148, 56, 0.18)')
  grad.addColorStop(0.78, 'rgba(255, 110, 36, 0.04)')
  grad.addColorStop(1, 'rgba(255, 90, 20, 0)')
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, 256, 256)
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.needsUpdate = true
  return tex
}
