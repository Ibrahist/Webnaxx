// SPDX-License-Identifier: MIT
import {
  FINGERPRINT_CATEGORIES,
  getFingerprints,
  type CategoryId,
  type DomRule,
  type PatternOrArray,
  type TechnologyFingerprint,
} from '@webnaxx/fingerprints'
import { clusterColors } from './colors.js'
import { analyzeFonts } from './fonts.js'
import { matchPattern, parsePattern } from './patterns.js'
import type {
  DetectedTechnology,
  DetectOptions,
  DomObservation,
  ScanResult,
  ScanSignals,
} from './types.js'

type SignalKind = 'headers' | 'meta' | 'js' | 'scripts' | 'dom' | 'cookies' | 'css' | 'html' | 'url'

const SIGNAL_BASE_WEIGHTS: Record<SignalKind, number> = {
  headers: 75,
  meta: 75,
  js: 70,
  scripts: 65,
  dom: 65,
  cookies: 60,
  css: 55,
  html: 55,
  url: 50,
}

const VERSION_CONFIDENCE_BONUS = 10
const SAME_SIGNAL_DAMPING = 0.35
const IMPLIED_CONFIDENCE_FACTOR = 0.7
const IMPLIED_MAX_CONFIDENCE = 85

interface SignalHitAccumulator {
  complement: number
  matchedKinds: Set<SignalKind>
  versions: string[]
  signals: Set<string>
}

interface MutableDetection {
  tech: TechnologyFingerprint
  confidence: number
  versions: string[]
  signals: Set<string>
  impliedBy: Set<string>
}

function recordMatch(
  hit: SignalHitAccumulator,
  kind: SignalKind,
  weight: number,
  signalLabel: string,
  version?: string,
  hasExplicitConfidence = false,
): void {
  const alreadyMatchedKind = hit.matchedKinds.has(kind)
  let effectiveWeight = weight
  if (version && !hasExplicitConfidence) {
    effectiveWeight = Math.min(95, effectiveWeight + VERSION_CONFIDENCE_BONUS)
  }
  if (alreadyMatchedKind && !hasExplicitConfidence) {
    effectiveWeight *= SAME_SIGNAL_DAMPING
  }
  const p = Math.max(0, Math.min(1, effectiveWeight / 100))
  hit.complement *= 1 - p
  hit.matchedKinds.add(kind)
  hit.signals.add(signalLabel)
  if (version) {
    hit.versions.push(version)
  }
}

function finalizeConfidence(hit: SignalHitAccumulator): number {
  if (hit.signals.size === 0) return 0
  const raw = (1 - hit.complement) * 100
  if (raw >= 99) return 100
  return clampConfidence(raw)
}

function toArray(value: PatternOrArray | undefined): string[] {
  if (!value) return []
  return Array.isArray(value) ? value : [value]
}

function slugifyName(name: string): string {
  return name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

function normalizeRecord(
  input: Record<string, string | string[]> | undefined,
): Map<string, string[]> {
  const map = new Map<string, string[]>()
  if (!input) return map

  for (const [key, value] of Object.entries(input)) {
    const lowerKey = key.toLowerCase()
    const values = Array.isArray(value) ? value : [value]
    const existing = map.get(lowerKey) ?? []
    map.set(lowerKey, [...existing, ...values])
  }
  return map
}

function pickBestVersion(versions: string[]): string | undefined {
  if (versions.length === 0) return undefined
  const unique = [...new Set(versions.filter(Boolean))]
  unique.sort((a, b) => b.length - a.length)
  return unique[0]
}

function evaluatePatternList(
  patterns: PatternOrArray | undefined,
  inputs: string[],
  kind: SignalKind,
  hit: SignalHitAccumulator,
) {
  const baseWeight = SIGNAL_BASE_WEIGHTS[kind]
  for (const raw of toArray(patterns)) {
    const parsed = parsePattern(raw, baseWeight)
    for (const input of inputs) {
      const res = matchPattern(raw, input, baseWeight)
      if (res.matched) {
        recordMatch(hit, kind, res.confidence, kind, res.version, parsed.hasExplicitConfidence)
        break
      }
    }
  }
}

function evaluateMapPatterns(
  patternMap: Record<string, PatternOrArray> | undefined,
  observed: Map<string, string[]>,
  kind: 'headers' | 'cookies' | 'meta',
  hit: SignalHitAccumulator,
  allowPrefixKeyMatch = false,
) {
  if (!patternMap) return
  const baseWeight = SIGNAL_BASE_WEIGHTS[kind]

  for (const [rawKey, patterns] of Object.entries(patternMap)) {
    const lowerKey = rawKey.toLowerCase()
    let values = observed.get(lowerKey)

    if (!values && allowPrefixKeyMatch) {
      for (const [obsKey, obsValues] of observed.entries()) {
        if (obsKey.startsWith(lowerKey)) {
          values = obsValues
          break
        }
      }
    }

    if (!values || values.length === 0) continue

    const patternList = Array.isArray(patterns) ? patterns : [patterns]
    for (const rawPattern of patternList) {
      const parsed = parsePattern(rawPattern, baseWeight)
      for (const val of values) {
        const res = matchPattern(rawPattern, val, baseWeight)
        if (res.matched) {
          recordMatch(
            hit,
            kind,
            res.confidence,
            `${kind}:${rawKey}`,
            res.version,
            parsed.hasExplicitConfidence,
          )
          break
        }
      }
    }
  }
}

function matchDomRule(rule: DomRule, observation: DomObservation, hit: SignalHitAccumulator) {
  if (!observation.exists) return
  const baseWeight = SIGNAL_BASE_WEIGHTS.dom

  if (rule.exists !== undefined) {
    const parsed = parsePattern(rule.exists, baseWeight)
    recordMatch(
      hit,
      'dom',
      parsed.confidence,
      `dom:${observation.selector}`,
      undefined,
      parsed.hasExplicitConfidence,
    )
  }

  if (rule.text && observation.text !== undefined) {
    const parsed = parsePattern(rule.text, baseWeight)
    const res = matchPattern(rule.text, observation.text, baseWeight)
    if (res.matched) {
      recordMatch(
        hit,
        'dom',
        res.confidence,
        `dom:${observation.selector}`,
        res.version,
        parsed.hasExplicitConfidence,
      )
    }
  }

  for (const [attr, rawPattern] of Object.entries(rule.attributes ?? {})) {
    const val = observation.attributes?.[attr]
    if (val === undefined) continue
    const parsed = parsePattern(rawPattern, baseWeight)
    const res = matchPattern(rawPattern, val, baseWeight)
    if (res.matched) {
      recordMatch(
        hit,
        'dom',
        res.confidence,
        `dom:${observation.selector}[${attr}]`,
        res.version,
        parsed.hasExplicitConfidence,
      )
    }
  }

  for (const [prop, rawPattern] of Object.entries(rule.properties ?? {})) {
    const val = observation.properties?.[prop]
    if (val === undefined) continue
    const parsed = parsePattern(rawPattern, baseWeight)
    const res = matchPattern(rawPattern, val, baseWeight)
    if (res.matched) {
      recordMatch(
        hit,
        'dom',
        res.confidence,
        `dom:${observation.selector}.${prop}`,
        res.version,
        parsed.hasExplicitConfidence,
      )
    }
  }
}

function createEmptyGrouped(): Record<CategoryId, DetectedTechnology[]> {
  const grouped = {} as Record<CategoryId, DetectedTechnology[]>
  for (const cat of FINGERPRINT_CATEGORIES) {
    grouped[cat] = []
  }
  return grouped
}

export function clampConfidence(value: number): number {
  if (!Number.isFinite(value)) return 0
  return Math.max(0, Math.min(100, Math.round(value)))
}

export function createEmptyScanResult(signals: Pick<ScanSignals, 'url' | 'title'>): ScanResult {
  return {
    url: signals.url,
    title: signals.title ?? '',
    scannedAt: Date.now(),
    technologies: [],
    grouped: createEmptyGrouped(),
    fonts: [],
    colors: [],
  }
}

/**
 * Evaluates collected page and network signals against the bundled (and optional custom) fingerprint database.
 */
export function detectTechnologies(signals: ScanSignals, options: DetectOptions = {}): ScanResult {
  const catalog = options.fingerprints ?? getFingerprints(options.customFingerprints)
  const byName = new Map<string, TechnologyFingerprint>()
  for (const entry of catalog) {
    byName.set(entry.name.trim().toLowerCase(), entry)
  }

  const normalizedHeaders = normalizeRecord(signals.headers)
  const normalizedMeta = normalizeRecord(signals.meta)
  const normalizedCookies = normalizeRecord(signals.cookies)
  const scriptAndRequestUrls = [...(signals.scripts ?? []), ...(signals.requests ?? [])]
  const cssInputs = [...(signals.css ?? []), ...(signals.stylesheets ?? [])]
  const htmlInputs = signals.html ? [signals.html] : []
  const urlInputs = signals.url ? [signals.url] : []
  const domObservations = signals.dom ?? []

  const detections = new Map<string, MutableDetection>()

  for (const tech of catalog) {
    const hit: SignalHitAccumulator = {
      complement: 1,
      matchedKinds: new Set<SignalKind>(),
      versions: [],
      signals: new Set<string>(),
    }

    evaluatePatternList(tech.url, urlInputs, 'url', hit)
    evaluateMapPatterns(tech.headers, normalizedHeaders, 'headers', hit)
    evaluateMapPatterns(tech.cookies, normalizedCookies, 'cookies', hit, true)
    evaluateMapPatterns(tech.meta, normalizedMeta, 'meta', hit)
    evaluatePatternList(tech.scripts, scriptAndRequestUrls, 'scripts', hit)
    evaluatePatternList(tech.html, htmlInputs, 'html', hit)
    evaluatePatternList(tech.css, cssInputs, 'css', hit)

    if (tech.dom) {
      if (Array.isArray(tech.dom) || typeof tech.dom === 'string') {
        const selectors = toArray(tech.dom)
        for (const selector of selectors) {
          const obs = domObservations.find((item) => item.selector === selector && item.exists)
          if (obs) {
            recordMatch(hit, 'dom', SIGNAL_BASE_WEIGHTS.dom, `dom:${selector}`)
          }
        }
      } else {
        for (const [selector, rule] of Object.entries(tech.dom)) {
          for (const obs of domObservations) {
            if (obs.selector === selector) {
              matchDomRule(rule, obs, hit)
            }
          }
        }
      }
    }

    if (tech.js && signals.js) {
      const jsBase = SIGNAL_BASE_WEIGHTS.js
      for (const [globalPath, rawPattern] of Object.entries(tech.js)) {
        if (!(globalPath in signals.js)) continue
        const rawVal = signals.js[globalPath]
        if (rawVal === undefined || rawVal === null || rawVal === false) continue

        const parsed = parsePattern(rawPattern, jsBase)
        if (rawPattern === '' || rawPattern.startsWith('\\;')) {
          recordMatch(
            hit,
            'js',
            parsed.confidence,
            `js:${globalPath}`,
            undefined,
            parsed.hasExplicitConfidence,
          )
        } else {
          const res = matchPattern(rawPattern, String(rawVal), jsBase)
          if (res.matched) {
            recordMatch(
              hit,
              'js',
              res.confidence,
              `js:${globalPath}`,
              res.version,
              parsed.hasExplicitConfidence,
            )
          }
        }
      }
    }

    const finalConfidence = finalizeConfidence(hit)
    if (finalConfidence > 0) {
      detections.set(tech.name.trim().toLowerCase(), {
        tech,
        confidence: finalConfidence,
        versions: hit.versions,
        signals: hit.signals,
        impliedBy: new Set<string>(),
      })
    }
  }

  // Transitive `implies` resolution with cycle guard
  const queue = [...detections.values()]
  while (queue.length > 0) {
    const current = queue.shift()
    if (!current) continue

    for (const rawImplied of toArray(current.tech.implies)) {
      const parsed = parsePattern(rawImplied)
      const targetKey = rawImplied.split('\\;')[0]?.trim().toLowerCase() ?? ''
      const targetTech = byName.get(targetKey)
      if (!targetTech) continue

      const impliedConfidence = parsed.hasExplicitConfidence
        ? clampConfidence(Math.min(current.confidence, parsed.confidence))
        : clampConfidence(
            Math.min(
              IMPLIED_MAX_CONFIDENCE,
              Math.round(current.confidence * IMPLIED_CONFIDENCE_FACTOR),
            ),
          )

      const existing = detections.get(targetKey)
      if (existing) {
        if (!existing.impliedBy.has(current.tech.name) && current.tech.name !== targetTech.name) {
          existing.impliedBy.add(current.tech.name)
          const hasDirectSignals = [...existing.signals].some((s) => s !== 'implied')
          if (hasDirectSignals) {
            const boost = Math.round(impliedConfidence * 0.5)
            existing.confidence = clampConfidence(
              100 - ((100 - existing.confidence) * (100 - boost)) / 100,
            )
          } else {
            existing.confidence = Math.max(existing.confidence, impliedConfidence)
          }
        }
      } else {
        const added: MutableDetection = {
          tech: targetTech,
          confidence: impliedConfidence,
          versions: [],
          signals: new Set<string>(['implied']),
          impliedBy: new Set<string>([current.tech.name]),
        }
        detections.set(targetKey, added)
        queue.push(added)
      }
    }
  }

  // Resolve `excludes`
  for (const current of [...detections.values()]) {
    for (const rawExcluded of toArray(current.tech.excludes)) {
      const targetKey = rawExcluded.split('\\;')[0]?.trim().toLowerCase() ?? ''
      if (targetKey && detections.has(targetKey)) {
        detections.delete(targetKey)
      }
    }
  }

  const enabledSet = options.enabledCategories ? new Set(options.enabledCategories) : null
  const grouped = createEmptyGrouped()
  const technologies: DetectedTechnology[] = []

  for (const entry of detections.values()) {
    const allowedCategories = enabledSet
      ? entry.tech.categories.filter((c) => enabledSet.has(c))
      : entry.tech.categories

    if (allowedCategories.length === 0) continue

    const item: DetectedTechnology = {
      id: slugifyName(entry.tech.name),
      name: entry.tech.name,
      categories: allowedCategories,
      website: entry.tech.website,
      icon: entry.tech.icon,
      version: pickBestVersion(entry.versions),
      confidence: entry.confidence,
      matchedSignals: [...entry.signals].sort(),
      impliedBy: entry.impliedBy.size > 0 ? [...entry.impliedBy].sort() : undefined,
    }

    technologies.push(item)
    for (const cat of allowedCategories) {
      grouped[cat].push(item)
    }
  }

  technologies.sort((a, b) => b.confidence - a.confidence || a.name.localeCompare(b.name))
  for (const cat of FINGERPRINT_CATEGORIES) {
    grouped[cat].sort((a, b) => b.confidence - a.confidence || a.name.localeCompare(b.name))
  }

  const fonts = analyzeFonts(
    signals.fontSamples ?? [],
    signals.fontFaces ?? [],
    signals.stylesheets ?? [],
  )
  const colors = clusterColors(signals.colorSamples ?? [])

  return {
    url: signals.url,
    title: signals.title ?? '',
    scannedAt: Date.now(),
    technologies,
    grouped,
    fonts,
    colors,
  }
}
