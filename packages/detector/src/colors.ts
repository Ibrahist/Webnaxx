// SPDX-License-Identifier: MIT
import type { ColorRole, ColorSample, DetectedColor } from './types.js'

export interface RgbColor {
  r: number
  g: number
  b: number
  a: number
}

export interface LabColor {
  l: number
  a: number
  b: number
}

const CHANNEL_WEIGHTS = {
  background: 1.0,
  text: 1.35,
  border: 0.7,
  variable: 0.9,
} as const

function clampByte(v: number): number {
  return Math.max(0, Math.min(255, Math.round(v)))
}

function linearToSrgbByte(c: number): number {
  const clamped = Math.max(0, Math.min(1, c))
  const srgb = clamped <= 0.0031308 ? 12.92 * clamped : 1.055 * clamped ** (1 / 2.4) - 0.055
  return clampByte(srgb * 255)
}

function srgbUnitToLinear(v: number): number {
  const sign = v < 0 ? -1 : 1
  const abs = Math.abs(v)
  return abs <= 0.04045 ? v / 12.92 : sign * ((abs + 0.055) / 1.055) ** 2.4
}

function parseAlpha(raw: string | undefined): number | null {
  if (raw === undefined) return 1
  if (raw === 'none') return 0
  const val = raw.endsWith('%') ? Number(raw.slice(0, -1)) / 100 : Number(raw)
  return Number.isFinite(val) ? Math.max(0, Math.min(1, val)) : null
}

function parseComponent(raw: string, percentScale: number): number | null {
  if (raw === 'none') return 0
  const val = raw.endsWith('%') ? (Number(raw.slice(0, -1)) / 100) * percentScale : Number(raw)
  return Number.isFinite(val) ? val : null
}

function parseAngleDegrees(raw: string): number | null {
  if (raw === 'none') return 0
  const m = /^([+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?)(deg|rad|grad|turn)?$/.exec(raw)
  if (!m) return null
  const num = Number(m[1])
  if (!Number.isFinite(num)) return null
  switch (m[2]) {
    case 'rad':
      return (num * 180) / Math.PI
    case 'grad':
      return num * 0.9
    case 'turn':
      return num * 360
    default:
      return num
  }
}

function xyzD50ToD65(x: number, y: number, z: number): [number, number, number] {
  return [
    0.9554734527042182 * x - 0.023098536874261423 * y + 0.0632593086610217 * z,
    -0.028369706963208136 * x + 1.0099954580058226 * y + 0.021041398966943008 * z,
    0.012314001688319899 * x - 0.020507696433477912 * y + 1.3303659366080753 * z,
  ]
}

function xyzD65ToRgb(x: number, y: number, z: number, a: number): RgbColor {
  const rLin = 3.2409699419045226 * x - 1.537383177570094 * y - 0.4986107602930034 * z
  const gLin = -0.9692436362808796 * x + 1.8759675015077202 * y + 0.04155505740717559 * z
  const bLin = 0.05563007969699366 * x - 0.20397695888897652 * y + 1.0569715142428786 * z
  return {
    r: linearToSrgbByte(rLin),
    g: linearToSrgbByte(gLin),
    b: linearToSrgbByte(bLin),
    a,
  }
}

function oklabToRgb(lVal: number, aVal: number, bVal: number, alpha: number): RgbColor {
  const l_ = lVal + 0.3963377774 * aVal + 0.2158037573 * bVal
  const m_ = lVal - 0.1055613458 * aVal - 0.0638541728 * bVal
  const s_ = lVal - 0.0894841775 * aVal - 1.291485548 * bVal

  const l = l_ * l_ * l_
  const m = m_ * m_ * m_
  const s = s_ * s_ * s_

  const rLin = 4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s
  const gLin = -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s
  const bLin = -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s

  return {
    r: linearToSrgbByte(rLin),
    g: linearToSrgbByte(gLin),
    b: linearToSrgbByte(bLin),
    a: alpha,
  }
}

function labToRgb(lVal: number, aVal: number, bVal: number, alpha: number): RgbColor {
  const kappa = 24389 / 27
  const epsilon = 216 / 24389
  const f1 = (lVal + 16) / 116
  const f0 = aVal / 500 + f1
  const f2 = f1 - bVal / 200

  const xr = f0 ** 3 > epsilon ? f0 ** 3 : (116 * f0 - 16) / kappa
  const yr = lVal > kappa * epsilon ? ((lVal + 16) / 116) ** 3 : lVal / kappa
  const zr = f2 ** 3 > epsilon ? f2 ** 3 : (116 * f2 - 16) / kappa

  const x50 = xr * (0.3457 / 0.3585)
  const y50 = yr
  const z50 = zr * ((1 - 0.3457 - 0.3585) / 0.3585)
  const [x65, y65, z65] = xyzD50ToD65(x50, y50, z50)
  return xyzD65ToRgb(x65, y65, z65, alpha)
}

function splitModernColorArgs(body: string): { parts: string[]; alphaRaw?: string } | null {
  const slashParts = body.split('/')
  if (slashParts.length > 2) return null
  const parts = (slashParts[0] ?? '').trim().split(/\s+/).filter(Boolean)
  const alphaRaw = slashParts[1]?.trim()
  if (slashParts.length === 2 && !alphaRaw) return null
  return { parts, alphaRaw }
}

function parseColorFunction(body: string): RgbColor | null {
  const split = splitModernColorArgs(body)
  if (!split || split.parts.length !== 4) return null
  const alpha = parseAlpha(split.alphaRaw)
  if (alpha === null || alpha < 0.15) return null

  const space = split.parts[0]!
  const c1 = parseComponent(split.parts[1]!, 1)
  const c2 = parseComponent(split.parts[2]!, 1)
  const c3 = parseComponent(split.parts[3]!, 1)
  if (c1 === null || c2 === null || c3 === null) return null

  switch (space) {
    case 'srgb':
      return { r: clampByte(c1 * 255), g: clampByte(c2 * 255), b: clampByte(c3 * 255), a: alpha }
    case 'srgb-linear':
      return { r: linearToSrgbByte(c1), g: linearToSrgbByte(c2), b: linearToSrgbByte(c3), a: alpha }
    case 'display-p3': {
      const r = srgbUnitToLinear(c1)
      const g = srgbUnitToLinear(c2)
      const b = srgbUnitToLinear(c3)
      const x = 0.4865709486482162 * r + 0.26566769316909306 * g + 0.1982172852343625 * b
      const y = 0.2289745640697488 * r + 0.6917385218365064 * g + 0.079286914093745 * b
      const z = 0.04511338185890264 * g + 1.043944368900976 * b
      return xyzD65ToRgb(x, y, z, alpha)
    }
    case 'a98-rgb': {
      const lin = (v: number) => (v < 0 ? -1 : 1) * Math.abs(v) ** (563 / 256)
      const r = lin(c1)
      const g = lin(c2)
      const b = lin(c3)
      const x = 0.5766690429101305 * r + 0.1855582379065463 * g + 0.1882286462349947 * b
      const y = 0.29734497525053605 * r + 0.6273635662554661 * g + 0.07529145849399788 * b
      const z = 0.02703136138641234 * r + 0.07068885253582723 * g + 0.9913375368376388 * b
      return xyzD65ToRgb(x, y, z, alpha)
    }
    case 'prophoto-rgb': {
      const lin = (v: number) => {
        const sign = v < 0 ? -1 : 1
        const abs = Math.abs(v)
        return abs <= 16 / 512 ? v / 16 : sign * abs ** 1.8
      }
      const r = lin(c1)
      const g = lin(c2)
      const b = lin(c3)
      const x50 = 0.7977604896723027 * r + 0.13518583717574031 * g + 0.0313493495815248 * b
      const y50 = 0.2880711282292934 * r + 0.7118432178101014 * g + 0.00008565396060525902 * b
      const z50 = 0.8251046025104601 * b
      const [x65, y65, z65] = xyzD50ToD65(x50, y50, z50)
      return xyzD65ToRgb(x65, y65, z65, alpha)
    }
    case 'rec2020': {
      const recAlpha = 1.09929682680944
      const recBeta = 0.018053968510807
      const lin = (v: number) => {
        const sign = v < 0 ? -1 : 1
        const abs = Math.abs(v)
        return abs < recBeta * 4.5
          ? v / 4.5
          : sign * ((abs + recAlpha - 1) / recAlpha) ** (1 / 0.45)
      }
      const r = lin(c1)
      const g = lin(c2)
      const b = lin(c3)
      const x = 0.6369580483012914 * r + 0.14461690358620832 * g + 0.1688809751641721 * b
      const y = 0.2627002120112671 * r + 0.6779980715188708 * g + 0.05930171646986196 * b
      const z = 0.028072693049087428 * g + 1.060985057710791 * b
      return xyzD65ToRgb(x, y, z, alpha)
    }
    case 'xyz':
    case 'xyz-d65':
      return xyzD65ToRgb(c1, c2, c3, alpha)
    case 'xyz-d50': {
      const [x65, y65, z65] = xyzD50ToD65(c1, c2, c3)
      return xyzD65ToRgb(x65, y65, z65, alpha)
    }
    default:
      return null
  }
}

function hueToRgb(p: number, q: number, t: number): number {
  let nt = t
  if (nt < 0) nt += 1
  if (nt > 1) nt -= 1
  if (nt < 1 / 6) return p + (q - p) * 6 * nt
  if (nt < 1 / 2) return q
  if (nt < 2 / 3) return p + (q - p) * (2 / 3 - nt) * 6
  return p
}

export function parseCssColor(raw: string): RgbColor | null {
  const input = raw.trim().toLowerCase()
  if (!input || input === 'transparent' || input === 'inherit' || input === 'currentcolor') {
    return null
  }

  if (input.startsWith('#')) {
    const hex = input.slice(1)
    if (hex.length === 3 || hex.length === 4) {
      const r = parseInt(hex[0]! + hex[0]!, 16)
      const g = parseInt(hex[1]! + hex[1]!, 16)
      const b = parseInt(hex[2]! + hex[2]!, 16)
      const a = hex.length === 4 ? parseInt(hex[3]! + hex[3]!, 16) / 255 : 1
      if ([r, g, b, a].some(Number.isNaN)) return null
      return a < 0.15 ? null : { r, g, b, a }
    }
    if (hex.length === 6 || hex.length === 8) {
      const r = parseInt(hex.slice(0, 2), 16)
      const g = parseInt(hex.slice(2, 4), 16)
      const b = parseInt(hex.slice(4, 6), 16)
      const a = hex.length === 8 ? parseInt(hex.slice(6, 8), 16) / 255 : 1
      if ([r, g, b, a].some(Number.isNaN)) return null
      return a < 0.15 ? null : { r, g, b, a }
    }
    return null
  }

  const rgbMatch =
    /^rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)(?:\s*[,/]\s*([\d.]+%?))?\s*\)$/.exec(input)
  if (rgbMatch) {
    const r = clampByte(Number(rgbMatch[1]))
    const g = clampByte(Number(rgbMatch[2]))
    const b = clampByte(Number(rgbMatch[3]))
    let a = 1
    if (rgbMatch[4]) {
      a = rgbMatch[4].endsWith('%') ? Number(rgbMatch[4].slice(0, -1)) / 100 : Number(rgbMatch[4])
    }
    if (!Number.isFinite(a) || a < 0.15) return null
    return { r, g, b, a }
  }

  const hslMatch =
    /^hsla?\(\s*([\d.]+)(?:deg)?[,\s]+([\d.]+)%[,\s]+([\d.]+)%(?:\s*[,/]\s*([\d.]+%?))?\s*\)$/.exec(
      input,
    )
  if (hslMatch) {
    const h = (((Number(hslMatch[1]) % 360) + 360) % 360) / 360
    const s = Math.max(0, Math.min(1, Number(hslMatch[2]) / 100))
    const l = Math.max(0, Math.min(1, Number(hslMatch[3]) / 100))
    let a = 1
    if (hslMatch[4]) {
      a = hslMatch[4].endsWith('%') ? Number(hslMatch[4].slice(0, -1)) / 100 : Number(hslMatch[4])
    }
    if (!Number.isFinite(a) || a < 0.15) return null

    if (s === 0) {
      const gray = clampByte(l * 255)
      return { r: gray, g: gray, b: gray, a }
    }
    const q = l < 0.5 ? l * (1 + s) : l + s - l * s
    const p = 2 * l - q
    return {
      r: clampByte(hueToRgb(p, q, h + 1 / 3) * 255),
      g: clampByte(hueToRgb(p, q, h) * 255),
      b: clampByte(hueToRgb(p, q, h - 1 / 3) * 255),
      a,
    }
  }

  const fnMatch = /^(oklch|oklab|lch|lab|color)\((.+)\)$/.exec(input)
  if (fnMatch) {
    const fn = fnMatch[1]!
    const body = fnMatch[2]!.trim()
    if (fn === 'color') {
      return parseColorFunction(body)
    }
    const split = splitModernColorArgs(body)
    if (!split || split.parts.length !== 3) return null
    const alpha = parseAlpha(split.alphaRaw)
    if (alpha === null || alpha < 0.15) return null

    if (fn === 'oklab') {
      const l = parseComponent(split.parts[0]!, 1)
      const a = parseComponent(split.parts[1]!, 0.4)
      const b = parseComponent(split.parts[2]!, 0.4)
      if (l === null || a === null || b === null) return null
      return oklabToRgb(l, a, b, alpha)
    }

    if (fn === 'oklch') {
      const l = parseComponent(split.parts[0]!, 1)
      const c = parseComponent(split.parts[1]!, 0.4)
      const hDeg = parseAngleDegrees(split.parts[2]!)
      if (l === null || c === null || hDeg === null) return null
      const hRad = (hDeg * Math.PI) / 180
      return oklabToRgb(l, c * Math.cos(hRad), c * Math.sin(hRad), alpha)
    }

    if (fn === 'lab') {
      const l = parseComponent(split.parts[0]!, 100)
      const a = parseComponent(split.parts[1]!, 125)
      const b = parseComponent(split.parts[2]!, 125)
      if (l === null || a === null || b === null) return null
      return labToRgb(l, a, b, alpha)
    }

    if (fn === 'lch') {
      const l = parseComponent(split.parts[0]!, 100)
      const c = parseComponent(split.parts[1]!, 150)
      const hDeg = parseAngleDegrees(split.parts[2]!)
      if (l === null || c === null || hDeg === null) return null
      const hRad = (hDeg * Math.PI) / 180
      return labToRgb(l, c * Math.cos(hRad), c * Math.sin(hRad), alpha)
    }
  }

  return null
}

export function rgbToHex(rgb: Pick<RgbColor, 'r' | 'g' | 'b'>): string {
  const toHex = (n: number) => clampByte(n).toString(16).padStart(2, '0').toUpperCase()
  return `#${toHex(rgb.r)}${toHex(rgb.g)}${toHex(rgb.b)}`
}

export function rgbToHsl(rgb: Pick<RgbColor, 'r' | 'g' | 'b'>): {
  h: number
  s: number
  l: number
  formatted: string
} {
  const r = rgb.r / 255
  const g = rgb.g / 255
  const b = rgb.b / 255
  const max = Math.max(r, g, b)
  const min = Math.min(r, g, b)
  const l = (max + min) / 2
  let h = 0
  let s = 0

  if (max !== min) {
    const d = max - min
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min)
    if (max === r) h = (g - b) / d + (g < b ? 6 : 0)
    else if (max === g) h = (b - r) / d + 2
    else h = (r - g) / d + 4
    h /= 6
  }

  const hDeg = Math.round(h * 360)
  const sPct = Math.round(s * 100)
  const lPct = Math.round(l * 100)
  return {
    h: hDeg,
    s: sPct,
    l: lPct,
    formatted: `hsl(${hDeg}, ${sPct}%, ${lPct}%)`,
  }
}

function srgbToLinear(c: number): number {
  const v = c / 255
  return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4
}

export function rgbToLab(rgb: Pick<RgbColor, 'r' | 'g' | 'b'>): LabColor {
  const r = srgbToLinear(rgb.r)
  const g = srgbToLinear(rgb.g)
  const b = srgbToLinear(rgb.b)

  // D65 sRGB -> XYZ
  const x = (r * 0.4124564 + g * 0.3575761 + b * 0.1804375) / 0.95047
  const y = (r * 0.2126729 + g * 0.7151522 + b * 0.072175) / 1.0
  const z = (r * 0.0193339 + g * 0.119192 + b * 0.9503041) / 1.08883

  const f = (t: number) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116)
  const fx = f(x)
  const fy = f(y)
  const fz = f(z)

  return {
    l: 116 * fy - 16,
    a: 500 * (fx - fy),
    b: 200 * (fy - fz),
  }
}

export function deltaE76(c1: LabColor, c2: LabColor): number {
  const dl = c1.l - c2.l
  const da = c1.a - c2.a
  const db = c1.b - c2.b
  return Math.sqrt(dl * dl + da * da + db * db)
}

interface ColorCluster {
  sumR: number
  sumG: number
  sumB: number
  totalWeight: number
  sampleCount: number
  bgWeight: number
  textWeight: number
  accentWeight: number
  centroidLab: LabColor
}

function suggestRole(cluster: ColorCluster, saturation: number): ColorRole {
  if (cluster.bgWeight >= cluster.textWeight && cluster.bgWeight >= cluster.accentWeight) {
    if (saturation >= 45 && cluster.accentWeight > 0) return 'accent'
    return 'background'
  }
  if (cluster.textWeight >= cluster.bgWeight && cluster.textWeight >= cluster.accentWeight) {
    if (saturation >= 55) return 'accent'
    return 'text'
  }
  return 'accent'
}

/**
 * Clusters visible computed colors and CSS color variables using CIELAB perceptual distance,
 * returning the top 5–8 representative palette colors with HEX/RGB/HSL and suggested role.
 */
export function clusterColors(
  samples: ColorSample[],
  options: { maxColors?: number; deltaEThreshold?: number } = {},
): DetectedColor[] {
  const maxColors = options.maxColors ?? 8
  const threshold = options.deltaEThreshold ?? 12

  const exactBuckets = new Map<
    string,
    {
      rgb: RgbColor
      lab: LabColor
      weight: number
      count: number
      bgWeight: number
      textWeight: number
      accentWeight: number
    }
  >()

  for (const sample of samples) {
    const rgb = parseCssColor(sample.cssColor)
    if (!rgb) continue

    const hex = rgbToHex(rgb)
    const count = sample.count ?? 1
    const areaFactor = Math.sqrt(Math.max(1, sample.area))
    const weight = areaFactor * count * CHANNEL_WEIGHTS[sample.channel]

    const existing = exactBuckets.get(hex) ?? {
      rgb,
      lab: rgbToLab(rgb),
      weight: 0,
      count: 0,
      bgWeight: 0,
      textWeight: 0,
      accentWeight: 0,
    }
    existing.weight += weight
    existing.count += count
    if (sample.channel === 'background') existing.bgWeight += weight
    else if (sample.channel === 'text') existing.textWeight += weight
    else existing.accentWeight += weight
    exactBuckets.set(hex, existing)
  }

  const sortedBuckets = [...exactBuckets.values()].sort((a, b) => b.weight - a.weight)
  if (sortedBuckets.length === 0) return []

  const clusters: ColorCluster[] = []

  for (const bucket of sortedBuckets) {
    let matchedCluster: ColorCluster | null = null
    let bestDistance = Infinity

    for (const cluster of clusters) {
      const dist = deltaE76(bucket.lab, cluster.centroidLab)
      if (dist <= threshold && dist < bestDistance) {
        bestDistance = dist
        matchedCluster = cluster
      }
    }

    if (matchedCluster) {
      matchedCluster.sumR += bucket.rgb.r * bucket.weight
      matchedCluster.sumG += bucket.rgb.g * bucket.weight
      matchedCluster.sumB += bucket.rgb.b * bucket.weight
      matchedCluster.totalWeight += bucket.weight
      matchedCluster.sampleCount += bucket.count
      matchedCluster.bgWeight += bucket.bgWeight
      matchedCluster.textWeight += bucket.textWeight
      matchedCluster.accentWeight += bucket.accentWeight
      matchedCluster.centroidLab = rgbToLab({
        r: matchedCluster.sumR / matchedCluster.totalWeight,
        g: matchedCluster.sumG / matchedCluster.totalWeight,
        b: matchedCluster.sumB / matchedCluster.totalWeight,
      })
    } else {
      clusters.push({
        sumR: bucket.rgb.r * bucket.weight,
        sumG: bucket.rgb.g * bucket.weight,
        sumB: bucket.rgb.b * bucket.weight,
        totalWeight: bucket.weight,
        sampleCount: bucket.count,
        bgWeight: bucket.bgWeight,
        textWeight: bucket.textWeight,
        accentWeight: bucket.accentWeight,
        centroidLab: bucket.lab,
      })
    }
  }

  clusters.sort((a, b) => b.totalWeight - a.totalWeight)
  const top = clusters.slice(0, maxColors)
  const totalPaletteWeight = top.reduce((sum, c) => sum + c.totalWeight, 0)

  return top.map((cluster) => {
    const r = clampByte(cluster.sumR / cluster.totalWeight)
    const g = clampByte(cluster.sumG / cluster.totalWeight)
    const b = clampByte(cluster.sumB / cluster.totalWeight)
    const hsl = rgbToHsl({ r, g, b })
    return {
      hex: rgbToHex({ r, g, b }),
      rgb: `rgb(${r}, ${g}, ${b})`,
      hsl: hsl.formatted,
      role: suggestRole(cluster, hsl.s),
      percentage: Math.max(1, Math.round((cluster.totalWeight / totalPaletteWeight) * 100)),
      sampleCount: cluster.sampleCount,
    }
  })
}
