// SPDX-License-Identifier: MIT
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { assertCompatibleLicense, mergeFingerprints } from '../src/importer.mjs'
import { validateFingerprintDirectory } from '../src/validate.mjs'

describe('Fingerprint database validation', () => {
  it('validates all 24 bundled category files with >= 15 entries each', () => {
    const summary = validateFingerprintDirectory()
    expect(summary.valid).toBe(true)
    expect(summary.fileCount).toBe(24)
    expect(summary.technologyCount).toBeGreaterThanOrEqual(360)
    for (const count of Object.values(summary.countsByCategory)) {
      expect(count).toBeGreaterThanOrEqual(15)
    }
  })

  it('fails on duplicate names, invalid regex, or missing website', () => {
    const tempDir = mkdtempSync(join(tmpdir(), 'webnaxx-fp-'))
    try {
      writeFileSync(
        join(tempDir, 'cms.json'),
        JSON.stringify({
          version: '1.0.0',
          category: 'cms',
          technologies: [
            {
              name: 'DupTech',
              categories: ['cms'],
              website: 'https://dup.example.com',
              icon: 'dup.svg',
              html: ['[invalid('],
            },
            {
              name: 'DupTech',
              categories: ['cms'],
              website: 'not-a-url',
              icon: 'dup.svg',
            },
          ],
        }),
      )

      const summary = validateFingerprintDirectory({
        dataDir: tempDir,
        schemaPath: resolve(import.meta.dirname, '../schema/fingerprint.schema.json'),
        minPerCategory: 1,
      })

      expect(summary.valid).toBe(false)
      expect(summary.issues.some((i) => i.message.includes('Schema error'))).toBe(true)
      expect(summary.issues.some((i) => i.message.includes('Invalid regex'))).toBe(true)
      expect(summary.issues.some((i) => i.message.includes('Duplicate technology name'))).toBe(true)
    } finally {
      rmSync(tempDir, { recursive: true, force: true })
    }
  })
})

describe('Community fingerprint importer', () => {
  it('enforces MIT-compatible license allowlist', () => {
    expect(() => assertCompatibleLicense('MIT')).not.toThrow()
    expect(() => assertCompatibleLicense('Apache-2.0')).not.toThrow()
    expect(() => assertCompatibleLicense('GPL-3.0')).toThrow(/Refusing import/)
    expect(() => assertCompatibleLicense('PROPRIETARY')).toThrow(/Refusing import/)
  })

  it('converts and merges legacy format without duplicating existing entries', () => {
    const tempDir = mkdtempSync(join(tmpdir(), 'webnaxx-import-'))
    try {
      writeFileSync(
        join(tempDir, 'cms.json'),
        JSON.stringify({
          version: '1.0.0',
          category: 'cms',
          technologies: [
            {
              name: 'WordPress',
              categories: ['cms'],
              website: 'https://wordpress.org',
              icon: 'wp.svg',
            },
          ],
        }),
      )

      const res = mergeFingerprints({
        license: 'MIT',
        targetCategory: 'cms',
        dataDir: tempDir,
        inputPayload: {
          technologies: {
            WordPress: {
              cats: [1],
              website: 'https://wordpress.org',
            },
            BackdropCMS: {
              cats: [1],
              website: 'https://backdropcms.org',
              meta: { generator: 'Backdrop CMS' },
            },
          },
        },
      })

      expect(res.skipped).toEqual(['WordPress'])
      expect(res.added).toEqual(['BackdropCMS'])
    } finally {
      rmSync(tempDir, { recursive: true, force: true })
    }
  })
})
