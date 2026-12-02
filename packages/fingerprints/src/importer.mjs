// SPDX-License-Identifier: MIT
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { FINGERPRINT_CATEGORIES, splitPatternMetadata } from './validate.mjs'

export const COMPATIBLE_LICENSES = new Set([
  'MIT',
  'Apache-2.0',
  'BSD-2-Clause',
  'BSD-3-Clause',
  'ISC',
  'CC0-1.0',
  'Unlicense',
  'MPL-2.0',
])

// Common legacy Wappalyzer numeric category mappings -> Webnaxx category IDs
const WAPPALYZER_CATEGORY_MAP = {
  1: 'cms',
  6: 'miscellaneous',
  10: 'analytics',
  11: 'miscellaneous',
  12: 'javascript-frameworks',
  18: 'javascript-frameworks',
  22: 'miscellaneous',
  25: 'javascript-libraries',
  27: 'programming-languages',
  31: 'cdn',
  32: 'marketing-automation',
  36: 'advertising',
  41: 'miscellaneous',
  42: 'miscellaneous',
  59: 'javascript-libraries',
  66: 'ui-frameworks',
  67: 'miscellaneous',
}

export function assertCompatibleLicense(licenseId) {
  if (!licenseId || !COMPATIBLE_LICENSES.has(licenseId)) {
    throw new Error(
      `Refusing import: license "${licenseId ?? 'unspecified'}" is not in the MIT-compatible allowlist (${[...COMPATIBLE_LICENSES].join(', ')}). Never import proprietary or copyleft-incompatible datasets.`,
    )
  }
}

function isValidRegexPattern(raw) {
  const { regex } = splitPatternMetadata(raw)
  if (!regex) return true
  try {
    new RegExp(regex, 'i')
    return true
  } catch {
    return false
  }
}

function normalizePatternValue(value) {
  if (typeof value === 'string') {
    return isValidRegexPattern(value) ? value : undefined
  }
  if (Array.isArray(value)) {
    const valid = value.filter((item) => typeof item === 'string' && isValidRegexPattern(item))
    return valid.length > 0 ? valid : undefined
  }
  return undefined
}

function normalizePatternMap(map) {
  if (!map || typeof map !== 'object') return undefined
  const out = {}
  for (const [k, v] of Object.entries(map)) {
    const normalized = normalizePatternValue(v)
    if (normalized !== undefined) {
      out[k] = normalized
    }
  }
  return Object.keys(out).length > 0 ? out : undefined
}

/**
 * Converts a Wappalyzer-style technology object `{ cats, website, ... }` into a Webnaxx TechnologyFingerprint.
 */
export function convertLegacyEntry(name, raw, fallbackCategory = 'miscellaneous') {
  if (!raw || typeof raw !== 'object') return null
  if (typeof raw.website !== 'string' || !/^https?:\/\//.test(raw.website)) {
    return null
  }

  const mappedCats = []
  if (Array.isArray(raw.categories)) {
    for (const c of raw.categories) {
      if (FINGERPRINT_CATEGORIES.includes(c)) mappedCats.push(c)
    }
  } else if (Array.isArray(raw.cats)) {
    for (const id of raw.cats) {
      const mapped = WAPPALYZER_CATEGORY_MAP[id]
      if (mapped && !mappedCats.includes(mapped)) mappedCats.push(mapped)
    }
  }
  if (mappedCats.length === 0) {
    mappedCats.push(fallbackCategory)
  }

  const entry = {
    name: String(name).trim(),
    categories: mappedCats,
    website: raw.website,
    icon: typeof raw.icon === 'string' && raw.icon.trim() ? raw.icon.trim() : 'generic.svg',
  }

  const headers = normalizePatternMap(raw.headers)
  if (headers) entry.headers = headers

  const cookies = normalizePatternMap(raw.cookies)
  if (cookies) entry.cookies = cookies

  const meta = normalizePatternMap(raw.meta)
  if (meta) entry.meta = meta

  const scripts = normalizePatternValue(raw.scripts ?? raw.scriptSrc)
  if (scripts) entry.scripts = scripts

  const html = normalizePatternValue(raw.html)
  if (html) entry.html = html

  const css = normalizePatternValue(raw.css)
  if (css) entry.css = css

  const url = normalizePatternValue(raw.url)
  if (url) entry.url = url

  if (raw.js && typeof raw.js === 'object') {
    const js = {}
    for (const [k, v] of Object.entries(raw.js)) {
      if (typeof v === 'string' && isValidRegexPattern(v)) js[k] = v
    }
    if (Object.keys(js).length > 0) entry.js = js
  }

  return entry
}

export function mergeFingerprints({
  inputPayload,
  license,
  targetCategory = 'miscellaneous',
  dataDir,
  dryRun = false,
}) {
  assertCompatibleLicense(license)

  if (!FINGERPRINT_CATEGORIES.includes(targetCategory)) {
    throw new Error(`Invalid target category "${targetCategory}"`)
  }

  const targetFile = resolve(dataDir, `${targetCategory}.json`)
  const existingFile = existsSync(targetFile)
    ? JSON.parse(readFileSync(targetFile, 'utf-8'))
    : { version: '1.0.0', category: targetCategory, technologies: [] }

  const existingNames = new Set(existingFile.technologies.map((t) => t.name.trim().toLowerCase()))

  const candidates = []
  if (Array.isArray(inputPayload.technologies)) {
    for (const item of inputPayload.technologies) {
      if (item && typeof item.name === 'string') {
        const converted = convertLegacyEntry(item.name, item, targetCategory)
        if (converted) candidates.push(converted)
      }
    }
  } else if (inputPayload.technologies && typeof inputPayload.technologies === 'object') {
    for (const [name, raw] of Object.entries(inputPayload.technologies)) {
      const converted = convertLegacyEntry(name, raw, targetCategory)
      if (converted) candidates.push(converted)
    }
  }

  const added = []
  const skipped = []

  for (const candidate of candidates) {
    const key = candidate.name.toLowerCase()
    if (existingNames.has(key)) {
      skipped.push(candidate.name)
      continue
    }
    if (!candidate.categories.includes(targetCategory)) {
      candidate.categories.unshift(targetCategory)
    }
    existingNames.add(key)
    existingFile.technologies.push(candidate)
    added.push(candidate.name)
  }

  if (!dryRun && added.length > 0) {
    writeFileSync(targetFile, `${JSON.stringify(existingFile, null, 2)}\n`, 'utf-8')
  }

  return {
    added,
    skipped,
    targetFile,
    dryRun,
  }
}
