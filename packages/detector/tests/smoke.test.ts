// SPDX-License-Identifier: MIT
import { describe, expect, it } from 'vitest'
import { clampConfidence, createEmptyScanResult } from '../src/index.js'

describe('Phase 1 detector scaffold', () => {
  it('creates an empty scan result with sanitized defaults', () => {
    const result = createEmptyScanResult({ url: 'https://example.com' })
    expect(result.url).toBe('https://example.com')
    expect(result.title).toBe('')
    expect(result.technologies).toEqual([])
    expect(result.scannedAt).toBeGreaterThan(0)
  })

  it('clamps confidence scores into 0..100', () => {
    expect(clampConfidence(-10)).toBe(0)
    expect(clampConfidence(142.4)).toBe(100)
    expect(clampConfidence(87.6)).toBe(88)
    expect(clampConfidence(Number.NaN)).toBe(0)
  })
})
