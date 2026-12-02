// SPDX-License-Identifier: MIT
import { describe, expect, it } from 'vitest'
import {
  clusterColors,
  deltaE76,
  detectTechnologies,
  parseCssColor,
  rgbToLab,
} from '../src/index.js'

describe('CIELAB color clustering', () => {
  it('parses hex, rgb, rgba, modern rgb, and hsl colors while discarding transparent values', () => {
    expect(parseCssColor('transparent')).toBeNull()
    expect(parseCssColor('rgba(0, 0, 0, 0)')).toBeNull()
    expect(parseCssColor('#0a0a0a')).toEqual({ r: 10, g: 10, b: 10, a: 1 })
    expect(parseCssColor('rgb(37, 99, 235)')).toEqual({ r: 37, g: 99, b: 235, a: 1 })
    expect(parseCssColor('rgb(250 204 21 / 90%)')).toEqual({ r: 250, g: 204, b: 21, a: 0.9 })
    expect(parseCssColor('hsl(221, 83%, 53%)')).toEqual({ r: 36, g: 99, b: 235, a: 1 })
  })

  it('clusters perceptually close shades via CIELAB deltaE76 and suggests roles', () => {
    const blueA = rgbToLab({ r: 37, g: 99, b: 235 })
    const blueB = rgbToLab({ r: 39, g: 102, b: 238 })
    expect(deltaE76(blueA, blueB)).toBeLessThan(3)

    const palette = clusterColors([
      { cssColor: '#0A0A0A', channel: 'background', area: 900000, count: 1 },
      { cssColor: '#141414', channel: 'background', area: 250000, count: 2 },
      { cssColor: '#FFFFFF', channel: 'text', area: 120000, count: 5 },
      { cssColor: 'rgb(37, 99, 235)', channel: 'border', area: 40000, count: 3 },
      { cssColor: 'rgb(39, 102, 238)', channel: 'variable', area: 1200, count: 1 },
      { cssColor: '#FACC15', channel: 'variable', area: 35000, count: 2 },
      { cssColor: '#E11D48', channel: 'border', area: 9000, count: 1 },
    ])

    expect(palette.length).toBeGreaterThanOrEqual(5)
    expect(palette.length).toBeLessThanOrEqual(8)

    const darkBg = palette.find((c) => c.role === 'background')
    const lightText = palette.find((c) => c.role === 'text')
    const accents = palette.filter((c) => c.role === 'accent')

    expect(darkBg).toBeDefined()
    expect(lightText?.hex).toBe('#FFFFFF')
    expect(accents.length).toBeGreaterThanOrEqual(2)
    expect(palette[0]?.rgb).toMatch(/^rgb\(/)
    expect(palette[0]?.hsl).toMatch(/^hsl\(/)
  })

  it('wires color clustering into detectTechnologies', () => {
    const res = detectTechnologies({
      url: 'https://palette.example.com',
      colorSamples: [
        { cssColor: '#FFFFFF', channel: 'background', area: 500000 },
        { cssColor: '#111111', channel: 'text', area: 80000 },
        { cssColor: '#2563EB', channel: 'variable', area: 5000 },
      ],
    })

    expect(res.colors).toHaveLength(3)
    expect(res.colors.some((c) => c.hex === '#2563EB' && c.role === 'accent')).toBe(true)
  })
})
