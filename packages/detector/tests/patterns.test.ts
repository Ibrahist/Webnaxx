// SPDX-License-Identifier: MIT
import { describe, expect, it } from 'vitest'
import { matchPattern, parsePattern, resolveVersion } from '../src/patterns.js'

describe('Pattern DSL parser and matcher', () => {
  it('parses regex, confidence weight, and version template', () => {
    const parsed = parsePattern('^Nuxt(?:\\s+([\\d.]+))?\\;confidence:85\\;version:\\1')
    expect(parsed.confidence).toBe(85)
    expect(parsed.versionTemplate).toBe('\\1')
    expect(parsed.regex).toBeInstanceOf(RegExp)
  })

  it('handles invalid regex gracefully without throwing', () => {
    const res = matchPattern('[unclosed(', 'anything')
    expect(res.matched).toBe(false)
    expect(res.confidence).toBe(0)
  })

  it('extracts version capture groups and supports ternary templates', () => {
    const match = matchPattern('^WordPress\\s+([\\d.]+)\\;version:\\1', 'WordPress 6.7.1')
    expect(match.matched).toBe(true)
    expect(match.version).toBe('6.7.1')

    const regexMatch = /^(pro)?$/.exec('pro')
    expect(regexMatch).not.toBeNull()
    expect(resolveVersion('\\1?Pro:Free', regexMatch!)).toBe('Pro')
  })

  it('sanitizes control characters and clamps overly long version strings', () => {
    const match = matchPattern('^(.*)\\;version:\\1', `1.2.3\u0007${'x'.repeat(60)}`)
    expect(match.matched).toBe(true)
    expect(match.version).toHaveLength(32)
    expect(match.version).not.toContain('\u0007')
  })

  it('treats empty pattern body as existence match', () => {
    const match = matchPattern('\\;confidence:60', 'present')
    expect(match).toEqual({ matched: true, confidence: 60 })
  })
})
