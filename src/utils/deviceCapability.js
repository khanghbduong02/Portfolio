// Checks whether this device can run the Three.js orbit smoothly.
// Weak devices, touch-only phones, reduced-motion users and software
// renderers get the lightweight CSS orbit instead.
export const supportsThreeOrbit = () => {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') return false

  try {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return false
    if (navigator.connection?.saveData) return false

    const cores = navigator.hardwareConcurrency
    if (typeof cores === 'number' && cores > 0 && cores < 4) return false

    const memory = navigator.deviceMemory
    if (typeof memory === 'number' && memory > 0 && memory < 4) return false

    const touchPhone =
      window.matchMedia?.('(pointer: coarse)').matches &&
      /Mobi|Android|iPhone|iPad|iPod/i.test(navigator.userAgent || '')
    if (touchPhone) return false

    const canvas = document.createElement('canvas')
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl')
    if (!gl) return false

    const debugInfo = gl.getExtension('WEBGL_debug_renderer_info')
    const rendererName = debugInfo
      ? String(gl.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL) || '')
      : ''
    gl.getExtension('WEBGL_lose_context')?.loseContext()

    if (/swiftshader|llvmpipe|software|microsoft basic render/i.test(rendererName)) {
      return false
    }

    return true
  } catch {
    return false
  }
}
