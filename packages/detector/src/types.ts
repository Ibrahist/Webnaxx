// SPDX-License-Identifier: MIT
import type { CategoryId, DomRule, TechnologyFingerprint } from '@webnaxx/fingerprints'

export type { CategoryId, DomRule, TechnologyFingerprint }

export interface DomObservation {
  selector: string
  exists: boolean
  text?: string
  attributes?: Record<string, string>
  properties?: Record<string, string>
}

export interface ScanSignals {
  url: string
  title?: string
  html?: string
  headers?: Record<string, string | string[]>
  cookies?: Record<string, string>
  scripts?: string[]
  stylesheets?: string[]
  requests?: string[]
  meta?: Record<string, string | string[]>
  dom?: DomObservation[]
  js?: Record<string, string | number | boolean | null>
  css?: string[]
}

export interface DetectedTechnology {
  id: string
  name: string
  categories: CategoryId[]
  website: string
  icon: string
  version?: string
  confidence: number
  matchedSignals: string[]
  impliedBy?: string[]
}

export interface ScanResult {
  url: string
  title: string
  scannedAt: number
  technologies: DetectedTechnology[]
  grouped: Record<CategoryId, DetectedTechnology[]>
}

export interface DetectOptions {
  fingerprints?: TechnologyFingerprint[]
  customFingerprints?: TechnologyFingerprint[]
  enabledCategories?: CategoryId[]
}
