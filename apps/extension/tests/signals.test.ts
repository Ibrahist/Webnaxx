// SPDX-License-Identifier: MIT
import { describe, expect, it } from 'vitest'
import { collectGlobalsFromWindow } from '../src/entrypoints/injected.js'
import {
  extractFingerprintQueryLists,
  isHostIgnored,
  isScannableUrl,
  mergeTabSignals,
  normalizeIgnoredHost,
  parseDocumentCookies,
  parseSetCookieHeader,
} from '../src/utils/signals.js'

describe('Phase 3 signal helpers', () => {
  it('parses Set-Cookie headers and document.cookie strings keeping cookie names only', () => {
    const cookies: Record<string, string> = {}
    parseSetCookieHeader('wordpress_logged_in_123=secret_abc; Path=/; HttpOnly', cookies)
    parseSetCookieHeader('PHPSESSID=secret_xyz123; Secure', cookies)
    expect(cookies).toEqual({
      wordpress_logged_in_123: '',
      PHPSESSID: '',
    })

    expect(parseDocumentCookies('_ga=GA1.1.123; _fbp=fb.1.456')).toEqual({
      _ga: '',
      _fbp: '',
    })
  })

  it('checks ignored hosts and scannable HTTP(S) URLs', () => {
    expect(isScannableUrl('https://example.com')).toBe(true)
    expect(isScannableUrl('http://localhost:3000')).toBe(true)
    expect(isScannableUrl('chrome://extensions')).toBe(false)
    expect(isScannableUrl('about:debugging')).toBe(false)

    expect(isHostIgnored('https://sub.internal.corp/app', ['internal.corp'])).toBe(true)
    expect(isHostIgnored('https://example.com', ['internal.corp'])).toBe(false)
  })

  it('normalizes ignore-list entries to bare hostnames and strips leading www.', () => {
    expect(normalizeIgnoredHost('*.example.com')).toBe('example.com')
    expect(normalizeIgnoredHost('example.com:8080')).toBe('example.com')
    expect(normalizeIgnoredHost('https://user:pass@example.com:8443/path?q=1#top')).toBe(
      'example.com',
    )
    expect(normalizeIgnoredHost('www.example.com')).toBe('example.com')
    expect(normalizeIgnoredHost('HTTPS://WWW.Example.COM/about')).toBe('example.com')
    expect(normalizeIgnoredHost('localhost:3000')).toBe('localhost')
    expect(normalizeIgnoredHost('example.com.')).toBe('example.com')
    expect(normalizeIgnoredHost('www.com')).toBe('www.com')
    expect(normalizeIgnoredHost('bad.*.example.com')).toBe('')
    expect(normalizeIgnoredHost('   ')).toBe('')

    expect(isHostIgnored('https://example.com/page', ['*.example.com'])).toBe(true)
    expect(isHostIgnored('https://example.com/page', ['example.com:8080'])).toBe(true)
    expect(isHostIgnored('https://example.com/page', ['www.example.com'])).toBe(true)
    expect(isHostIgnored('https://www.example.com/page', ['www.example.com'])).toBe(true)
  })

  it('extracts JS global paths and DOM selectors from fingerprint catalog', () => {
    const lists = extractFingerprintQueryLists()
    expect(lists.jsPaths).toContain('React.version')
    expect(lists.jsPaths).toContain('__NUXT__.config')
    expect(lists.domSelectors).toContain('[ng-version]')
  })

  it('merges content signals with background network buffers', () => {
    const merged = mergeTabSignals(
      {
        url: 'https://shop.example.com',
        title: 'Shop',
        scripts: ['https://shop.example.com/a.js'],
        cookies: { _ga: '1' },
      },
      {
        url: 'https://shop.example.com',
        headers: { server: ['cloudflare'] },
        cookies: { __cf_bm: 'token' },
        requests: new Set(['https://cdn.example.com/app.js']),
        scripts: new Set(['https://shop.example.com/b.js']),
        stylesheets: new Set(['https://shop.example.com/style.css']),
        updatedAt: 1,
      },
    )

    expect(merged.headers).toEqual({ server: ['cloudflare'] })
    expect(merged.cookies).toEqual({ __cf_bm: 'token', _ga: '1' })
    expect(merged.scripts).toEqual([
      'https://shop.example.com/a.js',
      'https://shop.example.com/b.js',
    ])
    expect(merged.requests).toEqual(['https://cdn.example.com/app.js'])
  })

  it('reads main-world dotted global paths safely without throwing on getters', () => {
    const mockWindow = {
      React: { version: '19.0.0' },
      gtag: () => undefined,
      get broken() {
        throw new Error('restricted')
      },
    }

    const globals = collectGlobalsFromWindow(mockWindow, [
      'React.version',
      'gtag',
      'broken.nested',
      'missing.path',
    ])

    expect(globals).toEqual({
      'React.version': '19.0.0',
      gtag: true,
    })
  })
})
