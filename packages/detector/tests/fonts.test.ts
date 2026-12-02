// SPDX-License-Identifier: MIT
import { describe, expect, it } from 'vitest'
import { analyzeFonts, detectTechnologies } from '../src/index.js'

describe('Font provenance analyzer', () => {
  it('weights families by text length & area and classifies Google, Adobe, self-hosted, and system fonts', () => {
    const fonts = analyzeFonts(
      [
        {
          fontFamily: '"Quicksand", system-ui, sans-serif',
          fontWeight: '600',
          textLength: 420,
          visibleArea: 48000,
        },
        {
          fontFamily: '"Quicksand", system-ui, sans-serif',
          fontWeight: 'bold',
          textLength: 80,
          visibleArea: 12000,
        },
        {
          fontFamily: '"Brand Display", serif',
          fontWeight: '400',
          textLength: 60,
          visibleArea: 32000,
        },
        {
          fontFamily: '"Proxima Nova", sans-serif',
          fontWeight: 'normal',
          textLength: 120,
          visibleArea: 15000,
        },
        {
          fontFamily: 'system-ui, -apple-system, Arial',
          fontWeight: '400',
          textLength: 40,
          visibleArea: 2000,
        },
      ],
      [
        {
          family: 'Quicksand',
          status: 'loaded',
          srcUrls: ['https://fonts.gstatic.com/s/quicksand/v31/file.woff2'],
        },
        {
          family: 'Brand Display',
          status: 'loaded',
          srcUrls: ['https://cdn.example.com/fonts/brand-display.woff2'],
        },
        {
          family: 'Proxima Nova',
          status: 'loaded',
          srcUrls: ['https://use.typekit.net/af/12345.woff2'],
        },
      ],
      ['https://fonts.googleapis.com/css2?family=Quicksand:wght@400;600;700'],
    )

    expect(fonts.length).toBe(4)
    expect(fonts[0]?.family).toBe('Quicksand')
    expect(fonts[0]?.source).toBe('google-fonts')
    expect(fonts[0]?.weights).toEqual(['600', '700'])

    const brand = fonts.find((f) => f.family === 'Brand Display')
    expect(brand?.source).toBe('self-hosted')

    const proxima = fonts.find((f) => f.family === 'Proxima Nova')
    expect(proxima?.source).toBe('adobe-fonts')
    expect(proxima?.weights).toEqual(['400'])

    const sys = fonts.find((f) => f.family === 'Arial')
    expect(sys?.source).toBe('system')

    const genericOnly = analyzeFonts([
      { fontFamily: 'system-ui, sans-serif', fontWeight: '400', textLength: 20, visibleArea: 500 },
    ])
    expect(genericOnly[0]?.family).toBe('system-ui')
    expect(genericOnly[0]?.source).toBe('system')
  })

  it('wires font analysis into detectTechnologies', () => {
    const res = detectTechnologies({
      url: 'https://fonts.example.com',
      fontSamples: [
        {
          fontFamily: '"Inter", sans-serif',
          fontWeight: '500',
          textLength: 300,
          visibleArea: 25000,
        },
      ],
      stylesheets: ['https://fonts.googleapis.com/css2?family=Inter:wght@500'],
    })

    expect(res.fonts[0]?.family).toBe('Inter')
    expect(res.fonts[0]?.source).toBe('google-fonts')
  })
})
