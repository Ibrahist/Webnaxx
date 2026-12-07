// SPDX-License-Identifier: MIT
import type { ColorSample, DomObservation, FontFaceInfo, FontSample } from '@webnaxx/detector'
import { getFingerprints } from '@webnaxx/fingerprints'
import browser from 'webextension-polyfill'
import type {
  ContentCollectResponse,
  ExtensionMessage,
  MainWorldMessage,
} from '../types/messages.js'
import { extractFingerprintQueryLists, parseDocumentCookies } from '../utils/signals.js'

interface ContentWindow extends Window {
  __webnaxxContentLoaded?: boolean
}

const MAX_HTML_CHARS = 300_000
const MAX_CSS_CHARS = 100_000
const MAX_SAMPLED_ELEMENTS = 250
const MAIN_WORLD_TIMEOUT_MS = 250
const SPA_DEBOUNCE_MS = 800
const SKIP_VISUAL_TAGS = new Set([
  'SCRIPT',
  'STYLE',
  'NOSCRIPT',
  'META',
  'LINK',
  'HEAD',
  'BR',
  'HR',
])

function runWhenIdle(task: () => void): void {
  const w = window as unknown as {
    requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number
  }
  if (typeof w.requestIdleCallback === 'function') {
    w.requestIdleCallback(task, { timeout: 200 })
  } else {
    window.setTimeout(task, 0)
  }
}

function collectMetaTags(): Record<string, string[]> {
  const meta: Record<string, string[]> = {}
  const nodes = document.querySelectorAll('meta[name], meta[property], meta[http-equiv]')
  for (const node of nodes) {
    const key =
      node.getAttribute('name') ??
      node.getAttribute('property') ??
      node.getAttribute('http-equiv') ??
      ''
    const content = node.getAttribute('content') ?? ''
    if (!key) continue
    const lower = key.toLowerCase()
    meta[lower] = [...(meta[lower] ?? []), content.slice(0, 512)]
  }
  return meta
}

function collectCssSignals(): string[] {
  const chunks: string[] = []
  let totalChars = 0

  const pushChunk = (text: string) => {
    if (!text || totalChars >= MAX_CSS_CHARS) return
    const slice = text.slice(0, MAX_CSS_CHARS - totalChars)
    chunks.push(slice)
    totalChars += slice.length
  }

  for (const styleEl of document.querySelectorAll('style')) {
    pushChunk(styleEl.textContent ?? '')
  }

  for (const sheet of Array.from(document.styleSheets)) {
    try {
      const rules = sheet.cssRules
      if (!rules) continue
      const limit = Math.min(rules.length, 150)
      for (let i = 0; i < limit; i += 1) {
        const ruleText = rules[i]?.cssText
        if (ruleText) pushChunk(ruleText)
        if (totalChars >= MAX_CSS_CHARS) break
      }
    } catch {
      // Cross-origin stylesheets throw SecurityError when reading cssRules
    }
  }

  try {
    const rootStyles = getComputedStyle(document.documentElement)
    const customVars: string[] = []
    for (let i = 0; i < rootStyles.length; i += 1) {
      const prop = rootStyles[i]
      if (prop && prop.startsWith('--')) {
        customVars.push(`${prop}:${rootStyles.getPropertyValue(prop).trim()}`)
      }
      if (customVars.length >= 120) break
    }
    if (customVars.length > 0) {
      pushChunk(`:root{${customVars.join(';')}}`)
    }
  } catch {
    // Ignore computed style failure on synthetic docs
  }

  return chunks
}

function collectDomObservations(selectors: string[]): DomObservation[] {
  const observations: DomObservation[] = []
  const fingerprints = getFingerprints()
  const ruleMap = new Map<string, { attributes: Set<string>; properties: Set<string> }>()

  for (const tech of fingerprints) {
    if (!tech.dom || Array.isArray(tech.dom) || typeof tech.dom !== 'object') continue
    for (const [sel, rule] of Object.entries(tech.dom)) {
      const entry = ruleMap.get(sel) ?? {
        attributes: new Set<string>(),
        properties: new Set<string>(),
      }
      for (const attr of Object.keys(rule.attributes ?? {})) entry.attributes.add(attr)
      for (const prop of Object.keys(rule.properties ?? {})) entry.properties.add(prop)
      ruleMap.set(sel, entry)
    }
  }

  for (const selector of selectors) {
    try {
      const el = document.querySelector(selector)
      if (!el) continue

      const attributes: Record<string, string> = {}
      const properties: Record<string, string> = {}
      const meta = ruleMap.get(selector)

      for (const attrName of meta?.attributes ?? []) {
        if (attrName.endsWith('-')) {
          for (const attr of Array.from(el.attributes)) {
            if (attr.name.startsWith(attrName)) {
              attributes[attrName] = attr.value.slice(0, 128)
              break
            }
          }
        } else {
          const val = el.getAttribute(attrName)
          if (val !== null) attributes[attrName] = val.slice(0, 128)
        }
      }

      for (const propName of meta?.properties ?? []) {
        const val = (el as unknown as Record<string, unknown>)[propName]
        if (val !== undefined && val !== null) {
          properties[propName] = typeof val === 'string' ? val.slice(0, 128) : 'true'
        }
      }

      observations.push({
        selector,
        exists: true,
        text: (el.textContent ?? '').trim().slice(0, 120),
        attributes,
        properties,
      })
    } catch {
      // Invalid CSS selector in custom rule
    }
  }

  return observations
}

function collectFontFaceInfo(): FontFaceInfo[] {
  const byFamily = new Map<string, { weight?: string; status?: string; srcUrls: Set<string> }>()

  const upsert = (rawFamily: string, weight?: string, status?: string, urls: string[] = []) => {
    const family = rawFamily.trim().replace(/^['"]+|['"]+$/g, '')
    if (!family) return
    const existing = byFamily.get(family) ?? { weight, status, srcUrls: new Set<string>() }
    if (status === 'loaded' || !existing.status) existing.status = status
    if (weight && !existing.weight) existing.weight = weight
    for (const url of urls) existing.srcUrls.add(url)
    byFamily.set(family, existing)
  }

  try {
    const docFonts = (
      document as unknown as {
        fonts?: Iterable<{ family: string; weight?: string; status?: string }>
      }
    ).fonts
    if (docFonts) {
      for (const face of docFonts) {
        upsert(face.family, face.weight, face.status)
      }
    }
  } catch {
    // Ignore document.fonts access errors
  }

  for (const sheet of Array.from(document.styleSheets)) {
    try {
      for (const rule of Array.from(sheet.cssRules ?? [])) {
        if (rule.type !== 5) continue
        const style = (rule as CSSFontFaceRule).style
        const family = style.getPropertyValue('font-family')
        const weight = style.getPropertyValue('font-weight')
        const src = style.getPropertyValue('src')
        const urls = [...src.matchAll(/url\(\s*['"]?([^'")]+)['"]?\s*\)/gi)]
          .map((m) => m[1] ?? '')
          .filter(Boolean)
        upsert(family, weight || undefined, undefined, urls)
      }
    } catch {
      // Cross-origin stylesheets throw SecurityError
    }
  }

  return [...byFamily.entries()].map(([family, info]) => ({
    family,
    weight: info.weight,
    status: info.status,
    srcUrls: [...info.srcUrls],
  }))
}

function collectVisualSamples(): { fontSamples: FontSample[]; colorSamples: ColorSample[] } {
  const fontSamples: FontSample[] = []
  const colorSamples: ColorSample[] = []

  // Sample CSS color variables from :root
  try {
    const rootStyle = getComputedStyle(document.documentElement)
    let varCount = 0
    for (let i = 0; i < rootStyle.length && varCount < 40; i += 1) {
      const prop = rootStyle[i]
      if (!prop || !prop.startsWith('--')) continue
      const val = rootStyle.getPropertyValue(prop).trim()
      if (/^(?:#[0-9a-f]{3,8}|rgba?\(|hsla?\()/i.test(val)) {
        colorSamples.push({ cssColor: val, channel: 'variable', area: 400, count: 1 })
        varCount += 1
      }
    }
  } catch {
    // Ignore computed style failure on synthetic documents
  }

  const candidates = document.body
    ? [document.body, ...Array.from(document.body.querySelectorAll('*'))]
    : []

  let sampled = 0
  for (const el of candidates) {
    if (sampled >= MAX_SAMPLED_ELEMENTS) break
    if (SKIP_VISUAL_TAGS.has(el.tagName)) continue

    const rect = el.getBoundingClientRect()
    if (rect.width <= 0 || rect.height <= 0) continue

    const style = getComputedStyle(el)
    if (style.display === 'none' || style.visibility === 'hidden' || style.opacity === '0') {
      continue
    }

    sampled += 1
    const area = Math.min(rect.width * rect.height, 1_500_000)

    if (style.backgroundColor) {
      colorSamples.push({ cssColor: style.backgroundColor, channel: 'background', area })
    }

    let directTextLen = 0
    for (const node of Array.from(el.childNodes)) {
      if (node.nodeType === Node.TEXT_NODE) {
        directTextLen += (node.textContent ?? '').trim().length
      }
    }

    if (directTextLen > 0) {
      if (style.color) {
        colorSamples.push({
          cssColor: style.color,
          channel: 'text',
          area: Math.max(16, area * 0.35),
        })
      }
      fontSamples.push({
        fontFamily: style.fontFamily,
        fontWeight: style.fontWeight,
        textLength: directTextLen,
        visibleArea: area,
      })
    }

    if (parseFloat(style.borderTopWidth) > 0 && style.borderTopColor) {
      colorSamples.push({
        cssColor: style.borderTopColor,
        channel: 'border',
        area: Math.max(8, rect.width),
      })
    }
  }

  return { fontSamples, colorSamples }
}

function injectMainWorldFallback(onLoaded: () => void): void {
  if (document.querySelector('script[data-webnaxx-injected="1"]')) return
  try {
    const script = document.createElement('script')
    script.src = browser.runtime.getURL('scripts/injected.js')
    script.dataset.webnaxxInjected = '1'
    script.onload = () => {
      script.remove()
      onLoaded()
    }
    script.onerror = () => script.remove()
    ;(document.head || document.documentElement).appendChild(script)
  } catch {
    // Ignore injection error under restricted documents
  }
}

function queryMainWorldGlobals(
  paths: string[],
): Promise<Record<string, string | number | boolean | null>> {
  return new Promise((resolve) => {
    const nonce = `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`
    let settled = false

    const timer = window.setTimeout(() => {
      if (settled) return
      settled = true
      window.removeEventListener('message', onMessage)
      resolve({})
    }, MAIN_WORLD_TIMEOUT_MS)

    const onMessage = (event: MessageEvent<unknown>) => {
      if (event.source !== window) return
      const data = event.data as Partial<MainWorldMessage> | null
      if (
        !data ||
        data.source !== 'webnaxx-injected' ||
        data.type !== 'GLOBALS_RESULT' ||
        data.nonce !== nonce
      ) {
        return
      }
      if (settled) return
      settled = true
      window.clearTimeout(timer)
      window.removeEventListener('message', onMessage)
      resolve(data.globals ?? {})
    }

    const sendReadRequest = () => {
      if (settled) return
      window.postMessage(
        {
          source: 'webnaxx-content',
          type: 'READ_GLOBALS',
          nonce,
          paths,
        },
        '*',
      )
    }

    window.addEventListener('message', onMessage)
    // Post immediately in case background already injected injected.js into world: 'MAIN',
    // and re-post once fallback <script> finishes loading if needed.
    sendReadRequest()
    injectMainWorldFallback(sendReadRequest)
  })
}

export async function collectPageSignals(queryLists?: {
  jsPaths?: string[]
  domSelectors?: string[]
}): Promise<ContentCollectResponse> {
  const fallback =
    queryLists?.jsPaths && queryLists?.domSelectors ? null : extractFingerprintQueryLists()
  const jsPaths = queryLists?.jsPaths ?? fallback?.jsPaths ?? []
  const domSelectors = queryLists?.domSelectors ?? fallback?.domSelectors ?? []
  const jsGlobals = await queryMainWorldGlobals(jsPaths)

  return new Promise((resolve) => {
    runWhenIdle(() => {
      const scripts = Array.from(document.querySelectorAll('script[src]'))
        .map((el) => (el as HTMLScriptElement).src)
        .filter(Boolean)

      const stylesheets = Array.from(document.querySelectorAll('link[rel="stylesheet"][href]'))
        .map((el) => (el as HTMLLinkElement).href)
        .filter(Boolean)

      const { fontSamples, colorSamples } = collectVisualSamples()

      resolve({
        url: window.location.href,
        title: document.title ?? '',
        html: (document.documentElement?.outerHTML ?? '').slice(0, MAX_HTML_CHARS),
        cookies: parseDocumentCookies(document.cookie ?? ''),
        scripts,
        stylesheets,
        meta: collectMetaTags(),
        dom: collectDomObservations(domSelectors),
        js: jsGlobals,
        css: collectCssSignals(),
        fontSamples,
        fontFaces: collectFontFaceInfo(),
        colorSamples,
      })
    })
  })
}

function setupSpaObservers(): void {
  let lastNotifiedUrl = window.location.href
  let debounceTimer: number | undefined

  const scheduleSpaNotify = (nextUrl: string) => {
    if (nextUrl === lastNotifiedUrl) return
    lastNotifiedUrl = nextUrl
    if (debounceTimer !== undefined) {
      window.clearTimeout(debounceTimer)
    }
    debounceTimer = window.setTimeout(() => {
      void browser.runtime.sendMessage({
        type: 'WEBNAXX_SPA_CHANGED',
        url: nextUrl,
      } satisfies ExtensionMessage)
    }, SPA_DEBOUNCE_MS)
  }

  window.addEventListener('message', (event: MessageEvent<unknown>) => {
    if (event.source !== window) return
    const data = event.data as Partial<MainWorldMessage> | null
    if (data?.source === 'webnaxx-injected' && data.type === 'SPA_NAV' && data.url) {
      scheduleSpaNotify(data.url)
    }
  })

  if (document.body) {
    const observer = new MutationObserver(() => {
      if (window.location.href !== lastNotifiedUrl) {
        scheduleSpaNotify(window.location.href)
      }
    })
    observer.observe(document.body, { childList: true, subtree: true })
  }
}

function bootstrapContentScript(): void {
  const win = window as ContentWindow
  if (win.__webnaxxContentLoaded) return
  win.__webnaxxContentLoaded = true

  setupSpaObservers()

  browser.runtime.onMessage.addListener((message: unknown) => {
    if (
      typeof message === 'object' &&
      message !== null &&
      'type' in message &&
      (message as ExtensionMessage).type === 'WEBNAXX_COLLECT_SIGNALS'
    ) {
      const msg = message as Extract<ExtensionMessage, { type: 'WEBNAXX_COLLECT_SIGNALS' }>
      return collectPageSignals({
        jsPaths: msg.jsPaths,
        domSelectors: msg.domSelectors,
      })
    }
    return undefined
  })
}

if (typeof window !== 'undefined' && typeof document !== 'undefined') {
  bootstrapContentScript()
}
