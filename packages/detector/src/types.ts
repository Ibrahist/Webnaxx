// SPDX-License-Identifier: MIT

export type CategoryId =
  | 'tech-stack'
  | 'primary-fonts'
  | 'primary-colors'
  | 'ui-frameworks'
  | 'analytics'
  | 'cms'
  | 'cdn'
  | 'marketing-automation'
  | 'advertising'
  | 'javascript-frameworks'
  | 'javascript-libraries'
  | 'programming-languages'
  | 'miscellaneous'

export interface DetectedTechnology {
  id: string
  name: string
  categories: CategoryId[]
  website: string
  icon: string
  version?: string
  confidence: number
}

export interface ScanSignals {
  url: string
  title?: string
  html?: string
  headers?: Record<string, string>
  cookies?: Record<string, string>
  scripts?: string[]
  meta?: Record<string, string[]>
  globals?: Record<string, string | boolean>
}

export interface ScanResult {
  url: string
  title: string
  scannedAt: number
  technologies: DetectedTechnology[]
}
