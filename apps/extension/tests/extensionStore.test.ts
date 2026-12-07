// SPDX-License-Identifier: MIT
import type { TechnologyFingerprint } from '@webnaxx/fingerprints'
import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const state = vi.hoisted(() => ({
  backgroundSettings: null as Record<string, unknown> | null,
  sendMessageErrors: [] as unknown[],
  storageLocal: {} as Record<string, unknown>,
}))

vi.mock('webextension-polyfill', () => ({
  default: {
    runtime: {
      sendMessage: vi.fn(async (msg: unknown) => {
        try {
          // Firefox uses the structured clone algorithm for runtime.sendMessage,
          // which throws DataCloneError on Vue reactive Proxy objects.
          const cloned = structuredClone(msg) as {
            type?: string
            patch?: Record<string, unknown>
          }
          if (cloned.type === 'WEBNAXX_SET_SETTINGS' && cloned.patch) {
            state.backgroundSettings = {
              ...(state.backgroundSettings ?? {}),
              ...cloned.patch,
            }
            return state.backgroundSettings
          }
          return undefined
        } catch (err) {
          state.sendMessageErrors.push(err)
          throw err
        }
      }),
    },
    storage: {
      local: {
        get: vi.fn(async () => ({ ...state.storageLocal })),
        set: vi.fn(async (items: Record<string, unknown>) => {
          Object.assign(state.storageLocal, structuredClone(items))
        }),
      },
    },
  },
}))

import { useExtensionStore } from '../stores/extension.js'

describe('extension store structured-clone messaging compatibility', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    state.backgroundSettings = null
    state.sendMessageErrors = []
    state.storageLocal = {}
  })

  it('strips Vue reactive proxies before runtime.sendMessage when importing a second custom fingerprint', async () => {
    const store = useExtensionStore()
    const first: TechnologyFingerprint = {
      name: 'CustomOne',
      categories: ['miscellaneous'],
      website: 'https://one.example.com',
      icon: 'generic.svg',
      html: ['data-one'],
    }
    const second: TechnologyFingerprint = {
      name: 'CustomTwo',
      categories: ['miscellaneous'],
      website: 'https://two.example.com',
      icon: 'generic.svg',
      html: ['data-two'],
    }

    await store.updateSettings({ customFingerprints: [first] })

    // Reproduces pages/options.vue: merging reactive items from store.settings.customFingerprints
    const byName = new Map(
      store.settings.customFingerprints.map((item) => [item.name.toLowerCase(), item]),
    )
    byName.set(second.name.toLowerCase(), second)
    await store.updateSettings({ customFingerprints: [...byName.values()] })

    expect(state.sendMessageErrors).toHaveLength(0)
    expect(
      (state.backgroundSettings?.customFingerprints as TechnologyFingerprint[] | undefined)?.map(
        (f) => f.name,
      ),
    ).toEqual(['CustomOne', 'CustomTwo'])
  })
})
