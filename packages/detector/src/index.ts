// SPDX-License-Identifier: MIT
export * from './types.js'
export { parsePattern, resolveVersion, matchPattern } from './patterns.js'
export type { ParsedPattern, PatternMatch } from './patterns.js'
export { detectTechnologies, createEmptyScanResult, clampConfidence } from './engine.js'
