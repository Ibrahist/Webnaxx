// SPDX-License-Identifier: MIT
import { detectTechnologies, type ScanResult } from '@webnaxx/detector'
import { FINGERPRINT_CATEGORIES } from '@webnaxx/fingerprints'
import { defineStore } from 'pinia'
import type {
  ExtensionMessage,
  ExtensionSettings,
  LocaleCode,
  TabScanPayload,
  ThemeMode,
} from '~/src/types/messages'

export interface ActiveTabSummary {
  tabId: number | null
  url: string
  title: string
  status: 'idle' | 'ready' | 'unsupported' | 'ignored' | 'error'
  messageKey: string
  messageParams?: Record<string, string | number>
  rawMessage?: string
}

const SETTINGS_KEY = 'webnaxx_settings'
const LOCALE_KEY = 'webnaxx_locale'

async function getBrowserApi() {
  try {
    const mod = await import('webextension-polyfill')
    return mod.default
  } catch {
    return null
  }
}

export const useExtensionStore = defineStore('extension', {
  state: () => ({
    theme: 'dark' as ThemeMode,
    locale: 'en' as LocaleCode,
    hydrated: false,
    scanning: false,
    hasHostPermission: false,
    settings: {
      theme: 'dark',
      locale: 'en',
      enabledCategories: [...FINGERPRINT_CATEGORIES],
      ignoredHosts: [],
      enableDeepProbes: false,
      autoRescanSpa: true,
      customFingerprints: [],
    } as ExtensionSettings,
    scanResult: null as ScanResult | null,
    activeTab: {
      tabId: null,
      url: '',
      title: '',
      status: 'idle',
      messageKey: 'popup.statusReady',
    } as ActiveTabSummary,
    pingOk: false,
    extensionVersion: '0.1.1',
  }),

  actions: {
    async hydrate() {
      const api = await getBrowserApi()
      if (api?.runtime?.getManifest) {
        this.extensionVersion = api.runtime.getManifest().version
      }

      if (api?.runtime?.sendMessage) {
        try {
          const loaded = (await api.runtime.sendMessage({
            type: 'WEBNAXX_GET_SETTINGS',
          } satisfies ExtensionMessage)) as ExtensionSettings | undefined
          if (loaded && typeof loaded === 'object') {
            this.settings = loaded
            this.theme = loaded.theme
            this.locale = loaded.locale ?? 'en'
          }
        } catch {
          // Fallback to direct storage read
        }
      }

      if (api?.storage?.local) {
        const stored = await api.storage.local.get([SETTINGS_KEY, 'webnaxx_theme', LOCALE_KEY])
        const s = stored[SETTINGS_KEY] as Partial<ExtensionSettings> | undefined
        if (s) {
          this.settings = { ...this.settings, ...s }
        }
        if (stored.webnaxx_theme === 'light' || stored.webnaxx_theme === 'dark') {
          this.theme = stored.webnaxx_theme
          this.settings.theme = stored.webnaxx_theme
        }
        if (stored[LOCALE_KEY] === 'en' || stored[LOCALE_KEY] === 'sw') {
          this.locale = stored[LOCALE_KEY]
          this.settings.locale = stored[LOCALE_KEY]
        }
      }

      await this.checkHostPermission()
      await this.refreshActiveTab()
      if (this.activeTab.tabId !== null && this.activeTab.status === 'ready') {
        await this.scanActiveTab(false)
      }
      this.hydrated = true
    },

    async updateSettings(patch: Partial<ExtensionSettings>) {
      const plainPatch = JSON.parse(JSON.stringify(patch)) as Partial<ExtensionSettings>
      this.settings = { ...this.settings, ...plainPatch }
      if (plainPatch.theme) this.theme = plainPatch.theme
      if (plainPatch.locale) this.locale = plainPatch.locale

      const api = await getBrowserApi()
      if (api?.runtime?.sendMessage) {
        try {
          const saved = (await api.runtime.sendMessage({
            type: 'WEBNAXX_SET_SETTINGS',
            patch: plainPatch,
          } satisfies ExtensionMessage)) as ExtensionSettings | undefined
          if (saved) this.settings = saved
        } catch {
          // Fallback below
        }
      }

      if (api?.storage?.local) {
        await api.storage.local.set({
          [SETTINGS_KEY]: JSON.parse(JSON.stringify(this.settings)),
          webnaxx_theme: this.theme,
          [LOCALE_KEY]: this.locale,
        })
      }
    },

    async toggleTheme() {
      const next: ThemeMode = this.theme === 'dark' ? 'light' : 'dark'
      await this.updateSettings({ theme: next })
    },

    async setLocale(locale: LocaleCode) {
      await this.updateSettings({ locale })
    },

    async checkHostPermission() {
      const api = await getBrowserApi()
      if (!api?.permissions?.contains) {
        this.hasHostPermission = false
        return
      }
      try {
        this.hasHostPermission = await api.permissions.contains({ origins: ['<all_urls>'] })
      } catch {
        this.hasHostPermission = false
      }
    },

    async requestHostPermission() {
      const api = await getBrowserApi()
      if (!api?.permissions?.request) return
      try {
        this.hasHostPermission = await api.permissions.request({ origins: ['<all_urls>'] })
      } catch {
        this.hasHostPermission = false
      }
    },

    async revokeHostPermission() {
      const api = await getBrowserApi()
      if (!api?.permissions?.remove) return
      try {
        const removed = await api.permissions.remove({ origins: ['<all_urls>'] })
        if (removed) this.hasHostPermission = false
      } catch {
        // Ignore if permission wasn't granted
      }
    },

    async refreshActiveTab() {
      const api = await getBrowserApi()
      if (!api?.tabs?.query) {
        this.activeTab = {
          tabId: null,
          url: 'https://example.com',
          title: 'Web Preview Mode',
          status: 'ready',
          messageKey: 'popup.statusWebPreview',
        }
        return
      }

      const tabs = await api.tabs.query({ active: true, currentWindow: true })
      const tab = tabs[0]
      const url = tab?.url ?? ''
      const isHttp = url.startsWith('http://') || url.startsWith('https://')

      this.activeTab = {
        tabId: tab?.id ?? null,
        url,
        title: tab?.title ?? '',
        status: isHttp ? 'ready' : 'unsupported',
        messageKey: isHttp ? 'popup.statusReachable' : 'popup.statusUnsupported',
      }

      try {
        const response = (await api.runtime.sendMessage({
          type: 'WEBNAXX_PING',
        } satisfies ExtensionMessage)) as { ok?: boolean } | undefined
        this.pingOk = Boolean(response?.ok)
      } catch {
        this.pingOk = false
      }
    },

    async scanActiveTab(force = true) {
      const api = await getBrowserApi()
      if (!api?.runtime?.sendMessage || this.activeTab.tabId === null) {
        this.loadDemoScan()
        return
      }

      this.scanning = true
      try {
        const payload = (await api.runtime.sendMessage({
          type: 'WEBNAXX_SCAN_TAB',
          tabId: this.activeTab.tabId,
          force,
        } satisfies ExtensionMessage)) as TabScanPayload | undefined

        if (!payload) return
        if (payload.status === 'ok' && payload.result) {
          this.scanResult = payload.result
          this.activeTab.status = 'ready'
          this.activeTab.messageKey = 'popup.statusDetected'
          this.activeTab.messageParams = { count: payload.result.technologies.length }
          this.activeTab.rawMessage = undefined
        } else if (payload.status === 'ignored') {
          this.scanResult = null
          this.activeTab.status = 'ignored'
          this.activeTab.messageKey = 'popup.statusIgnored'
          this.activeTab.messageParams = undefined
          this.activeTab.rawMessage = undefined
        } else if (payload.status === 'unsupported') {
          this.scanResult = null
          this.activeTab.status = 'unsupported'
          this.activeTab.messageKey = 'popup.statusUnsupported'
          this.activeTab.messageParams = undefined
          this.activeTab.rawMessage = undefined
        } else {
          this.activeTab.status = 'error'
          this.activeTab.messageKey = 'popup.statusError'
          this.activeTab.messageParams = undefined
          this.activeTab.rawMessage = payload.error
        }
      } catch (err) {
        this.activeTab.status = 'error'
        this.activeTab.messageKey = 'popup.statusScanFailed'
        this.activeTab.messageParams = undefined
        this.activeTab.rawMessage = err instanceof Error ? err.message : undefined
      } finally {
        this.scanning = false
      }
    },

    loadDemoScan() {
      this.scanResult = detectTechnologies(
        {
          url: 'https://demo.webnaxx.org',
          title: 'Webnaxx Interactive Demo Stack',
          headers: {
            server: 'cloudflare',
            'cf-ray': 'demo-ray-id',
            'alt-svc': 'h3=":443"',
          },
          meta: {
            generator: 'Nuxt 3.16.0',
          },
          html: '<div id="__nuxt"></div>',
          scripts: [
            'https://demo.webnaxx.org/_nuxt/entry.js',
            'https://www.googletagmanager.com/gtag/js?id=G-DEMO',
          ],
          css: ['--tw-border-spacing-x: 0;--tw-ring-offset-shadow: 0 0 #0000;'],
          js: {
            '__NUXT__.config': true,
            'Vue.version': '3.5.13',
            gtag: true,
          },
          fontSamples: [
            {
              fontFamily: '"Quicksand", system-ui, sans-serif',
              fontWeight: '600',
              textLength: 420,
              visibleArea: 52000,
            },
            {
              fontFamily: 'ui-monospace, monospace',
              fontWeight: '500',
              textLength: 80,
              visibleArea: 8000,
            },
          ],
          fontFaces: [
            {
              family: 'Quicksand',
              status: 'loaded',
              srcUrls: ['/_nuxt/quicksand-latin-600-normal.woff2'],
            },
          ],
          colorSamples: [
            { cssColor: '#0A0A0A', channel: 'background', area: 900000 },
            { cssColor: '#141414', channel: 'background', area: 280000 },
            { cssColor: '#FFFFFF', channel: 'text', area: 120000 },
            { cssColor: '#2563EB', channel: 'border', area: 45000 },
            { cssColor: '#FACC15', channel: 'variable', area: 35000 },
          ],
        },
        {
          enabledCategories: this.settings.enabledCategories,
          customFingerprints: this.settings.customFingerprints,
        },
      )
      this.activeTab.messageKey = 'popup.statusDetected'
      this.activeTab.messageParams = { count: this.scanResult.technologies.length }
      this.activeTab.rawMessage = undefined
    },
  },
})
