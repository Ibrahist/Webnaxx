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

  it('neutralizes CSV spreadsheet formula prefixes and escapes pipes in Markdown tables', () => {
    const trickyResult = {
      ...sampleResult,
      technologies: [
        {
          id: 'formula-tech',
          name: '=CMD() | Evil',
          categories: ['miscellaneous' as const],
          website: 'https://example.com/?a=1|2',
          icon: 'generic.svg',
          version: '+1.0|beta',
          confidence: 100,
          matchedSignals: ['-signal'],
        },
        {
          id: 'at-tech',
          name: '@scoped/lib',
          categories: ['javascript-libraries' as const],
          website: 'https://example.com',
          icon: 'generic.svg',
          confidence: 90,
          matchedSignals: ['js:@scoped'],
        },
      ],
    }

    const csv = formatAsCsv(trickyResult)
    const rows = csv.trim().split('\n')
    expect(rows[1]).toContain("'=CMD() | Evil")
    expect(rows[1]).toContain("'+1.0|beta")
    expect(rows[1]).toContain("'-signal")
    expect(rows[2]).toContain("'@scoped/lib")

    const md = formatAsMarkdown(trickyResult)
    const tableRow = md.split('\n').find((line) => line.startsWith('| =CMD()'))
    expect(tableRow).toBeDefined()
    expect(tableRow).toContain('=CMD() \\| Evil')
    expect(tableRow).toContain('+1.0\\|beta')
    expect(tableRow).toContain('https://example.com/?a=1\\|2')
    // Count unescaped pipe separators: 5 columns -> 6 unescaped pipes
    const unescapedPipes = tableRow!.replace(/\\\|/g, '').split('|').length - 1
    expect(unescapedPipes).toBe(6)
  })
})
