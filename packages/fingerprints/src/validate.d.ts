// SPDX-License-Identifier: MIT
export interface ValidationIssue {
  file: string
  message: string
}

export interface ValidationSummary {
  valid: boolean
  fileCount: number
  technologyCount: number
  countsByCategory: Record<string, number>
  issues: ValidationIssue[]
}

export function splitPatternMetadata(rawPattern: string): {
  regex: string
  confidence: number
  versionTemplate?: string
}

export function validateFingerprintDirectory(options?: {
  dataDir?: string
  schemaPath?: string
  minPerCategory?: number
}): ValidationSummary
