// SPDX-License-Identifier: MIT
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
})
