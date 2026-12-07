const SOFTWARE_RENDERER_RE =
  /swiftshader|llvmpipe|softpipe|software rasterizer|microsoft basic render|mesa offscreen|subzero/i

export interface WebGLCapabilitiesSummary {
  available: boolean
  isSoftwareRenderer: boolean
  rendererName: string
}

let cachedCapabilities: WebGLCapabilitiesSummary | null = null

export function isSoftwareRendererName(rendererName: string): boolean {
  return SOFTWARE_RENDERER_RE.test(rendererName)
}

export function getWebGLCapabilities(): WebGLCapabilitiesSummary {
  if (cachedCapabilities) return cachedCapabilities
  if (typeof document === 'undefined') {
    cachedCapabilities = { available: false, isSoftwareRenderer: false, rendererName: '' }
    return cachedCapabilities
  }

  try {
    const canvas = document.createElement('canvas')
    const gl =
      canvas.getContext('webgl2', { failIfMajorPerformanceCaveat: false }) ||
      canvas.getContext('webgl', { failIfMajorPerformanceCaveat: false }) ||
      canvas.getContext('experimental-webgl')

    if (!gl) {
      cachedCapabilities = { available: false, isSoftwareRenderer: false, rendererName: '' }
      return cachedCapabilities
    }

    const webgl = gl as WebGLRenderingContext
    let rendererName = ''
    try {
      const dbg = webgl.getExtension('WEBGL_debug_renderer_info')
      rendererName = dbg
        ? String(webgl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || '')
        : String(webgl.getParameter(webgl.RENDERER) || '')
    } catch {
      rendererName = ''
    }

    // Release probe context promptly so we never accumulate idle WebGL contexts
    try {
      webgl.getExtension('WEBGL_lose_context')?.loseContext()
    } catch {
      // Ignore cleanup errors on browsers without WEBGL_lose_context
    }

    cachedCapabilities = {
      available: true,
      isSoftwareRenderer: isSoftwareRendererName(rendererName),
      rendererName,
    }
    return cachedCapabilities
  } catch {
    cachedCapabilities = { available: false, isSoftwareRenderer: false, rendererName: '' }
    return cachedCapabilities
  }
}

export function isWebGLAvailable(): boolean {
  return getWebGLCapabilities().available
}

export function isSoftwareWebGL(): boolean {
  return getWebGLCapabilities().isSoftwareRenderer
}

export function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

