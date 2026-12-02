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
