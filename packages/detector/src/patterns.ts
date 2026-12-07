// SPDX-License-Identifier: MIT

export interface ParsedPattern {
  raw: string
  regex: RegExp | null
  confidence: number
  hasExplicitConfidence: boolean
  versionTemplate?: string
}

export interface PatternMatch {
  matched: boolean
  confidence: number
  version?: string
}

/**
 * Parses a Webnaxx/Wappalyzer pattern string (`regex\;confidence:80\;version:\1`).
 */
export function parsePattern(rawPattern: string, defaultConfidence = 100): ParsedPattern {
  const parts = rawPattern.split('\\;')
  const patternBody = parts[0] ?? ''
  let confidence = defaultConfidence
  let hasExplicitConfidence = false
  let versionTemplate: string | undefined

  for (const tag of parts.slice(1)) {
    if (tag.startsWith('confidence:')) {
      const value = Number(tag.slice('confidence:'.length))
      if (Number.isFinite(value)) {
        confidence = Math.max(0, Math.min(100, Math.round(value)))
        hasExplicitConfidence = true
      }
    } else if (tag.startsWith('version:')) {
      versionTemplate = tag.slice('version:'.length)
    }
  }

  let regex: RegExp | null = null
  if (patternBody !== '') {
    try {
      regex = new RegExp(patternBody, 'i')
    } catch {
      regex = null
    }
  }

  return {
    raw: rawPattern,
    regex,
    confidence,
    hasExplicitConfidence,
    versionTemplate,
  }
}

function sanitizeVersion(version: string): string | undefined {
  // Strip control characters and clamp length to prevent malformed page strings from polluting UI
  let cleaned = ''
  for (let i = 0; i < version.length; i += 1) {
    const code = version.charCodeAt(i)
    if (code >= 32 && code !== 127) {
      cleaned += version[i]
    }
  }
  const trimmed = cleaned.trim()
  if (!trimmed) return undefined
  return trimmed.slice(0, 32)
}

/**
 * Resolves capture group templates like `\1` or ternary `\1?\2:\3` against a RegExp match.
 */
export function resolveVersion(
  template: string | undefined,
  match: RegExpMatchArray,
): string | undefined {
  if (!template) return undefined

  let resolved = template
  const ternary = /^\\(\d+)\?([^:]*):(.*)$/.exec(template)
  if (ternary) {
    const groupIdx = Number(ternary[1])
    const truthy = ternary[2] ?? ''
    const falsy = ternary[3] ?? ''
    resolved = match[groupIdx] ? truthy : falsy
  }

  resolved = resolved.replace(/\\(\d+)/g, (_, num: string) => match[Number(num)] ?? '')
  return sanitizeVersion(resolved)
}

export function matchPattern(
  rawPattern: string,
  input: string,
  defaultConfidence = 100,
): PatternMatch {
  const parsed = parsePattern(rawPattern, defaultConfidence)

  if (!parsed.regex) {
    if (rawPattern.split('\\;')[0] === '') {
      return { matched: true, confidence: parsed.confidence }
    }
    return { matched: false, confidence: 0 }
  }

  const match = parsed.regex.exec(input)
  if (!match) {
    return { matched: false, confidence: 0 }
  }

  return {
    matched: true,
    confidence: parsed.confidence,
    version: resolveVersion(parsed.versionTemplate, match),
  }
}
