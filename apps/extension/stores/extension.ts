// SPDX-License-Identifier: MIT
import { defineStore } from 'pinia'

export type ThemeMode = 'dark' | 'light'

export interface ActiveTabSummary {
  tabId: number | null
  url: string
  title: string
  status: 'idle' | 'ready' | 'unsupported'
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
      this.hydrated = true
    },

    async toggleTheme() {
      this.theme = this.theme === 'dark' ? 'light' : 'dark'
      const api = await getBrowserApi()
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
        const response = (await api.runtime.sendMessage({ type: 'WEBNAXX_PING' })) as
          { ok?: boolean } | undefined
        this.pingOk = Boolean(response?.ok)
      } catch {
        this.pingOk = false
      }
    },
  },
})
