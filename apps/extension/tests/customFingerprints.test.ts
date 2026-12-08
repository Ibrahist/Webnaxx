// SPDX-License-Identifier: MIT
import { getFingerprints } from '@webnaxx/fingerprints'
import { describe, expect, it } from 'vitest'
import { parseCustomFingerprintsJson } from '../src/utils/customFingerprints.js'

describe('Custom fingerprint JSON validator', () => {
  it('parses valid arrays and wrapper objects', () => {
    const res = parseCustomFingerprintsJson(
      JSON.stringify({
        technologies: [
          {
            name: 'InternalUI',
            categories: ['ui-frameworks'],
            website: 'https://ui.example.com',
            html: ['data-internal-ui'],
          },
        ],
      }),
    )
    expect(res).toHaveLength(1)
    expect(res[0]?.name).toBe('InternalUI')
    expect(res[0]?.icon).toBe('generic.svg')
  })

  it('rejects invalid JSON, invalid regexes, and non-http websites', () => {
    expect(() => parseCustomFingerprintsJson('{bad')).toThrow(/Invalid JSON/)
    expect(() =>
      parseCustomFingerprintsJson(
        JSON.stringify([{ name: 'BadUrl', categories: ['cms'], website: 'ftp://x.com' }]),
      ),
    ).toThrow(/website/)
    expect(() =>
      parseCustomFingerprintsJson(
        JSON.stringify([
          { name: 'BadRegex', categories: ['cms'], website: 'https://x.com', html: ['[unclosed('] },
        ]),
      ),
    ).toThrow(/Invalid regex/)
  })

  it('validates and preserves dom, implies, and excludes fields', () => {
    const res = parseCustomFingerprintsJson(
      JSON.stringify([
        {
          name: 'CustomDomWidget',
          categories: ['ui-frameworks'],
          website: 'https://widget.example.com',
          dom: {
            '[data-widget-version]': {
              exists: '',
              text: 'Widget\\s+([\\d.]+)\\;version:\\1',
              attributes: { 'data-widget-version': '^([\\d.]+)\\;version:\\1' },
              properties: { __widgetReady: '' },
            },
          },
          implies: ['React', 'Node.js\\;confidence:50'],
          excludes: 'LegacyWidget',
        },
        {
          name: 'CustomDomArray',
          categories: ['miscellaneous'],
          website: 'https://arr.example.com',
          dom: ['#my-root', '.my-marker'],
          implies: 'CustomDomWidget',
          excludes: ['OldMarker'],
        },
      ]),
    )

    expect(res).toHaveLength(2)
    expect(res[0]?.dom).toEqual({
      '[data-widget-version]': {
        exists: '',
        text: 'Widget\\s+([\\d.]+)\\;version:\\1',
        attributes: { 'data-widget-version': '^([\\d.]+)\\;version:\\1' },
        properties: { __widgetReady: '' },
      },
    })
    expect(res[0]?.implies).toEqual(['React', 'Node.js\\;confidence:50'])
    expect(res[0]?.excludes).toBe('LegacyWidget')
    expect(res[1]?.dom).toEqual(['#my-root', '.my-marker'])
    expect(res[1]?.implies).toBe('CustomDomWidget')
    expect(res[1]?.excludes).toEqual(['OldMarker'])
  })

  it('rejects entries with no detection rules or invalid dom/implies/excludes', () => {
    expect(() =>
      parseCustomFingerprintsJson(
        JSON.stringify([
          {
            name: 'NoRules',
            categories: ['miscellaneous'],
            website: 'https://norules.example.com',
          },
        ]),
      ),
    ).toThrow(/detection rule/i)

    expect(() =>
      parseCustomFingerprintsJson(
        JSON.stringify([
          {
            name: 'EmptyRules',
            categories: ['miscellaneous'],
            website: 'https://empty.example.com',
            html: [],
            implies: ['PHP'],
          },
        ]),
      ),
    ).toThrow(/detection rule/i)

    expect(() =>
      parseCustomFingerprintsJson(
        JSON.stringify([
          {
            name: 'BadDomRegex',
            categories: ['cms'],
            website: 'https://baddom.example.com',
            dom: { '#app': { attributes: { 'data-v': '[unclosed(' } } },
          },
        ]),
      ),
    ).toThrow(/Invalid regex/i)

    expect(() =>
      parseCustomFingerprintsJson(
        JSON.stringify([
          {
            name: 'EmptyDomRule',
            categories: ['cms'],
            website: 'https://emptydom.example.com',
            dom: { '#app': {} },
          },
        ]),
      ),
    ).toThrow(/dom/i)

    expect(() =>
      parseCustomFingerprintsJson(
        JSON.stringify([
          {
            name: 'BadImplies',
            categories: ['cms'],
            website: 'https://badimplies.example.com',
            html: ['ok'],
            implies: [''],
          },
        ]),
      ),
    ).toThrow(/implies/i)
  })

  it('preserves empty-string existence rules in headers, cookies, and meta while rejecting empty html/scripts/css/url', () => {
    const res = parseCustomFingerprintsJson(
      JSON.stringify([
        {
          name: 'ExistsHeaderOnly',
          categories: ['miscellaneous'],
          website: 'https://exists.example.com',
          headers: { 'x-mine': '' },
        },
        {
          name: 'ExistsAllMaps',
          categories: ['miscellaneous'],
          website: 'https://exists-all.example.com',
          headers: { 'x-arr': [''] },
          cookies: { _session: '', _alt: [''] },
          meta: { 'x-meta': '' },
        },
      ]),
    )

    expect(res).toHaveLength(2)
    expect(res[0]?.headers).toEqual({ 'x-mine': '' })
    expect(res[1]?.headers).toEqual({ 'x-arr': [''] })
    expect(res[1]?.cookies).toEqual({ _session: '', _alt: [''] })
    expect(res[1]?.meta).toEqual({ 'x-meta': '' })

    for (const field of ['html', 'scripts', 'css', 'url'] as const) {
      expect(() =>
        parseCustomFingerprintsJson(
          JSON.stringify([
            {
              name: `Empty-${field}`,
              categories: ['miscellaneous'],
              website: 'https://empty.example.com',
              [field]: '',
            },
          ]),
        ),
      ).toThrow(/detection rule/i)

      expect(() =>
        parseCustomFingerprintsJson(
          JSON.stringify([
            {
              name: `EmptyArr-${field}`,
              categories: ['miscellaneous'],
              website: 'https://empty.example.com',
              [field]: [''],
            },
          ]),
        ),
      ).toThrow(/Invalid regex/i)
    }
  })

  it('re-imports every bundled fingerprint without losing any header, cookie, or meta key', () => {
    const bundled = getFingerprints()
    expect(bundled.length).toBeGreaterThanOrEqual(420)

    for (const tech of bundled) {
      const [reimported] = parseCustomFingerprintsJson(JSON.stringify(tech))
      expect(reimported).toBeDefined()
      expect(Object.keys(reimported?.headers ?? {}).sort()).toEqual(
        Object.keys(tech.headers ?? {}).sort(),
      )
      expect(Object.keys(reimported?.cookies ?? {}).sort()).toEqual(
        Object.keys(tech.cookies ?? {}).sort(),
      )
      expect(Object.keys(reimported?.meta ?? {}).sort()).toEqual(
        Object.keys(tech.meta ?? {}).sort(),
      )
    }
  })
})
