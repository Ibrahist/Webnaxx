// SPDX-License-Identifier: MIT
import { detectTechnologies } from '@webnaxx/detector'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { resetProbeRateLimit, runOptInDeepProbes } from '../src/probes.js'

describe('Opt-in deep probes', () => {
  afterEach(() => {
    resetProbeRateLimit()
    vi.restoreAllMocks()
  })

  it('makes zero network requests when opt-in is disabled', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch')
    const res = await runOptInDeepProbes('https://example.com', false)
    expect(res).toEqual({})
    expect(fetchSpy).not.toHaveBeenCalled()
  })

  it('fetches same-origin robots.txt and wp-json when opted-in and rate-limits repeat calls', async () => {
    const fetchMock = vi.fn(async (url: string | URL | Request) => {
      const target = String(url)
      if (target.endsWith('/robots.txt')) {
        return new Response('User-agent: *\nDisallow: /wp-admin/', { status: 200 })
      }
      if (target.endsWith('/wp-json')) {
        return new Response(JSON.stringify({ namespaces: ['wp/v2'] }), { status: 200 })
      }
      return new Response('', { status: 404 })
    })
    vi.stubGlobal('fetch', fetchMock)

    const first = await runOptInDeepProbes('https://blog.example.com/post', true, 1_000_000)
    expect(first.html).toContain('/wp-includes/')
    expect(first.html).toContain('/wp-content/')
    expect(fetchMock).toHaveBeenCalledTimes(2)

    // Repeat call within cooldown window returns cached result without new network requests
    const second = await runOptInDeepProbes('https://blog.example.com/other', true, 1_005_000)
    expect(second).toEqual(first)
    expect(fetchMock).toHaveBeenCalledTimes(2)

    // After the 5-minute cooldown expires, probes run again
    const afterCooldown = await runOptInDeepProbes(
      'https://blog.example.com/other',
      true,
      1_000_000 + 5 * 60 * 1000,
    )
    expect(afterCooldown).toEqual(first)
    expect(fetchMock).toHaveBeenCalledTimes(4)
  })

  it('ignores generic /cart and /checkout robots.txt rules and detects specific Shopify robots.txt', async () => {
    const fetchMock = vi.fn(async (url: string | URL | Request) => {
      const target = String(url)
      if (target === 'https://generic-shop.example.com/robots.txt') {
        return new Response('User-agent: *\nDisallow: /cart\nDisallow: /checkout\n', {
          status: 200,
        })
      }
      if (target === 'https://real-shopify.example.com/robots.txt') {
        return new Response(
          '# we use Shopify as our ecommerce platform\nUser-agent: *\nDisallow: /admin\n',
          { status: 200 },
        )
      }
      return new Response('', { status: 404 })
    })
    vi.stubGlobal('fetch', fetchMock)

    const genericRes = await runOptInDeepProbes(
      'https://generic-shop.example.com/',
      true,
      1_000_000,
    )
    expect(genericRes).toEqual({})

    const shopifyRes = await runOptInDeepProbes(
      'https://real-shopify.example.com/',
      true,
      1_000_000,
    )
    expect(shopifyRes.html).toBeTruthy()
    const detected = detectTechnologies({
      url: 'https://real-shopify.example.com/',
      html: shopifyRes.html,
    })
    expect(detected.technologies.map((t) => t.name)).toContain('Shopify')
  })

  it('shares the in-flight probe promise across concurrent calls for the same origin without extra requests', async () => {
    let releaseRobots!: (res: Response) => void
    let releaseWpJson!: (res: Response) => void

    const fetchMock = vi.fn((url: string | URL | Request) => {
      const target = String(url)
      if (target.endsWith('/robots.txt')) {
        return new Promise<Response>((resolve) => {
          releaseRobots = resolve
        })
      }
      if (target.endsWith('/wp-json')) {
        return new Promise<Response>((resolve) => {
          releaseWpJson = resolve
        })
      }
      return Promise.resolve(new Response('', { status: 404 }))
    })
    vi.stubGlobal('fetch', fetchMock)

    const p1 = runOptInDeepProbes('https://concurrent.example.com/a', true, 1_000_000)
    const p2 = runOptInDeepProbes('https://concurrent.example.com/b', true, 1_000_100)

    expect(fetchMock).toHaveBeenCalledTimes(2)

    releaseRobots(new Response('User-agent: *\nDisallow: /wp-admin/', { status: 200 }))
    releaseWpJson(new Response(JSON.stringify({ namespaces: ['wp/v2'] }), { status: 200 }))

    const [r1, r2] = await Promise.all([p1, p2])
    expect(r1.html).toContain('/wp-includes/')
    expect(r1.html).toContain('/wp-content/')
    expect(r2).toEqual(r1)
    expect(fetchMock).toHaveBeenCalledTimes(2)
  })
})
