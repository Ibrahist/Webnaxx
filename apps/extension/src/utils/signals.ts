// SPDX-License-Identifier: MIT
import type { ScanSignals, TechnologyFingerprint } from '@webnaxx/detector'
import { FINGERPRINT_CATEGORIES, getFingerprints } from '@webnaxx/fingerprints'
import type { DomRuleQuery, ExtensionSettings, TabNetworkBuffer } from '../types/messages.js'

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

/**
 * Normalizes a user-entered ignore-list entry to a bare lowercase hostname.
 * Strips scheme, credentials, port, path, query, fragment, and leading `*.` wildcards.
 * Also strips a leading `www.` when a multi-label domain follows (e.g. `www.example.com` -> `example.com`)
 * so both the apex domain and `www.` (plus subdomains) are ignored consistently.
 */
export function normalizeIgnoredHost(raw: string): string {
  const trimmed = raw.trim().toLowerCase()
  if (!trimmed) return ''

  let candidate = trimmed.replace(/^[a-z][a-z0-9+.-]*:\/\//, '').replace(/^\/+/, '')

  const atIdx = candidate.indexOf('@')
  const delimIdx = candidate.search(/[/?#]/)
  if (atIdx !== -1 && (delimIdx === -1 || atIdx < delimIdx)) {
    candidate = candidate.slice(atIdx + 1)
  }

  candidate = candidate.replace(/^(?:\*\.)+/, '').replace(/^\.+/, '')
  const authority = delimIdx === -1 ? candidate : (candidate.split(/[/?#]/)[0] ?? '')
  if (!authority || authority.includes('*') || /\s/.test(authority)) return ''

  let hostname = ''
  try {
    hostname = new URL(`http://${candidate}`).hostname.toLowerCase()
  } catch {
    return ''
  }

  hostname = hostname.replace(/\.+$/, '')
  if (!hostname || hostname.includes('*') || /\s/.test(hostname)) return ''

  if (hostname.startsWith('www.')) {
    const withoutWww = hostname.slice(4)
    if (withoutWww.includes('.')) {
      hostname = withoutWww
    }
  }

  return hostname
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
    const pattern = normalizeIgnoredHost(raw)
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
  domRules: Record<string, DomRuleQuery>
} {
  const jsSet = new Set<string>()
  const domSet = new Set<string>()
  const ruleSets = new Map<string, { attributes: Set<string>; properties: Set<string> }>()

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
        for (const [sel, rule] of Object.entries(tech.dom)) {
          domSet.add(sel)
          const attrs = Object.keys(rule.attributes ?? {})
          const props = Object.keys(rule.properties ?? {})
          if (attrs.length > 0 || props.length > 0) {
            const entry = ruleSets.get(sel) ?? {
              attributes: new Set<string>(),
              properties: new Set<string>(),
            }
            for (const attr of attrs) entry.attributes.add(attr)
            for (const prop of props) entry.properties.add(prop)
            ruleSets.set(sel, entry)
          }
        }
      }
    }
  }

  const domRules: Record<string, DomRuleQuery> = {}
  for (const [sel, entry] of ruleSets.entries()) {
    domRules[sel] = {
      attributes: [...entry.attributes],
      properties: [...entry.properties],
    }
  }

  return {
    jsPaths: [...jsSet],
    domSelectors: [...domSet],
    domRules,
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
