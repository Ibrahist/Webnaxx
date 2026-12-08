// SPDX-License-Identifier: MIT
import { detectTechnologies, type ScanResult } from '@webnaxx/detector'
import browser from 'webextension-polyfill'
import { runOptInDeepProbes } from '../probes.js'
import type {
  ContentCollectResponse,
  ExtensionMessage,
  ExtensionSettings,
  TabNetworkBuffer,
  TabScanPayload,
} from '../types/messages.js'
import {
  DEFAULT_SETTINGS,
  extractFingerprintQueryLists,
  isHostIgnored,
  isScannableUrl,
  mergeTabSignals,
  parseSetCookieHeader,
} from '../utils/signals.js'

const MAX_BUFFERED_URLS = 200
const SETTINGS_KEY = 'webnaxx_settings'
const TAB_BUFFER_PREFIX = 'webnaxx_tab_buffer_'
const TAB_RESULT_PREFIX = 'webnaxx_tab_result_'

interface SessionStorageArea {
  get(keys?: string | string[] | null): Promise<Record<string, unknown>>
  set(items: Record<string, unknown>): Promise<void>
  remove(keys: string | string[]): Promise<void>
}

interface SerializedTabNetworkBuffer {
  url: string
  headers: Record<string, string[]>
  cookies: Record<string, string>
  requests: string[]
  scripts: string[]
  stylesheets: string[]
  updatedAt: number
}

const tabBuffers = new Map<number, TabNetworkBuffer>()
const tabResults = new Map<number, ScanResult>()

function getSessionStorage(): SessionStorageArea | null {
  const storage = browser.storage as unknown as
    { session?: Partial<SessionStorageArea> } | undefined
  if (
    typeof storage?.session?.get === 'function' &&
    typeof storage.session.set === 'function' &&
    typeof storage.session.remove === 'function'
  ) {
    return storage.session as SessionStorageArea
  }
  const chromeSession = (
    globalThis as unknown as { chrome?: { storage?: { session?: Partial<SessionStorageArea> } } }
  ).chrome?.storage?.session
  if (
    typeof chromeSession?.get === 'function' &&
    typeof chromeSession.set === 'function' &&
    typeof chromeSession.remove === 'function'
  ) {
    return chromeSession as SessionStorageArea
  }
  return null
}

function bufferStorageKey(tabId: number): string {
  return `${TAB_BUFFER_PREFIX}${tabId}`
}

function resultStorageKey(tabId: number): string {
  return `${TAB_RESULT_PREFIX}${tabId}`
}

function serializeBuffer(buf: TabNetworkBuffer): SerializedTabNetworkBuffer {
  const cookieNamesOnly: Record<string, string> = {}
  for (const name of Object.keys(buf.cookies)) {
    cookieNamesOnly[name] = ''
  }
  return {
    url: buf.url,
    headers: buf.headers,
    cookies: cookieNamesOnly,
    requests: [...buf.requests],
    scripts: [...buf.scripts],
    stylesheets: [...buf.stylesheets],
    updatedAt: buf.updatedAt,
  }
}

function deserializeBuffer(raw: unknown): TabNetworkBuffer | undefined {
  if (!raw || typeof raw !== 'object') return undefined
  const obj = raw as Partial<SerializedTabNetworkBuffer>
  return {
    url: typeof obj.url === 'string' ? obj.url : '',
    headers: obj.headers && typeof obj.headers === 'object' ? obj.headers : {},
    cookies: obj.cookies && typeof obj.cookies === 'object' ? obj.cookies : {},
    requests: new Set<string>(Array.isArray(obj.requests) ? obj.requests : []),
    scripts: new Set<string>(Array.isArray(obj.scripts) ? obj.scripts : []),
    stylesheets: new Set<string>(Array.isArray(obj.stylesheets) ? obj.stylesheets : []),
    updatedAt: typeof obj.updatedAt === 'number' ? obj.updatedAt : Date.now(),
  }
}

async function persistTabBuffer(tabId: number, buf: TabNetworkBuffer): Promise<void> {
  const session = getSessionStorage()
  if (!session) return
  try {
    await session.set({ [bufferStorageKey(tabId)]: serializeBuffer(buf) })
  } catch {
    // Ignore session storage quota or availability errors
  }
}

async function loadTabBuffer(tabId: number): Promise<TabNetworkBuffer | undefined> {
  const cached = tabBuffers.get(tabId)
  if (cached) return cached
  const session = getSessionStorage()
  if (!session) return undefined
  try {
    const key = bufferStorageKey(tabId)
    const raw = await session.get(key)
    const restored = deserializeBuffer(raw[key])
    if (restored && !tabBuffers.has(tabId)) {
      tabBuffers.set(tabId, restored)
    }
    return tabBuffers.get(tabId) ?? restored
  } catch {
    return undefined
  }
}

async function persistTabResult(tabId: number, result: ScanResult): Promise<void> {
  tabResults.set(tabId, result)
  const session = getSessionStorage()
  if (!session) return
  try {
    await session.set({ [resultStorageKey(tabId)]: result })
  } catch {
    // Ignore session storage quota or availability errors
  }
}

async function loadTabResult(tabId: number): Promise<ScanResult | undefined> {
  const cached = tabResults.get(tabId)
  if (cached) return cached
  const session = getSessionStorage()
  if (!session) return undefined
  try {
    const key = resultStorageKey(tabId)
    const raw = await session.get(key)
    const restored = raw[key] as ScanResult | undefined
    if (restored && typeof restored === 'object' && !tabResults.has(tabId)) {
      tabResults.set(tabId, restored)
    }
    return tabResults.get(tabId) ?? restored
  } catch {
    return undefined
  }
}

async function deleteTabState(tabId: number): Promise<void> {
  tabBuffers.delete(tabId)
  tabResults.delete(tabId)
  const session = getSessionStorage()
  if (!session) return
  try {
    await session.remove([bufferStorageKey(tabId), resultStorageKey(tabId)])
  } catch {
    // Ignore session storage cleanup errors
  }
}

async function clearAllTabBuffers(): Promise<void> {
  tabBuffers.clear()
  const session = getSessionStorage()
  if (!session) return
  try {
    const all = await session.get(null)
    const bufferKeys = Object.keys(all).filter((k) => k.startsWith(TAB_BUFFER_PREFIX))
    if (bufferKeys.length > 0) {
      await session.remove(bufferKeys)
    }
  } catch {
    // Ignore session storage cleanup errors
  }
}

let cachedSettings: ExtensionSettings | null = null

async function loadSettings(): Promise<ExtensionSettings> {
  if (cachedSettings) return cachedSettings
  const raw = await browser.storage.local.get([SETTINGS_KEY, 'webnaxx_theme'])
  const stored = (raw[SETTINGS_KEY] ?? {}) as Partial<ExtensionSettings>
  const legacyTheme =
    raw.webnaxx_theme === 'light' || raw.webnaxx_theme === 'dark' ? raw.webnaxx_theme : undefined

  cachedSettings = {
    ...DEFAULT_SETTINGS,
    ...stored,
    theme: stored.theme ?? legacyTheme ?? DEFAULT_SETTINGS.theme,
  }
  return cachedSettings
}

async function saveSettings(patch: Partial<ExtensionSettings>): Promise<ExtensionSettings> {
  const current = await loadSettings()
  cachedSettings = {
    ...current,
    ...patch,
  }
  await browser.storage.local.set({
    [SETTINGS_KEY]: cachedSettings,
    webnaxx_theme: cachedSettings.theme,
  })
  return cachedSettings
}

function getOrCreateBuffer(tabId: number, url = ''): TabNetworkBuffer {
  let buf = tabBuffers.get(tabId)
  if (!buf) {
    buf = {
      url,
      headers: {},
      cookies: {},
      requests: new Set<string>(),
      scripts: new Set<string>(),
      stylesheets: new Set<string>(),
      updatedAt: Date.now(),
    }
    tabBuffers.set(tabId, buf)
  }
  return buf
}

let webRequestRegistered = false
let permissionSyncSeq = 0

const onHeadersReceived = (details: browser.WebRequest.OnHeadersReceivedDetailsType) => {
  if (details.tabId < 0) return

  if (details.type === 'main_frame') {
    const fresh = {
      url: details.url,
      headers: {} as Record<string, string[]>,
      cookies: {} as Record<string, string>,
      requests: new Set<string>(),
      scripts: new Set<string>(),
      stylesheets: new Set<string>(),
      updatedAt: Date.now(),
    }
    for (const h of details.responseHeaders ?? []) {
      const name = h.name.toLowerCase()
      const value = h.value ?? ''
      if (name === 'set-cookie') {
        parseSetCookieHeader(value, fresh.cookies)
      } else {
        fresh.headers[name] = [...(fresh.headers[name] ?? []), value]
      }
    }
    tabBuffers.set(details.tabId, fresh)
    void persistTabBuffer(details.tabId, fresh)
  }
}

function recordCompletedRequest(
  buf: TabNetworkBuffer,
  details: browser.WebRequest.OnCompletedDetailsType,
): void {
  if (buf.requests.size < MAX_BUFFERED_URLS) {
    buf.requests.add(details.url)
  }
  if (details.type === 'script' && buf.scripts.size < MAX_BUFFERED_URLS) {
    buf.scripts.add(details.url)
  } else if (details.type === 'stylesheet' && buf.stylesheets.size < MAX_BUFFERED_URLS) {
    buf.stylesheets.add(details.url)
  }
  buf.updatedAt = Date.now()
}

const onRequestCompleted = (details: browser.WebRequest.OnCompletedDetailsType) => {
  if (details.tabId < 0) return
  const existing = tabBuffers.get(details.tabId)
  if (existing) {
    recordCompletedRequest(existing, details)
    void persistTabBuffer(details.tabId, existing)
    return
  }

  void (async () => {
    const restored = (await loadTabBuffer(details.tabId)) ?? getOrCreateBuffer(details.tabId)
    recordCompletedRequest(restored, details)
    await persistTabBuffer(details.tabId, restored)
  })()
}

function registerWebRequestObservers(): void {
  if (webRequestRegistered || !browser.webRequest?.onHeadersReceived) return

  let registered = false
  try {
    // Chrome MV3 requires 'extraHeaders' to expose Set-Cookie in responseHeaders
    ;(
      browser.webRequest.onHeadersReceived.addListener as unknown as (
        cb: typeof onHeadersReceived,
        filter: { urls: string[] },
        extra: string[],
      ) => void
    )(onHeadersReceived, { urls: ['<all_urls>'] }, ['responseHeaders', 'extraHeaders'])
    registered = true
  } catch {
    try {
      browser.webRequest.onHeadersReceived.addListener(
        onHeadersReceived,
        { urls: ['<all_urls>'] },
        ['responseHeaders'],
      )
      registered = true
    } catch {
      // Ignore if host permission is required before attaching webRequest listeners
    }
  }

  if (browser.webRequest.onCompleted) {
    try {
      browser.webRequest.onCompleted.addListener(onRequestCompleted, { urls: ['<all_urls>'] })
      registered = true
    } catch {
      // Ignore if host permission is required before attaching webRequest listeners
    }
  }

  if (registered) {
    webRequestRegistered = true
  }
}

function unregisterWebRequestObservers(): void {
  if (!webRequestRegistered) return
  try {
    browser.webRequest?.onHeadersReceived?.removeListener(onHeadersReceived)
    browser.webRequest?.onCompleted?.removeListener(onRequestCompleted)
  } catch {
    // Ignore listener cleanup failures on partial browser implementations
  }
  tabBuffers.clear()
  webRequestRegistered = false
}

export async function syncWebRequestObservers(): Promise<boolean> {
  if (!browser.permissions?.contains) return false
  const seq = ++permissionSyncSeq
  let granted = false
  try {
    granted = await browser.permissions.contains({ origins: ['<all_urls>'] })
  } catch {
    granted = false
  }

  if (seq !== permissionSyncSeq) return granted

  if (granted) {
    registerWebRequestObservers()
  } else {
    unregisterWebRequestObservers()
    await clearAllTabBuffers()
  }
  return granted
}

async function updateBadge(tabId: number, count: number | null): Promise<void> {
  if (!browser.action?.setBadgeText) return
  try {
    await browser.action.setBadgeText({
      tabId,
      text: count === null ? '' : String(count),
    })
    if (count !== null && browser.action.setBadgeBackgroundColor) {
      await browser.action.setBadgeBackgroundColor({ tabId, color: '#FACC15' })
    }
    const actionWithTextColor = browser.action as unknown as {
      setBadgeTextColor?: (details: { tabId: number; color: string }) => Promise<void>
    }
    if (count !== null && actionWithTextColor.setBadgeTextColor) {
      await actionWithTextColor.setBadgeTextColor({ tabId, color: '#0A0A0A' })
    }
  } catch {
    // Ignore badge styling errors on browsers with partial badge APIs
  }
}

async function injectScriptsIntoTab(tabId: number): Promise<void> {
  if (!browser.scripting?.executeScript) return

  // Attempt direct MAIN-world injection first so strict-CSP sites still expose JS globals
  try {
    await (
      browser.scripting.executeScript as unknown as (opts: {
        target: { tabId: number }
        files: string[]
        world?: 'MAIN' | 'ISOLATED'
      }) => Promise<unknown>
    )({
      target: { tabId },
      files: ['scripts/injected.js'],
      world: 'MAIN',
    })
  } catch {
    // Fallback handled by content.ts <script> tag injection when world: 'MAIN' is unavailable
  }

  await browser.scripting.executeScript({
    target: { tabId },
    files: ['scripts/content.js'],
  })
}

async function scanTab(tabId: number, force = false): Promise<TabScanPayload> {
  const settings = await loadSettings()
  const tab = await browser.tabs.get(tabId)
  const url = tab.url

  if (!isScannableUrl(url)) {
    await updateBadge(tabId, null)
    return { status: 'unsupported' }
  }

  if (isHostIgnored(url, settings.ignoredHosts)) {
    await updateBadge(tabId, null)
    return { status: 'ignored' }
  }

  const cached = await loadTabResult(tabId)
  if (!force && cached && cached.url === url && Date.now() - cached.scannedAt < 5000) {
    return { status: 'ok', result: cached }
  }

  try {
    const { jsPaths, domSelectors, domRules } = extractFingerprintQueryLists(
      settings.customFingerprints,
    )
    await injectScriptsIntoTab(tabId)
    const contentSignals = (await browser.tabs.sendMessage(tabId, {
      type: 'WEBNAXX_COLLECT_SIGNALS',
      jsPaths,
      domSelectors,
      domRules,
    } satisfies ExtensionMessage)) as ContentCollectResponse

    const probeSignals = await runOptInDeepProbes(url, settings.enableDeepProbes)
    const networkBuffer = await loadTabBuffer(tabId)
    const merged = mergeTabSignals(
      {
        ...contentSignals,
        html: [contentSignals.html ?? '', probeSignals.html ?? ''].filter(Boolean).join('\n'),
      },
      networkBuffer,
    )

    const result = detectTechnologies(merged, {
      customFingerprints: settings.customFingerprints,
      enabledCategories: settings.enabledCategories,
    })

    await persistTabResult(tabId, result)
    await updateBadge(tabId, result.technologies.length)
    return { status: 'ok', result }
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err)
    return { status: 'error', error: msg }
  }
}

registerWebRequestObservers()
void syncWebRequestObservers()

browser.permissions?.onAdded?.addListener(() => {
  void syncWebRequestObservers()
})

browser.permissions?.onRemoved?.addListener(() => {
  void syncWebRequestObservers()
})

browser.tabs?.onRemoved?.addListener((tabId) => {
  void deleteTabState(tabId)
})

browser.runtime.onInstalled.addListener((details) => {
  if (details.reason === 'install') {
    void saveSettings(DEFAULT_SETTINGS)
  }
})

browser.runtime.onMessage.addListener((message: unknown, sender): Promise<unknown> | undefined => {
  if (typeof message !== 'object' || message === null || !('type' in message)) {
    return undefined
  }
  const msg = message as ExtensionMessage

  switch (msg.type) {
    case 'WEBNAXX_PING':
      return Promise.resolve({
        ok: true,
        version: browser.runtime.getManifest().version,
      })

    case 'WEBNAXX_SCAN_TAB':
      return scanTab(msg.tabId, Boolean(msg.force))

    case 'WEBNAXX_GET_TAB_RESULT':
      return (async () => {
        const result = await loadTabResult(msg.tabId)
        return {
          status: result ? 'ok' : 'unsupported',
          result,
        } satisfies TabScanPayload
      })()

    case 'WEBNAXX_SPA_CHANGED': {
      const tabId = sender.tab?.id
      if (tabId === undefined) return Promise.resolve({ ok: false })
      return (async () => {
        const settings = await loadSettings()
        if (!settings.autoRescanSpa) return { skipped: true }
        return scanTab(tabId, true)
      })()
    }

    case 'WEBNAXX_GET_SETTINGS':
      return loadSettings()

    case 'WEBNAXX_SET_SETTINGS':
      return saveSettings(msg.patch)

    default:
      return undefined
  }
})
