// SPDX-License-Identifier: MIT
import { FINGERPRINT_CATEGORIES } from '@webnaxx/fingerprints'
import { describe, expect, it } from 'vitest'
import { translateKey } from '../src/i18n/translate.js'

describe('English & Swahili i18n', () => {
  it('translates all 13 categories in both English and Swahili', () => {
    for (const cat of FINGERPRINT_CATEGORIES) {
      const enVal = translateKey('en', `categories.${cat}`)
      const swVal = translateKey('sw', `categories.${cat}`)
      expect(enVal).not.toBe(`categories.${cat}`)
      expect(swVal).not.toBe(`categories.${cat}`)
    }
  })

  it('interpolates parameters and falls back cleanly', () => {
    expect(translateKey('en', 'popup.detectedCount', { count: 7 })).toBe('7 Detected')
    expect(translateKey('sw', 'popup.detectedCount', { count: 7 })).toBe('7 Zimegunduliwa')
    expect(translateKey('sw', 'missing.key')).toBe('missing.key')
  })
})
