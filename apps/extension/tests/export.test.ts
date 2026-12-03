// SPDX-License-Identifier: MIT
import { detectTechnologies } from '@webnaxx/detector'
import { describe, expect, it } from 'vitest'
import {
  formatAsCsv,
  formatAsJson,
  formatAsMarkdown,
  formatShareableSummary,
  sanitizeWebsiteUrl,
} from '../src/utils/export.js'

describe('Export utilities', () => {
  const sampleResult = detectTechnologies({
    url: 'https://demo.example.com',
    title: 'Demo App',
    meta: { generator: 'Nuxt 3.16.0' },
    js: { '__NUXT__.config': true, 'Vue.version': '3.5.13' },
    fontSamples: [
      {
        fontFamily: '"Quicksand", sans-serif',
        fontWeight: '600',
        textLength: 100,
        visibleArea: 5000,
      },
    ],
    colorSamples: [{ cssColor: '#2563EB', channel: 'variable', area: 1000 }],
  })

  it('sanitizes external website URLs and blocks unsafe schemes', () => {
    expect(sanitizeWebsiteUrl('https://nuxt.com')).toBe('https://nuxt.com/')
    expect(sanitizeWebsiteUrl('http://localhost:3000')).toBe('http://localhost:3000/')
    expect(sanitizeWebsiteUrl('javascript:alert(1)')).toBe('')
    expect(sanitizeWebsiteUrl('data:text/html,hi')).toBe('')
  })

  it('exports valid JSON, CSV, Markdown, and shareable summary', () => {
    const json = JSON.parse(formatAsJson(sampleResult)) as typeof sampleResult
    expect(json.url).toBe('https://demo.example.com')

    const csv = formatAsCsv(sampleResult)
    expect(csv).toContain('Name,Categories,Version,Confidence,Website,Signals')
    expect(csv).toContain('Nuxt')

    const md = formatAsMarkdown(sampleResult)
    expect(md).toContain('# Webnaxx Scan Report')
    expect(md).toContain('## Primary Fonts')
    expect(md).toContain('## Primary Colors')
    expect(md).toContain('#2563EB')

    const summary = formatShareableSummary(sampleResult)
    expect(summary).toContain('Webnaxx Stack Scan — https://demo.example.com')
    expect(summary).toContain('Nuxt')
  })
})
