// SPDX-License-Identifier: MIT
import { computed } from 'vue'
import { translateKey } from '~/src/i18n/translate'
import { useExtensionStore } from '~/stores/extension'

export { translateKey }
export type { LocaleCode } from '~/src/i18n/translate'

export function useI18n() {
  const store = useExtensionStore()
  const locale = computed(() => store.locale)

  function t(key: string, params?: Record<string, string | number>): string {
    return translateKey(locale.value, key, params)
  }

  return { t, locale }
}
