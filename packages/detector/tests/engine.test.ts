// SPDX-License-Identifier: MIT
import { describe, expect, it } from 'vitest'
import { detectTechnologies } from '../src/index.js'
import type { TechnologyFingerprint } from '@webnaxx/fingerprints'

describe('Detection engine', () => {
  it('detects WooCommerce + WordPress + PHP via HTML, meta, scripts, and transitive implies', () => {
    const result = detectTechnologies({
      url: 'https://shop.example.com/',
      title: 'Example Shop',
      meta: {
        generator: ['WordPress 6.7.2', 'WooCommerce 9.4.1'],
      },
      html: '<link rel="stylesheet" href="/wp-content/plugins/woocommerce/assets/css/style.css">',
      scripts: ['https://shop.example.com/wp-includes/js/jquery/jquery.min.js'],
      cookies: {
        wordpress_logged_in_abc: '1',
      },
    })

    const names = result.technologies.map((t) => t.name)
    expect(names).toContain('WooCommerce')
    expect(names).toContain('WordPress')
    expect(names).toContain('PHP')

    const wp = result.technologies.find((t) => t.name === 'WordPress')
    expect(wp?.version).toBe('6.7.2')
    expect(wp?.confidence).toBe(100)
    expect(result.grouped.cms.some((t) => t.name === 'WooCommerce')).toBe(true)
    expect(result.grouped['programming-languages'].some((t) => t.name === 'PHP')).toBe(true)
  })

  it('detects Next.js, React, Node.js, Tailwind CSS, and Vercel Edge Network', () => {
    const result = detectTechnologies({
      url: 'https://app.example.com',
      headers: {
        server: 'Vercel',
        'x-powered-by': 'Next.js 15.1.0',
      },
      html: '<div id="__next"></div><script id="__NEXT_DATA__" type="application/json">{}</script>',
      scripts: ['https://app.example.com/_next/static/chunks/main.js'],
      css: ['*,:after,:before{--tw-border-spacing-x:0;--tw-ring-offset-shadow:0 0 #0000}'],
      js: {
        'next.version': '15.1.0',
        'React.version': '19.0.0',
      },
    })

    const next = result.technologies.find((t) => t.name === 'Next.js')
    const react = result.technologies.find((t) => t.name === 'React')
    expect(next?.version).toBe('15.1.0')
    expect(react?.version).toBe('19.0.0')
    expect(result.technologies.some((t) => t.name === 'Node.js')).toBe(true)
    expect(result.technologies.some((t) => t.name === 'Tailwind CSS')).toBe(true)
    expect(result.technologies.some((t) => t.name === 'Vercel Edge Network')).toBe(true)
  })

  it('detects Nuxt, Vue.js, Google Analytics, and Cloudflare', () => {
    const result = detectTechnologies({
      url: 'https://nuxt.example.com',
      headers: {
        server: 'cloudflare',
        'cf-ray': '8f123abc-FRA',
      },
      meta: {
        generator: 'Nuxt 3.16.0',
      },
      scripts: [
        'https://nuxt.example.com/_nuxt/entry.js',
        'https://www.googletagmanager.com/gtag/js?id=G-12345',
      ],
      cookies: {
        _ga: 'GA1.1.123.456',
      },
      js: {
        '__NUXT__.config': true,
        'Vue.version': '3.5.13',
      },
    })

    expect(result.technologies.find((t) => t.name === 'Nuxt')?.version).toBe('3.16.0')
    expect(result.technologies.find((t) => t.name === 'Vue.js')?.version).toBe('3.5.13')
    expect(result.technologies.some((t) => t.name === 'Google Analytics')).toBe(true)
    expect(result.technologies.some((t) => t.name === 'Cloudflare')).toBe(true)
  })

  it('extracts DOM attribute versions for Angular and detects Nginx', () => {
    const result = detectTechnologies({
      url: 'https://ng.example.com',
      headers: { server: 'nginx/1.26.2' },
      dom: [
        {
          selector: '[ng-version]',
          exists: true,
          attributes: { 'ng-version': '19.1.2' },
        },
      ],
    })

    expect(result.technologies.find((t) => t.name === 'Angular')?.version).toBe('19.1.2')
    expect(result.technologies.find((t) => t.name === 'Nginx')?.version).toBe('1.26.2')
  })

  it('supports excludes, cycle-safe implies, custom fingerprints, and category filtering', () => {
    const custom: TechnologyFingerprint[] = [
      {
        name: 'CustomFrameworkA',
        categories: ['javascript-frameworks'],
        website: 'https://a.example.com',
        icon: 'a.svg',
        html: ['data-custom-a'],
        implies: ['CustomFrameworkB'],
        excludes: ['LegacyLib'],
      },
      {
        name: 'CustomFrameworkB',
        categories: ['javascript-libraries'],
        website: 'https://b.example.com',
        icon: 'b.svg',
        implies: ['CustomFrameworkA'],
      },
      {
        name: 'LegacyLib',
        categories: ['javascript-libraries'],
        website: 'https://legacy.example.com',
        icon: 'legacy.svg',
        html: ['data-legacy'],
      },
    ]

    const res = detectTechnologies(
      {
        url: 'https://custom.example.com',
        html: '<div data-custom-a data-legacy></div>',
      },
      {
        fingerprints: custom,
        enabledCategories: ['javascript-frameworks', 'javascript-libraries'],
      },
    )

    const names = res.technologies.map((t) => t.name)
    expect(names).toContain('CustomFrameworkA')
    expect(names).toContain('CustomFrameworkB')
    expect(names).not.toContain('LegacyLib')
  })

  it('does not detect Magento from a standalone PHPSESSID cookie', () => {
    const phpOnly = detectTechnologies({
      url: 'https://php-app.example.com',
      cookies: { PHPSESSID: 'abc123' },
    })
    const phpOnlyNames = phpOnly.technologies.map((t) => t.name)
    expect(phpOnlyNames).toContain('PHP')
    expect(phpOnlyNames).not.toContain('Magento')

    const magento = detectTechnologies({
      url: 'https://store.example.com',
      cookies: { 'mage-cache-sessid': 'xyz789' },
    })
    expect(magento.technologies.map((t) => t.name)).toContain('Magento')
  })

  it('computes graded confidence percentages from actual matched signals instead of 100% for every detection', () => {
    const htmlOnly = detectTechnologies({
      url: 'https://example.com',
      html: '<div id="__nuxt"></div>',
    })
    const nuxtHtml = htmlOnly.technologies.find((t) => t.name === 'Nuxt')
    const nodeImplied = htmlOnly.technologies.find((t) => t.name === 'Node.js')
    expect(nuxtHtml?.confidence).toBeLessThan(70)
    expect(nuxtHtml?.confidence).toBeGreaterThanOrEqual(45)
    expect(nodeImplied?.confidence).toBeLessThan(nuxtHtml!.confidence)

    const multiSignal = detectTechnologies({
      url: 'https://example.com',
      meta: { generator: 'Nuxt 3.16.0' },
      html: '<div id="__nuxt"></div>',
      scripts: ['https://example.com/_nuxt/entry.js'],
      js: { '__NUXT__.config': true },
    })
    const nuxtFull = multiSignal.technologies.find((t) => t.name === 'Nuxt')
    expect(nuxtFull?.confidence).toBeGreaterThan(nuxtHtml!.confidence)
    expect(nuxtFull?.confidence).toBe(100)

    const serverNoVer = detectTechnologies({
      url: 'https://example.com',
      headers: { server: 'nginx' },
    })
    const serverWithVer = detectTechnologies({
      url: 'https://example.com',
      headers: { server: 'nginx/1.26.2' },
    })
    const nginxNoVer = serverNoVer.technologies.find((t) => t.name === 'Nginx')
    const nginxWithVer = serverWithVer.technologies.find((t) => t.name === 'Nginx')
    expect(nginxNoVer?.confidence).toBeLessThan(100)
    expect(nginxWithVer?.confidence).toBeGreaterThan(nginxNoVer!.confidence)
    expect(nginxWithVer?.confidence).toBeLessThan(100)

    // Explicit \;confidence: tags remain respected verbatim
    const explicit = detectTechnologies({
      url: 'https://example.com',
      cookies: { csrftoken: 'abc' },
    })
    expect(explicit.technologies.find((t) => t.name === 'Django')?.confidence).toBe(50)
  })

  it('does not report shadcn/ui for ordinary --primary or --radius CSS variables', () => {
    const ordinary = detectTechnologies({
      url: 'https://plain.example.com',
      css: [':root{--primary:#c00;--radius:0.5rem;--secondary:#00c}'],
    })
    expect(ordinary.grouped['ui-frameworks']).toEqual([])
    expect(ordinary.grouped['javascript-frameworks']).toEqual([])

    const shadcn = detectTechnologies({
      url: 'https://shadcn.example.com',
      css: [
        ':root{--background:0 0% 100%;--card-foreground:222 47% 11%;--primary:222 47% 11%;--primary-foreground:210 40% 98%;--muted-foreground:215 16% 47%;--radius:0.5rem}',
      ],
    })
    expect(shadcn.technologies.map((t) => t.name)).toContain('shadcn/ui')
  })

  it('does not report daisyUI for generic data-theme CSS selectors', () => {
    const ordinary = detectTechnologies({
      url: 'https://themed.example.com',
      css: ["[data-theme='dark']{color:#fff;background:#111}"],
    })
    expect(ordinary.grouped['ui-frameworks']).toEqual([])
    expect(ordinary.technologies).toEqual([])

    const daisy = detectTechnologies({
      url: 'https://daisy.example.com',
      css: [':root{--fallback-p:#491eff}'],
    })
    expect(daisy.technologies.map((t) => t.name)).toContain('daisyUI')
  })

  it('does not report Fontisto for unrelated .fi- flag icon classes', () => {
    const flagIcons = detectTechnologies({
      url: 'https://flags.example.com',
      css: ['.fi{display:inline-block}.fi-us{background-image:url(/flags/us.svg)}'],
    })
    expect(flagIcons.technologies.map((t) => t.name)).not.toContain('Fontisto')

    const fontisto = detectTechnologies({
      url: 'https://icons.example.com',
      css: ["@font-face{font-family:'fontisto';src:url('/fonts/fontisto.woff2')}"],
    })
    expect(fontisto.technologies.map((t) => t.name)).toContain('Fontisto')
  })
})
