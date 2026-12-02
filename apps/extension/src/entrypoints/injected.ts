// SPDX-License-Identifier: MIT

interface ReadGlobalsRequest {
  source: 'webnaxx-content'
  type: 'READ_GLOBALS'
  nonce: string
  paths: string[]
}

interface MainWorldWindow extends Window {
  __webnaxxMainInjected?: boolean
}

function readPropertyPath(
  root: unknown,
  path: string,
): string | number | boolean | null | undefined {
  const segments = path.split('.')
  let current: unknown = root

  for (const segment of segments) {
    if (current === null || current === undefined) return undefined
    const kind = typeof current
    if (kind !== 'object' && kind !== 'function') return undefined

    try {
      current = (current as Record<string, unknown>)[segment]
    } catch {
      return undefined
    }
  }

  if (current === undefined || current === null) return undefined
  if (typeof current === 'string') return current.slice(0, 64)
  if (typeof current === 'number' || typeof current === 'boolean') return current
  if (typeof current === 'function' || typeof current === 'object') return true
  return undefined
}

export function collectGlobalsFromWindow(
  root: unknown,
  paths: string[],
): Record<string, string | number | boolean | null> {
  const globals: Record<string, string | number | boolean | null> = {}
  for (const path of paths) {
    const value = readPropertyPath(root, path)
    if (value !== undefined) {
      globals[path] = value
    }
  }
  return globals
}

function bootstrapMainWorld(): void {
  const win = window as MainWorldWindow
  if (win.__webnaxxMainInjected) return
  win.__webnaxxMainInjected = true

  window.addEventListener('message', (event: MessageEvent<unknown>) => {
    if (event.source !== window) return
    const data = event.data as Partial<ReadGlobalsRequest> | null
    if (!data || data.source !== 'webnaxx-content' || data.type !== 'READ_GLOBALS') return
    if (typeof data.nonce !== 'string' || !Array.isArray(data.paths)) return

    const globals = collectGlobalsFromWindow(window, data.paths)
    window.postMessage(
      {
        source: 'webnaxx-injected',
        type: 'GLOBALS_RESULT',
        nonce: data.nonce,
        globals,
      },
      '*',
    )
  })

  // Observe SPA navigation via History API in the page's main world
  let lastUrl = window.location.href
  const notifySpaChange = () => {
    const currentUrl = window.location.href
    if (currentUrl === lastUrl) return
    lastUrl = currentUrl
    window.postMessage(
      {
        source: 'webnaxx-injected',
        type: 'SPA_NAV',
        url: currentUrl,
      },
      '*',
    )
  }

  const origPushState = history.pushState.bind(history)
  history.pushState = (...args: Parameters<History['pushState']>) => {
    origPushState(...args)
    notifySpaChange()
  }

  const origReplaceState = history.replaceState.bind(history)
  history.replaceState = (...args: Parameters<History['replaceState']>) => {
    origReplaceState(...args)
    notifySpaChange()
  }

  window.addEventListener('popstate', notifySpaChange)
  window.addEventListener('hashchange', notifySpaChange)
}

if (typeof window !== 'undefined' && typeof history !== 'undefined') {
  bootstrapMainWorld()
}
