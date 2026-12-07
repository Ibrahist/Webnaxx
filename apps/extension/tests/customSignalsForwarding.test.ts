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
      getManifest: vi.fn(() => ({ version: '0.1.1' })),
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
import { collectDomObservations } from '../src/entrypoints/content.js'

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

  it('forwards custom domRules and collects custom DOM attributes and properties', async () => {
    await state.onMessageListener!(
      {
        type: 'WEBNAXX_SET_SETTINGS',
        patch: {
          customFingerprints: [
            {
              name: 'CustomDomFramework',
              categories: ['javascript-frameworks'],
              website: 'https://dom.example.com',
              icon: 'generic.svg',
              dom: {
                '[data-custom-fw]': {
                  attributes: { 'data-custom-fw': '^([\\d.]+)\\;version:\\1' },
                  properties: { __customFw: '' },
                },
              },
            },
          ],
        },
      },
      {},
    )

    state.tabsGet.mockResolvedValue({ id: 43, url: 'https://dom-site.example.com/' })
    state.tabsSendMessage.mockResolvedValue({
      url: 'https://dom-site.example.com/',
      title: 'DOM Site',
      html: '<html></html>',
      cookies: {},
      scripts: [],
      stylesheets: [],
      meta: {},
      dom: [
        {
          selector: '[data-custom-fw]',
          exists: true,
          attributes: { 'data-custom-fw': '3.1.0' },
          properties: { __customFw: 'true' },
        },
      ],
      js: {},
      css: [],
      fontSamples: [],
      fontFaces: [],
      colorSamples: [],
    })

    const payload = (await state.onMessageListener!(
      { type: 'WEBNAXX_SCAN_TAB', tabId: 43, force: true },
      {},
    )) as { status: string; result?: { technologies: Array<{ name: string; version?: string }> } }

    const sentMsg = state.tabsSendMessage.mock.calls[0]?.[1] as {
      type: string
      domSelectors?: string[]
      domRules?: Record<string, { attributes: string[]; properties: string[] }>
    }
    expect(sentMsg.domSelectors).toContain('[data-custom-fw]')
    expect(sentMsg.domRules?.['[data-custom-fw]']).toEqual({
      attributes: ['data-custom-fw'],
      properties: ['__customFw'],
    })
    expect(payload.status).toBe('ok')
    const detected = payload.result?.technologies.find((t) => t.name === 'CustomDomFramework')
    expect(detected).toBeDefined()
    expect(detected?.version).toBe('3.1.0')
  })

  it('collectDomObservations reads custom attributes and properties via provided domRules', () => {
    const fakeEl = {
      textContent: ' Custom Widget 1.0 ',
      attributes: [
        { name: 'data-custom-fw', value: '3.1.0' },
        { name: 'data-pref-abc', value: 'hello' },
      ],
      getAttribute(name: string) {
        return name === 'data-custom-fw' ? '3.1.0' : null
      },
      __customFw: 'ready',
    }
    vi.stubGlobal('document', {
      querySelector: (sel: string) => (sel === '[data-custom-fw]' ? fakeEl : null),
    })

    try {
      const obs = collectDomObservations(['[data-custom-fw]'], {
        '[data-custom-fw]': {
          attributes: ['data-custom-fw', 'data-pref-'],
          properties: ['__customFw'],
        },
      })

      expect(obs).toEqual([
        {
          selector: '[data-custom-fw]',
          exists: true,
          text: 'Custom Widget 1.0',
          attributes: {
            'data-custom-fw': '3.1.0',
            'data-pref-': 'hello',
          },
          properties: {
            __customFw: 'ready',
          },
        },
      ])
    } finally {
      vi.unstubAllGlobals()
    }
  })
})
