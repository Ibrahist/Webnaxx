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

  it('parses modern CSS Color 4 functions: oklch, oklab, lab, lch, and color()', () => {
    const oklchRed = parseCssColor('oklch(0.627955 0.257683 29.2339)')
    expect(oklchRed).not.toBeNull()
    expect(oklchRed!.r).toBeGreaterThanOrEqual(253)
    expect(oklchRed!.g).toBeLessThanOrEqual(2)
    expect(oklchRed!.b).toBeLessThanOrEqual(2)
    expect(oklchRed!.a).toBe(1)

    const oklchPct = parseCssColor('oklch(62.7955% 64.42% 0.0812turn / 80%)')
    expect(oklchPct).not.toBeNull()
    expect(oklchPct!.r).toBeGreaterThanOrEqual(250)
    expect(oklchPct!.a).toBeCloseTo(0.8, 2)

    expect(parseCssColor('oklch(0.7 0.15 240 / 0.1)')).toBeNull()
    expect(parseCssColor('oklch(1 0 none)')).toEqual({ r: 255, g: 255, b: 255, a: 1 })
    expect(parseCssColor('oklch(0 0 0)')).toEqual({ r: 0, g: 0, b: 0, a: 1 })

    const oklabRed = parseCssColor('oklab(0.627955 0.224863 0.125846)')
    expect(oklabRed).not.toBeNull()
    expect(oklabRed!.r).toBeGreaterThanOrEqual(253)
    expect(oklabRed!.g).toBeLessThanOrEqual(2)
    expect(oklabRed!.b).toBeLessThanOrEqual(2)

    const labRed = parseCssColor('lab(54.29% 80.81 69.89)')
    expect(labRed).not.toBeNull()
    expect(labRed!.r).toBeGreaterThanOrEqual(252)
    expect(labRed!.g).toBeLessThanOrEqual(3)
    expect(labRed!.b).toBeLessThanOrEqual(3)

    const lchRed = parseCssColor('lch(54.29 106.84 40.85deg)')
    expect(lchRed).not.toBeNull()
    expect(lchRed!.r).toBeGreaterThanOrEqual(252)
    expect(lchRed!.g).toBeLessThanOrEqual(3)
    expect(lchRed!.b).toBeLessThanOrEqual(3)

    expect(parseCssColor('color(srgb 1 0 0)')).toEqual({ r: 255, g: 0, b: 0, a: 1 })
    expect(parseCssColor('color(srgb 0.1451 0.3882 0.9216 / 0.9)')).toEqual({
      r: 37,
      g: 99,
      b: 235,
      a: 0.9,
    })
    expect(parseCssColor('color(srgb-linear 1 0 0)')).toEqual({ r: 255, g: 0, b: 0, a: 1 })

    const p3Red = parseCssColor('color(display-p3 0.9175 0.2003 0.1386)')
    expect(p3Red).not.toBeNull()
    expect(p3Red!.r).toBeGreaterThanOrEqual(253)
    expect(p3Red!.g).toBeLessThanOrEqual(2)
    expect(p3Red!.b).toBeLessThanOrEqual(2)

    const xyzRed = parseCssColor('color(xyz-d65 0.4124 0.2126 0.0193)')
    expect(xyzRed).not.toBeNull()
    expect(xyzRed!.r).toBeGreaterThanOrEqual(253)
    expect(xyzRed!.g).toBeLessThanOrEqual(2)
    expect(xyzRed!.b).toBeLessThanOrEqual(2)

    expect(parseCssColor('color(unknown-space 1 0 0)')).toBeNull()

    const palette = clusterColors([
      { cssColor: 'oklch(0.15 0 0)', channel: 'background', area: 900000 },
      { cssColor: 'oklch(0.98 0 0)', channel: 'text', area: 120000 },
    ])
    expect(palette).toHaveLength(2)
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
