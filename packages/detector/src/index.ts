// SPDX-License-Identifier: MIT
import type { ScanResult, ScanSignals } from './types.js'

export * from './types.js'

/**
 * Baseline Phase 1 detector entry point.
 * Full fingerprint matching, font extraction, and color clustering are added in Phases 2-4.
 */
export function createEmptyScanResult(signals: ScanSignals): ScanResult {
  return {
    url: signals.url,
    title: signals.title ?? '',
    scannedAt: Date.now(),
    technologies: [],
  }
}

export function clampConfidence(value: number): number {
  if (!Number.isFinite(value)) return 0
  return Math.max(0, Math.min(100, Math.round(value)))
}
