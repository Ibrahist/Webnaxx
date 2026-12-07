// SPDX-License-Identifier: MIT
import type { CategoryId, ScanResult, ScanSignals, TechnologyFingerprint } from '@webnaxx/detector'

export type ThemeMode = 'dark' | 'light'
export type LocaleCode = 'en' | 'sw'

export interface ExtensionSettings {
  theme: ThemeMode
  locale: LocaleCode
  enabledCategories: CategoryId[]
  ignoredHosts: string[]
  enableDeepProbes: boolean
  autoRescanSpa: boolean
  customFingerprints: TechnologyFingerprint[]
}

export interface MainWorldGlobalsMessage {
  source: 'webnaxx-injected'
  type: 'GLOBALS_RESULT'
  nonce: string
  globals: Record<string, string | number | boolean | null>
}

export interface MainWorldSpaNavMessage {
  source: 'webnaxx-injected'
  type: 'SPA_NAV'
  url: string
}

export type MainWorldMessage = MainWorldGlobalsMessage | MainWorldSpaNavMessage

export interface DomRuleQuery {
  attributes: string[]
  properties: string[]
}

export type ExtensionMessage =
  | { type: 'WEBNAXX_PING' }
  | { type: 'WEBNAXX_SCAN_TAB'; tabId: number; force?: boolean }
  | { type: 'WEBNAXX_GET_TAB_RESULT'; tabId: number }
  | {
      type: 'WEBNAXX_COLLECT_SIGNALS'
      jsPaths?: string[]
      domSelectors?: string[]
      domRules?: Record<string, DomRuleQuery>
    }
  | { type: 'WEBNAXX_SPA_CHANGED'; url: string }
  | { type: 'WEBNAXX_GET_SETTINGS' }
  | { type: 'WEBNAXX_SET_SETTINGS'; patch: Partial<ExtensionSettings> }

export interface TabNetworkBuffer {
  url: string
  headers: Record<string, string[]>
  cookies: Record<string, string>
  requests: Set<string>
  scripts: Set<string>
  stylesheets: Set<string>
  updatedAt: number
}

export interface TabScanPayload {
  status: 'ok' | 'ignored' | 'unsupported' | 'error'
  result?: ScanResult
  error?: string
}

export type ContentCollectResponse = Omit<ScanSignals, 'headers' | 'requests'>
