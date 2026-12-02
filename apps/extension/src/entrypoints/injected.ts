// SPDX-License-Identifier: MIT

/**
 * Main-world page probe scaffold.
 * Phase 3 will read JS globals safely and postMessage back to the content script.
 */
export function probeMainWorld(): { ready: boolean } {
  return { ready: true }
}
