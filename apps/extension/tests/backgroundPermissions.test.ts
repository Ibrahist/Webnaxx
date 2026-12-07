// SPDX-License-Identifier: MIT
import { beforeEach, describe, expect, it, vi } from 'vitest'

const state = vi.hoisted(() => ({
  hasHostPerm: false,
  deferPermissionsContains: false,
  resolvePermissionsContains: null as ((granted: boolean) => void) | null,
  onAddedCallbacks: [] as Array<() => void>,
  onRemovedCallbacks: [] as Array<() => void>,
  addHeadersListener: vi.fn(),
  removeHeadersListener: vi.fn(),
  addCompletedListener: vi.fn(),
  removeCompletedListener: vi.fn(),
}))

vi.mock('webextension-polyfill', () => ({
  default: {
    permissions: {
      contains: vi.fn(() => {
        if (state.deferPermissionsContains) {
          return new Promise<boolean>((resolve) => {
            state.resolvePermissionsContains = resolve
          })
        }
        return Promise.resolve(state.hasHostPerm)
      }),
      onAdded: {
        addListener: vi.fn((cb: () => void) => state.onAddedCallbacks.push(cb)),
      },
      onRemoved: {
        addListener: vi.fn((cb: () => void) => state.onRemovedCallbacks.push(cb)),
      },
    },
    webRequest: {
      onHeadersReceived: {
        addListener: state.addHeadersListener,
        removeListener: state.removeHeadersListener,
      },
      onCompleted: {
        addListener: state.addCompletedListener,
        removeListener: state.removeCompletedListener,
      },
    },
    tabs: {
      onRemoved: { addListener: vi.fn() },
    },
    runtime: {
      onInstalled: { addListener: vi.fn() },
      onMessage: { addListener: vi.fn() },
      getManifest: vi.fn(() => ({ version: '0.1.1' })),
    },
    storage: {
      local: {
        get: vi.fn(async () => ({})),
        set: vi.fn(async () => undefined),
      },
    },
  },
}))

import { syncWebRequestObservers } from '../src/entrypoints/background.js'

describe('background webRequest permission gating', () => {
  beforeEach(() => {
    state.hasHostPerm = false
    state.deferPermissionsContains = false
    state.resolvePermissionsContains = null
    state.addHeadersListener.mockClear()
    state.removeHeadersListener.mockClear()
    state.addCompletedListener.mockClear()
    state.removeCompletedListener.mockClear()
  })

  it('registers webRequest listeners synchronously at top level before permissions.contains resolves', async () => {
    vi.resetModules()
    state.hasHostPerm = true
    state.deferPermissionsContains = true
    state.addHeadersListener.mockClear()
    state.addCompletedListener.mockClear()

    await import('../src/entrypoints/background.js')

    // Listeners must already be registered synchronously during module evaluation for MV3 wakeup
    expect(state.addHeadersListener).toHaveBeenCalledTimes(1)
    expect(state.addCompletedListener).toHaveBeenCalledTimes(1)

    // Resolving permissions.contains(true) must not duplicate listeners
    state.resolvePermissionsContains?.(true)
    await Promise.resolve()
    expect(state.addHeadersListener).toHaveBeenCalledTimes(1)
    expect(state.addCompletedListener).toHaveBeenCalledTimes(1)
  })

  it('does not attach webRequest listeners when <all_urls> host permission is not granted', async () => {
    const granted = await syncWebRequestObservers()
    expect(granted).toBe(false)
    expect(state.addHeadersListener).not.toHaveBeenCalled()
    expect(state.addCompletedListener).not.toHaveBeenCalled()
  })

  it('registers listeners on grant and unregisters them on revoke without duplicates', async () => {
    state.hasHostPerm = true
    expect(await syncWebRequestObservers()).toBe(true)
    expect(state.addHeadersListener).toHaveBeenCalledTimes(1)
    expect(state.addCompletedListener).toHaveBeenCalledTimes(1)

    // Re-syncing while already registered should not double-register
    expect(await syncWebRequestObservers()).toBe(true)
    expect(state.addHeadersListener).toHaveBeenCalledTimes(1)
    expect(state.addCompletedListener).toHaveBeenCalledTimes(1)

    // Revoking permission removes observers
    state.hasHostPerm = false
    expect(await syncWebRequestObservers()).toBe(false)
    expect(state.removeHeadersListener).toHaveBeenCalledTimes(1)
    expect(state.removeCompletedListener).toHaveBeenCalledTimes(1)
  })
})
