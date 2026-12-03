// SPDX-License-Identifier: MIT
import { FINGERPRINT_CATEGORIES } from '@webnaxx/fingerprints'
import { describe, expect, it } from 'vitest'
import { getCategoryIconClass, getTechnologyIconClass } from '../src/utils/icons.js'

describe('Bootstrap Icons mapping', () => {
  it('provides a Bootstrap Icon class for all 28 detection categories', () => {
    expect(FINGERPRINT_CATEGORIES.length).toBe(28)
    for (const cat of FINGERPRINT_CATEGORIES) {
      const cls = getCategoryIconClass(cat)
      expect(cls).toMatch(/^bi-[a-z0-9-]+$/)
    }
  })

  it('maps branded technologies and falls back to category icon', () => {
    expect(getTechnologyIconClass('WordPress', ['cms'])).toBe('bi-wordpress')
    expect(getTechnologyIconClass('Bootstrap', ['ui-frameworks'])).toBe('bi-bootstrap-fill')
    expect(getTechnologyIconClass('Google Analytics', ['analytics'])).toBe('bi-google')
    expect(getTechnologyIconClass('PHP', ['programming-languages'])).toBe('bi-filetype-php')
    expect(getTechnologyIconClass('Supabase', ['databases'])).toBe('bi-database-fill')
    expect(getTechnologyIconClass('Vercel', ['paas'])).toBe('bi-cloud-upload-fill')
    expect(getTechnologyIconClass('DataDome', ['security'])).toBe('bi-shield-check')
    expect(getTechnologyIconClass('Didomi', ['cookie-compliance'])).toBe('bi-cookie')
    expect(getTechnologyIconClass('Kong', ['reverse-proxies'])).toBe('bi-arrow-left-right')
    expect(getTechnologyIconClass('LiveChat', ['live-chat'])).toBe('bi-chat-dots-fill')
    expect(getTechnologyIconClass('UnknownCustomHost', ['hosting'])).toBe('bi-hdd-network-fill')
    expect(getTechnologyIconClass('UnknownCustomTool', ['cdn'])).toBe('bi-cloud-arrow-down-fill')
  })
})
