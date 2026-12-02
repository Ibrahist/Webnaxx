// SPDX-License-Identifier: MIT
import type { ScanResult } from '@webnaxx/detector'
import { defineStore } from 'pinia'
import type { ExtensionMessage, TabScanPayload, ThemeMode } from '~/src/types/messages'

export interface ActiveTabSummary {
  tabId: number | null
  url: string
  title: string
  status: 'idle' | 'ready' | 'unsupported' | 'ignored' | 'error'
  message: string
}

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
    hydrated: false,
    scanning: false,
    scanResult: null as ScanResult | null,
    activeTab: {
      tabId: null,
      url: '',
      title: '',
      status: 'idle',
      message: 'Ready to inspect active tab',
    } as ActiveTabSummary,
    pingOk: false,
    extensionVersion: '0.1.0',
  }),

  actions: {
    async hydrate() {
      const api = await getBrowserApi()
      if (api?.runtime?.getManifest) {
        this.extensionVersion = api.runtime.getManifest().version
      }

      if (api?.storage?.local) {
        const stored = await api.storage.local.get('webnaxx_theme')
        if (stored.webnaxx_theme === 'light' || stored.webnaxx_theme === 'dark') {
          this.theme = stored.webnaxx_theme
        }
      }

      await this.refreshActiveTab()
      if (this.activeTab.tabId !== null && this.activeTab.status === 'ready') {
        await this.scanActiveTab(false)
      }
      this.hydrated = true
    },

    async toggleTheme() {
      this.theme = this.theme === 'dark' ? 'light' : 'dark'
      const api = await getBrowserApi()
      if (api?.runtime?.sendMessage) {
        try {
          await api.runtime.sendMessage({
            type: 'WEBNAXX_SET_SETTINGS',
            patch: { theme: this.theme },
          } satisfies ExtensionMessage)
        } catch {
          // Fallback to direct storage write when running without worker
        }
      }
      if (api?.storage?.local) {
        await api.storage.local.set({ webnaxx_theme: this.theme })
      }
    },

    async refreshActiveTab() {
      const api = await getBrowserApi()
      if (!api?.tabs?.query) {
        this.activeTab = {
          tabId: null,
          url: 'https://example.com',
          title: 'Preview Mode (Non-Extension)',
          status: 'ready',
          message: 'Running outside extension host',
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
        title: tab?.title ?? 'Untitled tab',
        status: isHttp ? 'ready' : 'unsupported',
        message: isHttp
          ? 'Active tab reachable for local inspection'
          : 'Internal browser pages cannot be scanned',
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
          this.activeTab.message = `Detected ${payload.result.technologies.length} technologies`
        } else if (payload.status === 'ignored') {
          this.scanResult = null
          this.activeTab.status = 'ignored'
          this.activeTab.message = 'Site is on your ignore list'
        } else if (payload.status === 'unsupported') {
          this.scanResult = null
          this.activeTab.status = 'unsupported'
          this.activeTab.message = 'Internal browser pages cannot be scanned'
        } else {
          this.activeTab.status = 'error'
          this.activeTab.message = payload.error ?? 'Unable to scan this tab'
        }
      } catch (err) {
        this.activeTab.status = 'error'
        this.activeTab.message = err instanceof Error ? err.message : 'Scan failed'
      } finally {
        this.scanning = false
      }
    },
  },
})
