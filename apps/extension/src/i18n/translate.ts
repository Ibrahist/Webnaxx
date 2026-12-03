// SPDX-License-Identifier: MIT
import en from './en.json'
import sw from './sw.json'

export type LocaleCode = 'en' | 'sw'

const DICTIONARIES: Record<LocaleCode, Record<string, unknown>> = {
  en,
  sw,
}

function lookup(obj: Record<string, unknown>, path: string): string | undefined {
  let curr: unknown = obj
  for (const part of path.split('.')) {
    if (curr === null || typeof curr !== 'object') return undefined
    curr = (curr as Record<string, unknown>)[part]
  }
  return typeof curr === 'string' ? curr : undefined
}

export function translateKey(
  locale: LocaleCode,
  key: string,
  params?: Record<string, string | number>,
): string {
  const raw = lookup(DICTIONARIES[locale], key) ?? lookup(DICTIONARIES.en, key) ?? key
  if (!params) return raw
  return raw.replace(/\{(\w+)\}/g, (_, name: string) =>
    name in params ? String(params[name]) : `{${name}}`,
  )
}
