export function parseHex(hex) {
  const r = Number.parseInt(hex.slice(1, 3), 16)
  const g = Number.parseInt(hex.slice(3, 5), 16)
  const b = Number.parseInt(hex.slice(5, 7), 16)
  return [r, g, b]
}

export function srgbChannels(hex) {
  return parseHex(hex).map((v) => v / 255)
}

export function linearizeChannel(channel) {
  return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4
}

export function relativeLuminance(hex) {
  const [r, g, b] = srgbChannels(hex).map(linearizeChannel)
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

export function contrastRatio(foregroundHex, backgroundHex) {
  const l1 = relativeLuminance(foregroundHex)
  const l2 = relativeLuminance(backgroundHex)
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05)
}

// sRGB linear light to OKLab (CSS Color 4 matrix, D65).
function linearToOklab([r, g, b]) {
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b)
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b)
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b)
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ]
}

const toLinear = (hex) => srgbChannels(hex).map(linearizeChannel)

export function hexToOklch(hex) {
  const [L, a, bv] = linearToOklab(toLinear(hex))
  const C = Math.hypot(a, bv)
  let h = (Math.atan2(bv, a) * 180) / Math.PI
  if (h < 0) h += 360
  return {
    l: Number(L.toFixed(4)),
    c: Number(C.toFixed(4)),
    h: Number((C < 0.0001 ? 0 : h).toFixed(2)),
  }
}

// Machado, Oliveira and Fernandes (2009) full-severity dichromacy matrices, applied in linear light.
const VISION = {
  normal: [[1, 0, 0], [0, 1, 0], [0, 0, 1]],
  protan: [[0.152286, 1.052583, -0.204868], [0.114503, 0.786281, 0.099216], [-0.003882, -0.048116, 1.051998]],
  deutan: [[0.367322, 0.860646, -0.227968], [0.280085, 0.672501, 0.047413], [-0.01182, 0.04294, 0.968881]],
  tritan: [[1.255528, -0.076749, -0.178779], [-0.078411, 0.930809, 0.147602], [0.004733, 0.691367, 0.3039]],
}
export const VISION_TYPES = Object.keys(VISION)

// OKLab distance x 100 between two colors as seen with the given color vision.
export function perceivedDistance(hexA, hexB, vision) {
  const [a, b] = [hexA, hexB].map((hex) => {
    const rgb = toLinear(hex)
    const seen = VISION[vision].map((row) => row.reduce((sum, k, i) => sum + k * rgb[i], 0))
    return linearToOklab(seen.map((v) => Math.min(1, Math.max(0, v))))
  })
  return 100 * Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])
}

// SAPC 0.0.98G-4g APCA contrast metric (advisory perceptual metric paired with WCAG 2.2).
export function apcaContrast(textHex, bgHex) {
  const yFromHex = (hex) => {
    const [r, g, b] = srgbChannels(hex).map((c) => c ** 2.4)
    let y = 0.2126729 * r + 0.7151522 * g + 0.072175 * b
    if (y < 0.022) y += (0.022 - y) ** 1.414
    return y
  }
  const txtY = yFromHex(textHex)
  const bgY = yFromHex(bgHex)
  if (Math.abs(bgY - txtY) < 0.0005) return 0
  let sapc = 0
  if (bgY > txtY) {
    sapc = (bgY ** 0.56 - txtY ** 0.57) * 1.14
    return sapc < 0.1 ? 0 : Number(((sapc - 0.027) * 100).toFixed(1))
  }
  sapc = (bgY ** 0.65 - txtY ** 0.62) * 1.14
  return sapc > -0.1 ? 0 : Number(((sapc + 0.027) * 100).toFixed(1))
}

export function parseCssRgbColor(str) {
  if (typeof str !== 'string') throw new TypeError(`Expected CSS color string, got ${typeof str}`)
  const m = str.trim().match(/^rgb\(\s*(\d{1,3})\s+(\d{1,3})\s+(\d{1,3})(?:\s*\/\s*(0(?:\.\d+)?|1(?:\.0+)?|\.\d+))?\s*\)$/)
  if (!m) throw new RangeError(`Invalid CSS rgb() color: ${str}`)
  const [r, g, b] = [Number(m[1]), Number(m[2]), Number(m[3])]
  if (r > 255 || g > 255 || b > 255) throw new RangeError(`RGB channel out of range in: ${str}`)
  const alpha = m[4] === undefined ? 1 : Number(m[4])
  if (!Number.isFinite(alpha) || alpha < 0 || alpha > 1) throw new RangeError(`Alpha out of range in: ${str}`)
  return { r, g, b, alpha }
}

export function rgbaToHex8({ r, g, b, alpha }) {
  if (alpha <= 0) return 'transparent'
  const hex2 = (n) => n.toString(16).padStart(2, '0')
  const aByte = alpha >= 1 ? '' : hex2(Math.round(alpha * 255))
  return `#${hex2(r)}${hex2(g)}${hex2(b)}${aByte}`
}

function splitShadowLayers(str) {
  const parts = []
  let depth = 0
  let start = 0
  for (let i = 0; i < str.length; i++) {
    const ch = str[i]
    if (ch === '(') depth++
    else if (ch === ')') depth = Math.max(0, depth - 1)
    else if (ch === ',' && depth === 0) {
      parts.push(str.slice(start, i).trim())
      start = i + 1
    }
  }
  parts.push(str.slice(start).trim())
  if (parts.some((p) => p.length === 0)) {
    throw new RangeError(`Empty layer in CSS shadow list: ${str}`)
  }
  return parts
}

function parsePxToken(token, label) {
  if (token === '0') return 0
  const m = token.match(/^(-?\d+(?:\.\d+)?)px$/)
  if (!m) throw new RangeError(`Expected pixel length for ${label}, got ${token}`)
  return Number(m[1])
}

export function parseCssShadowList(str) {
  if (typeof str !== 'string' || !str.trim()) throw new TypeError(`Invalid CSS shadow list: ${String(str)}`)
  return splitShadowLayers(str).map((layer) => {
    const colorMatch = layer.match(/(rgb\([^)]+\))$/)
    if (!colorMatch) throw new RangeError(`Missing rgb(...) color in shadow layer: ${layer}`)
    const color = parseCssRgbColor(colorMatch[1])
    const prefixTokens = layer.slice(0, colorMatch.index).trim().split(/\s+/).filter(Boolean)
    const inset = prefixTokens[0] === 'inset'
    const dims = inset ? prefixTokens.slice(1) : prefixTokens
    if (dims.length < 2 || dims.length > 4) throw new RangeError(`Expected 2..4 lengths in shadow: ${layer}`)
    const [x, y, blur, spread] = [
      parsePxToken(dims[0], 'offsetX'),
      parsePxToken(dims[1], 'offsetY'),
      dims[2] !== undefined ? parsePxToken(dims[2], 'blur') : 0,
      dims[3] !== undefined ? parsePxToken(dims[3], 'spread') : 0,
    ]
    if (blur < 0) throw new RangeError(`Negative shadow blur radius in layer: ${layer}`)
    return { inset, x, y, blur, spread, color }
  })
}
