// SPDX-License-Identifier: MIT
import type { CategoryId, TechnologyFingerprint } from '@webnaxx/fingerprints'
import { FINGERPRINT_CATEGORIES } from '@webnaxx/fingerprints'

const VALID_CATEGORIES = new Set<string>(FINGERPRINT_CATEGORIES)

function isValidRegex(raw: string): boolean {
  const pattern = raw.split('\\;')[0] ?? ''
  if (!pattern) return true
  try {
    new RegExp(pattern, 'i')
    return true
  } catch {
    return false
  }
}

function validatePatternList(value: unknown): string | string[] | undefined {
  if (typeof value === 'string') {
    if (!isValidRegex(value)) throw new Error(`Invalid regex pattern: "${value}"`)
    return value
  }
  if (Array.isArray(value)) {
    const out: string[] = []
    for (const item of value) {
      if (typeof item !== 'string' || !isValidRegex(item)) {
        throw new Error(`Invalid regex pattern in array: "${String(item)}"`)
      }
      out.push(item)
    }
    return out
  }
  return undefined
}

function validatePatternMap(value: unknown): Record<string, string | string[]> | undefined {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return undefined
  const out: Record<string, string | string[]> = {}
  for (const [k, v] of Object.entries(value)) {
    const parsed = validatePatternList(v)
    if (parsed !== undefined) out[k] = parsed
  }
  return Object.keys(out).length > 0 ? out : undefined
}

/**
 * Validates user-imported JSON fingerprints cleanly in the browser without dynamic code evaluation.
 */
export function parseCustomFingerprintsJson(rawJson: string): TechnologyFingerprint[] {
  let parsed: unknown
  try {
    parsed = JSON.parse(rawJson)
  } catch {
    throw new Error('Invalid JSON syntax')
  }

  const list: unknown[] = Array.isArray(parsed)
    ? parsed
    : typeof parsed === 'object' &&
        parsed !== null &&
        'technologies' in parsed &&
        Array.isArray((parsed as { technologies: unknown }).technologies)
      ? (parsed as { technologies: unknown[] }).technologies
      : [parsed]

  const validated: TechnologyFingerprint[] = []

  for (const item of list) {
    if (!item || typeof item !== 'object' || Array.isArray(item)) {
      throw new Error('Each fingerprint entry must be a JSON object')
    }
    const obj = item as Record<string, unknown>
    const name = typeof obj.name === 'string' ? obj.name.trim() : ''
    if (!name) throw new Error('Fingerprint entry is missing a non-empty "name"')

    const website = typeof obj.website === 'string' ? obj.website.trim() : ''
    if (!/^https?:\/\//i.test(website)) {
      throw new Error(`Fingerprint "${name}" must have a valid http(s) "website" URL`)
    }

    const rawCats = Array.isArray(obj.categories) ? obj.categories : ['miscellaneous']
    const categories = rawCats.filter(
      (c): c is CategoryId => typeof c === 'string' && VALID_CATEGORIES.has(c),
    )
    if (categories.length === 0) {
      throw new Error(`Fingerprint "${name}" has no valid categories`)
    }

    const entry: TechnologyFingerprint = {
      name,
      categories,
      website,
      icon: typeof obj.icon === 'string' && obj.icon.trim() ? obj.icon.trim() : 'generic.svg',
    }

    const headers = validatePatternMap(obj.headers)
    if (headers) entry.headers = headers
    const cookies = validatePatternMap(obj.cookies)
    if (cookies) entry.cookies = cookies
    const meta = validatePatternMap(obj.meta)
    if (meta) entry.meta = meta
    const scripts = validatePatternList(obj.scripts)
    if (scripts) entry.scripts = scripts
    const html = validatePatternList(obj.html)
    if (html) entry.html = html
    const css = validatePatternList(obj.css)
    if (css) entry.css = css
    const url = validatePatternList(obj.url)
    if (url) entry.url = url

    if (obj.js && typeof obj.js === 'object' && !Array.isArray(obj.js)) {
      const js: Record<string, string> = {}
      for (const [k, v] of Object.entries(obj.js)) {
        if (typeof v === 'string') {
          if (!isValidRegex(v)) throw new Error(`Invalid JS regex in "${name}"`)
          js[k] = v
        }
      }
      if (Object.keys(js).length > 0) entry.js = js
    }

    validated.push(entry)
  }

  return validated
}
