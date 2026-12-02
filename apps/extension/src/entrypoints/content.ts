// SPDX-License-Identifier: MIT
import browser from 'webextension-polyfill'

export interface ContentPingMessage {
  type: 'WEBNAXX_CONTENT_PING'
}

browser.runtime.onMessage.addListener((message: unknown) => {
  if (
    typeof message === 'object' &&
    message !== null &&
    'type' in message &&
    (message as ContentPingMessage).type === 'WEBNAXX_CONTENT_PING'
  ) {
    return Promise.resolve({ ok: true, url: window.location.href })
  }
  return undefined
})
