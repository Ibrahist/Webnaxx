// SPDX-License-Identifier: MIT
import type { ScanSignals } from '@webnaxx/detector'

const PROBE_COOLDOWN_MS = 5 * 60 * 1000
const PROBE_TIMEOUT_MS = 2500

interface CachedProbeEntry {
  timestamp: number
  result: Partial<ScanSignals>
}

const probeCacheByOrigin = new Map<string, CachedProbeEntry>()

export interface DeepProbeSignals {
  htmlSnippets: string[]
  headers: Record<string, string[]>
}

export function resetProbeRateLimit(): void {
  probeCacheByOrigin.clear()
}

async function fetchSameOriginPath(origin: string, path: string): Promise<string | null> {
  const target = new URL(path, origin)
  if (target.origin !== origin) return null

  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), PROBE_TIMEOUT_MS)
  try {
    const res = await fetch(target.toString(), {
      method: 'GET',
      credentials: 'omit',
      cache: 'no-store',
      signal: controller.signal,
    })
    if (!res.ok) return null
    const text = await res.text()
    return text.slice(0, 32_768)
  } catch {
    return null
  } finally {
    clearTimeout(timer)
  }
}

/**
 * Opt-in, rate-limited same-origin probes (`/robots.txt` and `/wp-json`).
 * Never runs unless `enabled === true`.
 */
export async function runOptInDeepProbes(
  pageUrl: string,
  enabled: boolean,
  now = Date.now(),
): Promise<Partial<ScanSignals>> {
  if (!enabled) return {}

  let origin = ''
  try {
    const parsed = new URL(pageUrl)
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return {}
    origin = parsed.origin
  } catch {
    return {}
  }

  const cached = probeCacheByOrigin.get(origin)
  if (cached !== undefined && now - cached.timestamp < PROBE_COOLDOWN_MS) {
    return { ...cached.result }
  }
  const entry: CachedProbeEntry = { timestamp: now, result: {} }
  probeCacheByOrigin.set(origin, entry)

  const htmlSnippets: string[] = []
  const [robotsTxt, wpJson] = await Promise.all([
    fetchSameOriginPath(origin, '/robots.txt'),
    fetchSameOriginPath(origin, '/wp-json'),
  ])

  if (robotsTxt) {
    if (/\/wp-admin\/|\/wp-includes\//i.test(robotsTxt)) {
      htmlSnippets.push('/wp-includes/')
    }
    if (/#\s*we use shopify as our ecommerce platform/i.test(robotsTxt)) {
      htmlSnippets.push('cdn.shopify.com/')
    }
  }

  if (wpJson) {
    try {
      const parsed = JSON.parse(wpJson) as { namespaces?: unknown }
      if (Array.isArray(parsed.namespaces)) {
        htmlSnippets.push('/wp-content/')
      }
    } catch {
      // Non-JSON response on /wp-json
    }
  }

  const result: Partial<ScanSignals> =
    htmlSnippets.length === 0 ? {} : { html: htmlSnippets.join('\n') }
  entry.result = result
  return { ...result }
}
