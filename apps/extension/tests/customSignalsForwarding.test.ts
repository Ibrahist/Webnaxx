// SPDX-License-Identifier: MIT
import { beforeEach, describe, expect, it, vi } from 'vitest'

const state = vi.hoisted(() => ({
  onMessageListener: null as
    ((msg: unknown, sender: unknown) => Promise<unknown> | undefined) | null,
  storageLocal: {} as Record<string, unknown>,
  tabsSendMessage: vi.fn(),
  tabsGet: vi.fn(),
  executeScript: vi.fn(async () => []),
}))

vi.mock('webextension-polyfill', () => ({
  default: {
    permissions: {
      contains: vi.fn(async () => false),
      onAdded: { addListener: vi.fn() },
      onRemoved: { addListener: vi.fn() },
    },
    webRequest: {
      onHeadersReceived: { addListener: vi.fn(), removeListener: vi.fn() },
      onCompleted: { addListener: vi.fn(), removeListener: vi.fn() },
    },
    tabs: {
      get: state.tabsGet,
      sendMessage: state.tabsSendMessage,
      onRemoved: { addListener: vi.fn() },
    },
    scripting: {
      executeScript: state.executeScript,
    },
    action: {
      setBadgeText: vi.fn(async () => undefined),
      setBadgeBackgroundColor: vi.fn(async () => undefined),
    },
    runtime: {
      onInstalled: { addListener: vi.fn() },
      onMessage: {
        addListener: vi.fn(
          (cb: (msg: unknown, sender: unknown) => Promise<unknown> | undefined) => {
            state.onMessageListener = cb
          },
        ),
      },
      getManifest: vi.fn(() => ({ version: '0.1.0' })),
    },
    storage: {
      local: {
        get: vi.fn(async (keys: string[]) => {
          const out: Record<string, unknown> = {}
          for (const k of keys) {
            if (k in state.storageLocal) out[k] = state.storageLocal[k]
          }
          return out
        }),
        set: vi.fn(async (patch: Record<string, unknown>) => {
          Object.assign(state.storageLocal, patch)
        }),
      },
    },
  },
}))

import '../src/entrypoints/background.js'

describe('background custom fingerprint query forwarding', () => {
  beforeEach(() => {
    state.storageLocal = {}
    state.tabsSendMessage.mockReset()
    state.tabsGet.mockReset()
    state.executeScript.mockClear()
  })

  it('sends custom jsPaths and domSelectors in WEBNAXX_COLLECT_SIGNALS and matches custom js fingerprints', async () => {
    expect(state.onMessageListener).toBeTypeOf('function')

    await state.onMessageListener!(
      {
        type: 'WEBNAXX_SET_SETTINGS',
        patch: {
          customFingerprints: [
            {
              name: 'MyCustomJsLib',
              categories: ['javascript-libraries'],
              website: 'https://custom.example.com',
              icon: 'generic.svg',
              js: { 'MyCustomGlobal.version': '^([\\d.]+)\\;version:\\1' },
            },
          ],
        },
      },
      {},
    )

    state.tabsGet.mockResolvedValue({ id: 42, url: 'https://site.example.com/' })
    state.tabsSendMessage.mockImplementation(
      async (_tabId: number, msg: { jsPaths?: string[] }) => {
        const js: Record<string, string | boolean> = {}
        if (msg.jsPaths?.includes('MyCustomGlobal.version')) {
          js['MyCustomGlobal.version'] = '2.4.1'
        }
        return {
          url: 'https://site.example.com/',
          title: 'Test Site',
          html: '<html></html>',
          cookies: {},
          scripts: [],
          stylesheets: [],
          meta: {},
          dom: [],
          js,
          css: [],
          fontSamples: [],
          fontFaces: [],
          colorSamples: [],
        }
      },
    )

    const payload = (await state.onMessageListener!(
      { type: 'WEBNAXX_SCAN_TAB', tabId: 42, force: true },
      {},
    )) as { status: string; result?: { technologies: Array<{ name: string; version?: string }> } }

    expect(state.tabsSendMessage).toHaveBeenCalledTimes(1)
    const sentMsg = state.tabsSendMessage.mock.calls[0]?.[1] as {
      type: string
      jsPaths?: string[]
      domSelectors?: string[]
    }
    expect(sentMsg.type).toBe('WEBNAXX_COLLECT_SIGNALS')
    expect(sentMsg.jsPaths).toContain('MyCustomGlobal.version')

    expect(payload.status).toBe('ok')
    const detected = payload.result?.technologies.find((t) => t.name === 'MyCustomJsLib')
    expect(detected).toBeDefined()
    expect(detected?.version).toBe('2.4.1')
  })
})
