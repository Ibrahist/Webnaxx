// SPDX-License-Identifier: MIT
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
})
