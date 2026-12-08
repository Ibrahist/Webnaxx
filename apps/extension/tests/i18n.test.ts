// SPDX-License-Identifier: MIT
import { FINGERPRINT_CATEGORIES } from '@webnaxx/fingerprints'
import { describe, expect, it } from 'vitest'
import { translateKey } from '../src/i18n/translate.js'

describe('English UI messages', () => {
  it('resolves all 28 category labels', () => {
    for (const cat of FINGERPRINT_CATEGORIES) {
      const val = translateKey(`categories.${cat}`)
      expect(val).not.toBe(`categories.${cat}`)
    }
  })

  it('interpolates parameters and falls back cleanly on missing keys', () => {
    expect(translateKey('popup.detectedCount', { count: 7 })).toBe('7 Detected')
    expect(translateKey('options.importedCount', { count: 3 })).toBe('3 imported')
    expect(translateKey('missing.key')).toBe('missing.key')
  })

  it('resolves all popup status messages, nav labels, and options labels', () => {
    const keys = [
      'nav.primaryNav',
      'nav.switchToLight',
      'nav.switchToDark',
      'options.uploadCustomLabel',
      'options.customJsonLabel',
      'popup.loading',
      'popup.untitledTab',
      'popup.statusReady',
      'popup.statusWebPreview',
      'popup.statusReachable',
      'popup.statusUnsupported',
      'popup.statusIgnored',
      'popup.statusError',
      'popup.statusScanFailed',
    ]

    for (const key of keys) {
      const val = translateKey(key)
      expect(val).not.toBe(key)
      expect(val.length).toBeGreaterThan(0)
    }

    expect(translateKey('popup.statusDetected', { count: 4 })).toBe('Detected 4 technologies')
  })
})
