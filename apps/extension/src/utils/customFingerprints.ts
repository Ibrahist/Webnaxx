// SPDX-License-Identifier: MIT
import type { CategoryId, DomRule, TechnologyFingerprint } from '@webnaxx/fingerprints'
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

function validatePatternList(value: unknown, allowEmpty = false): string | string[] | undefined {
  if (typeof value === 'string') {
    if (!allowEmpty && !value) return undefined
    if (!isValidRegex(value)) throw new Error(`Invalid regex pattern: "${value}"`)
    return value
  }
  if (Array.isArray(value)) {
    const out: string[] = []
    for (const item of value) {
      if (typeof item !== 'string' || (!allowEmpty && !item) || !isValidRegex(item)) {
        throw new Error(`Invalid regex pattern in array: "${String(item)}"`)
      }
      out.push(item)
    }
    return out.length > 0 ? out : undefined
  }
  return undefined
}

function validateTechRefList(
  value: unknown,
  fieldName: 'implies' | 'excludes',
  techName: string,
): string | string[] | undefined {
  if (value === undefined) return undefined
  const checkRef = (raw: unknown): string => {
    if (typeof raw !== 'string') {
      throw new Error(`Invalid "${fieldName}" entry in "${techName}": expected string`)
    }
    const trimmed = raw.trim()
    const baseName = trimmed.split('\\;')[0]?.trim() ?? ''
    if (!baseName) {
      throw new Error(`Invalid empty "${fieldName}" entry in "${techName}"`)
    }
    return trimmed
  }

  if (typeof value === 'string') return checkRef(value)
  if (Array.isArray(value)) {
    if (value.length === 0) {
      throw new Error(`"${fieldName}" in "${techName}" must not be an empty array`)
    }
    return value.map(checkRef)
  }
  throw new Error(`Invalid "${fieldName}" field in "${techName}"`)
}

function validateStringRegexRecord(
  value: unknown,
  context: string,
): Record<string, string> | undefined {
  if (value === undefined) return undefined
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new Error(`Invalid object in ${context}`)
  }
  const out: Record<string, string> = {}
  for (const [k, v] of Object.entries(value)) {
    const key = k.trim()
    if (!key || typeof v !== 'string') {
      throw new Error(`Invalid entry "${k}" in ${context}`)
    }
    if (!isValidRegex(v)) {
      throw new Error(`Invalid regex pattern in ${context}["${key}"]: "${v}"`)
    }
    out[key] = v
  }
  if (Object.keys(out).length === 0) {
    throw new Error(`Empty object in ${context}`)
  }
  return out
}

function validateDom(value: unknown, techName: string): TechnologyFingerprint['dom'] | undefined {
  if (value === undefined) return undefined
  if (typeof value === 'string') {
    const selector = value.trim()
    if (!selector) throw new Error(`Invalid empty "dom" selector in "${techName}"`)
    return selector
  }
  if (Array.isArray(value)) {
    if (value.length === 0) {
      throw new Error(`"dom" in "${techName}" must not be an empty array`)
    }
    const selectors: string[] = []
    for (const item of value) {
      if (typeof item !== 'string' || !item.trim()) {
        throw new Error(`Invalid "dom" selector in "${techName}"`)
      }
      selectors.push(item.trim())
    }
    return selectors
  }
  if (value && typeof value === 'object') {
    const domMap: Record<string, DomRule> = {}
    for (const [rawSelector, rawRule] of Object.entries(value)) {
      const selector = rawSelector.trim()
      if (!selector) {
        throw new Error(`Invalid empty selector key in "${techName}".dom`)
      }
      if (!rawRule || typeof rawRule !== 'object' || Array.isArray(rawRule)) {
        throw new Error(`Invalid dom rule for "${selector}" in "${techName}"`)
      }
      const r = rawRule as Record<string, unknown>
      const rule: DomRule = {}

      if (r.exists !== undefined) {
        if (typeof r.exists !== 'string' || !isValidRegex(r.exists)) {
          throw new Error(`Invalid regex in "${techName}".dom["${selector}"].exists`)
        }
        rule.exists = r.exists
      }
      if (r.text !== undefined) {
        if (typeof r.text !== 'string' || !r.text || !isValidRegex(r.text)) {
          throw new Error(`Invalid regex in "${techName}".dom["${selector}"].text`)
        }
        rule.text = r.text
      }
      const attributes = validateStringRegexRecord(
        r.attributes,
        `"${techName}".dom["${selector}"].attributes`,
      )
      if (attributes) rule.attributes = attributes
      const properties = validateStringRegexRecord(
        r.properties,
        `"${techName}".dom["${selector}"].properties`,
      )
      if (properties) rule.properties = properties

      if (
        rule.exists === undefined &&
        rule.text === undefined &&
        !rule.attributes &&
        !rule.properties
      ) {
        throw new Error(
          `Dom rule for "${selector}" in "${techName}" must specify exists, text, attributes, or properties`,
        )
      }
      domMap[selector] = rule
    }
    if (Object.keys(domMap).length === 0) {
      throw new Error(`"dom" in "${techName}" must define at least one selector`)
    }
    return domMap
  }
  throw new Error(`Invalid "dom" field in "${techName}"`)
}

function validatePatternMap(value: unknown): Record<string, string | string[]> | undefined {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return undefined
  const out: Record<string, string | string[]> = {}
  for (const [k, v] of Object.entries(value)) {
    const parsed = validatePatternList(v, true)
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
    const dom = validateDom(obj.dom, name)
    if (dom) entry.dom = dom
    const implies = validateTechRefList(obj.implies, 'implies', name)
    if (implies) entry.implies = implies
    const excludes = validateTechRefList(obj.excludes, 'excludes', name)
    if (excludes) entry.excludes = excludes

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

    const hasDetectionRule = Boolean(
      entry.headers ||
      entry.cookies ||
      entry.meta ||
      entry.scripts ||
      entry.html ||
      entry.dom ||
      entry.js ||
      entry.css ||
      entry.url,
    )
    if (!hasDetectionRule) {
      throw new Error(
        `Fingerprint "${name}" must define at least one detection rule (headers, cookies, meta, scripts, html, dom, js, css, or url)`,
      )
    }

    validated.push(entry)
  }

  return validated
}
