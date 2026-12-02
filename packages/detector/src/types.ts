// SPDX-License-Identifier: MIT
import type { CategoryId, DomRule, TechnologyFingerprint } from '@webnaxx/fingerprints'

export type { CategoryId, DomRule, TechnologyFingerprint }

export type FontSource = 'google-fonts' | 'adobe-fonts' | 'self-hosted' | 'system'

export interface FontSample {
  fontFamily: string
  fontWeight: string
  textLength: number
  visibleArea: number
}

export interface FontFaceInfo {
  family: string
  weight?: string
  status?: string
  srcUrls: string[]
}

export interface DetectedFont {
  family: string
  weights: string[]
  source: FontSource
  score: number
  usagePercent: number
}

export type ColorChannel = 'background' | 'text' | 'border' | 'variable'
export type ColorRole = 'background' | 'text' | 'accent'

export interface ColorSample {
  cssColor: string
  channel: ColorChannel
  area: number
  count?: number
}

export interface DetectedColor {
  hex: string
  rgb: string
  hsl: string
  role: ColorRole
  percentage: number
  sampleCount: number
}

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
  fontSamples?: FontSample[]
  fontFaces?: FontFaceInfo[]
  colorSamples?: ColorSample[]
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
  fonts: DetectedFont[]
  colors: DetectedColor[]
}

export interface DetectOptions {
  fingerprints?: TechnologyFingerprint[]
  customFingerprints?: TechnologyFingerprint[]
  enabledCategories?: CategoryId[]
}
