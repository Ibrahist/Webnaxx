// SPDX-License-Identifier: MIT
import type { DetectedFont, FontFaceInfo, FontSample, FontSource } from './types.js'

const GENERIC_FAMILIES = new Set([
  'sans-serif',
  'serif',
  'monospace',
  'cursive',
  'fantasy',
  'system-ui',
  '-apple-system',
  'blinkmacsystemfont',
  'ui-sans-serif',
  'ui-serif',
  'ui-monospace',
  'ui-rounded',
  'emoji',
  'math',
  'fangsong',
])

const SYSTEM_FONTS = new Set([
  ...GENERIC_FAMILIES,
  'arial',
  'helvetica',
  'helvetica neue',
  'segoe ui',
  'times new roman',
  'times',
  'georgia',
  'courier new',
  'courier',
  'verdana',
  'tahoma',
  'trebuchet ms',
  'apple color emoji',
  'segoe ui emoji',
  'noto color emoji',
  'liberation sans',
  'dejavu sans',
])

const WEIGHT_NAMES: Record<string, string> = {
  normal: '400',
  bold: '700',
  lighter: '300',
  bolder: '700',
}

export function normalizeFontFamilyName(raw: string): string {
  return raw
    .trim()
    .replace(/^['"]+|['"]+$/g, '')
    .replace(/\s+/g, ' ')
}

export function parseFontStack(fontFamily: string): string[] {
  return fontFamily.split(',').map(normalizeFontFamilyName).filter(Boolean)
}

function normalizeFontWeight(raw: string): string {
  const cleaned = raw.trim().toLowerCase()
  if (WEIGHT_NAMES[cleaned]) return WEIGHT_NAMES[cleaned]
  const num = Number(cleaned)
  if (Number.isFinite(num) && num >= 100 && num <= 1000) {
    return String(Math.round(num / 100) * 100)
  }
  return '400'
}

function inferFontSource(
  family: string,
  fontFaces: FontFaceInfo[],
  stylesheetUrls: string[],
): FontSource {
  const lower = family.toLowerCase()
  const matchingFaces = fontFaces.filter(
    (f) => normalizeFontFamilyName(f.family).toLowerCase() === lower,
  )
  const faceUrls = matchingFaces.flatMap((f) => f.srcUrls)

  const hasGoogleFace = faceUrls.some((u) => /fonts\.gstatic\.com|fonts\.googleapis\.com/i.test(u))
  const hasGoogleStylesheet = stylesheetUrls.some((u) => {
    if (!/fonts\.googleapis\.com/i.test(u)) return false
    const decoded = decodeURIComponentSafe(u).toLowerCase().replace(/\+/g, ' ')
    return decoded.includes(lower)
  })
  if (hasGoogleFace || hasGoogleStylesheet) {
    return 'google-fonts'
  }

  const hasAdobeFace = faceUrls.some((u) => /typekit\.net|fonts\.adobe\.com/i.test(u))
  const hasAdobeStylesheet = stylesheetUrls.some((u) => /typekit\.net|fonts\.adobe\.com/i.test(u))
  if (hasAdobeFace || (hasAdobeStylesheet && matchingFaces.length > 0)) {
    return 'adobe-fonts'
  }

  if (matchingFaces.length > 0 && !SYSTEM_FONTS.has(lower)) {
    return 'self-hosted'
  }

  if (SYSTEM_FONTS.has(lower)) {
    return 'system'
  }

  // Non-system font declared in CSS without @font-face (or cross-origin unreadable sheet)
  return hasAdobeStylesheet ? 'adobe-fonts' : 'system'
}

function decodeURIComponentSafe(value: string): string {
  try {
    return decodeURIComponent(value)
  } catch {
    return value
  }
}

function pickEffectiveFamily(fontStack: string[], loadedFamilies: Set<string>): string | null {
  if (fontStack.length === 0) return null
  for (const candidate of fontStack) {
    const lower = candidate.toLowerCase()
    if (loadedFamilies.has(lower)) return candidate
    if (!GENERIC_FAMILIES.has(lower)) return candidate
  }
  return fontStack[0] ?? null
}

/**
 * Analyzes visible text font samples against `document.fonts` / `@font-face` rules and stylesheet URLs.
 */
export function analyzeFonts(
  samples: FontSample[],
  fontFaces: FontFaceInfo[] = [],
  stylesheetUrls: string[] = [],
  maxResults = 6,
): DetectedFont[] {
  if (samples.length === 0) return []

  const loadedFamilies = new Set<string>(
    fontFaces
      .filter((f) => !f.status || f.status === 'loaded')
      .map((f) => normalizeFontFamilyName(f.family).toLowerCase()),
  )

  const buckets = new Map<string, { displayName: string; weights: Set<string>; score: number }>()

  let totalScore = 0

  for (const sample of samples) {
    if (sample.textLength <= 0 && sample.visibleArea <= 0) continue
    const stack = parseFontStack(sample.fontFamily)
    const family = pickEffectiveFamily(stack, loadedFamilies)
    if (!family) continue

    const weight = normalizeFontWeight(sample.fontWeight)
    const sampleScore = Math.max(1, sample.textLength) * Math.sqrt(Math.max(1, sample.visibleArea))
    const key = family.toLowerCase()
    const bucket = buckets.get(key) ?? {
      displayName: family,
      weights: new Set<string>(),
      score: 0,
    }
    bucket.weights.add(weight)
    bucket.score += sampleScore
    buckets.set(key, bucket)
    totalScore += sampleScore
  }

  if (totalScore <= 0) return []

  const results: DetectedFont[] = []
  for (const bucket of buckets.values()) {
    results.push({
      family: bucket.displayName,
      weights: [...bucket.weights].sort((a, b) => Number(a) - Number(b)),
      source: inferFontSource(bucket.displayName, fontFaces, stylesheetUrls),
      score: Math.round(bucket.score),
      usagePercent: Math.max(1, Math.round((bucket.score / totalScore) * 100)),
    })
  }

  results.sort((a, b) => b.score - a.score || a.family.localeCompare(b.family))
  return results.slice(0, maxResults)
}
