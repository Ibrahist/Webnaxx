// SPDX-License-Identifier: MIT
import browser from 'webextension-polyfill'

export interface PingMessage {
  type: 'WEBNAXX_PING'
}

export interface PingResponse {
  ok: boolean
  version: string
}

browser.runtime.onInstalled.addListener((details) => {
  if (details.reason === 'install') {
    void browser.storage.local.set({
      webnaxx_theme: 'dark',
    })
  }
})

browser.runtime.onMessage.addListener((message: unknown): Promise<PingResponse> | undefined => {
  if (
    typeof message === 'object' &&
    message !== null &&
    'type' in message &&
    (message as PingMessage).type === 'WEBNAXX_PING'
  ) {
    const manifest = browser.runtime.getManifest()
    return Promise.resolve({
      ok: true,
      version: manifest.version,
    })
  }
  return undefined
})
