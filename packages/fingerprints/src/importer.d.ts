// SPDX-License-Identifier: MIT
import type { CategoryId, TechnologyFingerprint } from './types.js'

export const COMPATIBLE_LICENSES: Set<string>

export function assertCompatibleLicense(licenseId: string | undefined): void

export function convertLegacyEntry(
  name: string,
  raw: Record<string, unknown>,
  fallbackCategory?: CategoryId,
): TechnologyFingerprint | null

export function mergeFingerprints(options: {
  inputPayload: Record<string, unknown>
  license: string
  targetCategory?: CategoryId
  dataDir: string
  dryRun?: boolean
}): {
  added: string[]
  skipped: string[]
  targetFile: string
  dryRun: boolean
}
