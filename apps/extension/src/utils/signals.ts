// SPDX-License-Identifier: MIT
import type { ScanSignals, TechnologyFingerprint } from '@webnaxx/detector'
import { FINGERPRINT_CATEGORIES, getFingerprints } from '@webnaxx/fingerprints'
import type { ExtensionSettings, TabNetworkBuffer } from '../types/messages.js'

export const DEFAULT_SETTINGS: ExtensionSettings = {
  theme: 'dark',
  locale: 'en',
  enabledCategories: [...FINGERPRINT_CATEGORIES],
  ignoredHosts: [],
  enableDeepProbes: false,
  autoRescanSpa: true,
  customFingerprints: [],
}

/**
 * Extracts cookie name -> value pairs from a `Cookie` or `Set-Cookie` header string.
 */
export function parseSetCookieHeader(headerValue: string, target: Record<string, string>): void {
  const firstSegment = headerValue.split(';')[0]
  if (!firstSegment) return
  const eqIdx = firstSegment.indexOf('=')
  if (eqIdx <= 0) return
  const name = firstSegment.slice(0, eqIdx).trim()
  const value = firstSegment.slice(eqIdx + 1).trim()
  if (name) {
    target[name] = value.slice(0, 128)
  }
}

export function parseDocumentCookies(cookieString: string): Record<string, string> {
  const out: Record<string, string> = {}
  if (!cookieString) return out
  for (const part of cookieString.split(';')) {
    const eqIdx = part.indexOf('=')
    if (eqIdx <= 0) continue
    const name = part.slice(0, eqIdx).trim()
    const value = part.slice(eqIdx + 1).trim()
    if (name) {
      out[name] = value.slice(0, 128)
    }
  }
  return out
}

export function isHostIgnored(url: string, ignoredHosts: string[]): boolean {
  if (!url || ignoredHosts.length === 0) return false
  let host = ''
  try {
    host = new URL(url).hostname.toLowerCase()
  } catch {
    return false
  }
  return ignoredHosts.some((raw) => {
    const pattern = raw.trim().toLowerCase()
    if (!pattern) return false
    return host === pattern || host.endsWith(`.${pattern}`)
  })
}

export function isScannableUrl(url: string | undefined): url is string {
  if (!url) return false
  return url.startsWith('http://') || url.startsWith('https://')
}

export function extractFingerprintQueryLists(custom: TechnologyFingerprint[] = []): {
  jsPaths: string[]
  domSelectors: string[]
} {
  const jsSet = new Set<string>()
  const domSet = new Set<string>()

  for (const tech of getFingerprints(custom)) {
    for (const path of Object.keys(tech.js ?? {})) {
      jsSet.add(path)
    }
    if (tech.dom) {
      if (typeof tech.dom === 'string') {
        domSet.add(tech.dom)
      } else if (Array.isArray(tech.dom)) {
        for (const sel of tech.dom) domSet.add(sel)
      } else {
        for (const sel of Object.keys(tech.dom)) domSet.add(sel)
      }
    }
  }

  return {
    jsPaths: [...jsSet],
    domSelectors: [...domSet],
  }
}

export function mergeTabSignals(
  contentSignals: Partial<ScanSignals>,
  networkBuffer: TabNetworkBuffer | undefined,
): ScanSignals {
  const scripts = new Set<string>([
    ...(contentSignals.scripts ?? []),
    ...(networkBuffer ? [...networkBuffer.scripts] : []),
  ])
  const stylesheets = new Set<string>([
    ...(contentSignals.stylesheets ?? []),
    ...(networkBuffer ? [...networkBuffer.stylesheets] : []),
  ])
  const requests = new Set<string>([
    ...(contentSignals.requests ?? []),
    ...(networkBuffer ? [...networkBuffer.requests] : []),
  ])

  const cookies: Record<string, string> = {
    ...(networkBuffer?.cookies ?? {}),
    ...(contentSignals.cookies ?? {}),
  }

  return {
    url: contentSignals.url || networkBuffer?.url || '',
    title: contentSignals.title ?? '',
    html: contentSignals.html,
    headers: networkBuffer?.headers ?? {},
    cookies,
    scripts: [...scripts],
    stylesheets: [...stylesheets],
    requests: [...requests],
    meta: contentSignals.meta,
    dom: contentSignals.dom,
    js: contentSignals.js,
    css: contentSignals.css,
    fontSamples: contentSignals.fontSamples,
    fontFaces: contentSignals.fontFaces,
    colorSamples: contentSignals.colorSamples,
  }
}
