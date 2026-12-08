// SPDX-License-Identifier: MIT
import { translateKey } from '~/src/i18n/translate'

export { translateKey }

export function useI18n() {
  function t(key: string, params?: Record<string, string | number>): string {
    return translateKey(key, params)
  }

  return { t }
}
