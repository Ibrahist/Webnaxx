<!-- SPDX-License-Identifier: MIT -->
<template>
  <div class="min-h-screen bg-wnx-bg text-wnx-text">
    <AppNavbar />

    <main class="max-w-2xl mx-auto p-6 flex flex-col gap-5">
      <div class="flex items-center justify-between gap-2">
        <div>
          <h1 class="text-xl font-bold leading-tight">{{ t('options.title') }}</h1>
          <p class="text-xs text-wnx-muted">{{ t('options.subtitle') }}</p>
        </div>
        <span
          v-if="statusBanner"
          aria-live="polite"
          class="px-2.5 py-1 rounded-full text-xs font-bold bg-wnx-accent text-wnx-black"
        >
          {{ statusBanner }}
        </span>
      </div>

      <!-- Appearance & Language -->
      <section
        class="rounded-wnx-lg bg-wnx-surface border border-wnx-border p-4 shadow-wnx-sm space-y-4"
      >
        <h2 class="text-sm font-bold">{{ t('options.appearance') }}</h2>

        <div class="flex items-center justify-between gap-4">
          <div>
            <p class="text-xs font-semibold">{{ t('nav.dark') }} / {{ t('nav.light') }}</p>
            <p class="text-xs text-wnx-muted">{{ t('options.themeDesc') }}</p>
          </div>
          <button
            type="button"
            class="px-3 py-1.5 rounded-wnx text-xs font-bold bg-wnx-accent hover:bg-wnx-accent-hover text-wnx-black transition-colors"
            @click="onToggleTheme()"
          >
            {{ store.theme === 'dark' ? t('nav.dark') : t('nav.light') }}
          </button>
        </div>

        <div class="flex items-center justify-between gap-4 pt-3 border-t border-wnx-border">
          <div>
            <label for="wnx-locale-select" class="text-xs font-semibold block">
              {{ t('options.language') }}
            </label>
            <p class="text-xs text-wnx-muted">{{ t('options.languageDesc') }}</p>
          </div>
          <select
            id="wnx-locale-select"
            :value="store.locale"
            class="px-3 py-1.5 rounded-wnx text-xs font-semibold bg-wnx-elevated border border-wnx-border text-wnx-text"
            @change="onLocaleChange($event)"
          >
            <option value="en">English (en)</option>
            <option value="sw">Kiswahili (sw)</option>
          </select>
        </div>
      </section>

      <!-- Enabled Categories -->
      <section class="rounded-wnx-lg bg-wnx-surface border border-wnx-border p-4 shadow-wnx-sm">
        <div class="flex items-center justify-between gap-2 mb-3">
          <div>
            <h2 class="text-sm font-bold">{{ t('options.categoriesTitle') }}</h2>
            <p class="text-xs text-wnx-muted">{{ t('options.categoriesDesc') }}</p>
          </div>
          <button
            type="button"
            class="px-2.5 py-1 rounded-wnx text-xs font-bold bg-wnx-primary hover:bg-wnx-primary-hover text-white"
            @click="enableAllCategories()"
          >
            {{ t('options.enableAll') }}
          </button>
        </div>

        <div class="grid sm:grid-cols-2 gap-2">
          <label
            v-for="catId in FINGERPRINT_CATEGORIES"
            :key="catId"
            class="flex items-center gap-2 rounded-wnx bg-wnx-elevated border border-wnx-border px-3 py-2 text-xs font-semibold cursor-pointer hover:border-wnx-link"
          >
            <input
              type="checkbox"
              :checked="store.settings.enabledCategories.includes(catId)"
              class="accent-[#2563EB]"
              @change="toggleCategoryEnabled(catId)"
            />
            <span>{{ t(`categories.${catId}`) }}</span>
          </label>
        </div>
      </section>

      <!-- Per-Site Ignore List -->
      <section class="rounded-wnx-lg bg-wnx-surface border border-wnx-border p-4 shadow-wnx-sm">
        <h2 class="text-sm font-bold">{{ t('options.ignoreListTitle') }}</h2>
        <p class="text-xs text-wnx-muted mt-0.5 mb-3">{{ t('options.ignoreListDesc') }}</p>

        <form class="flex items-center gap-2 mb-3" @submit.prevent="addIgnoredHost()">
          <label for="wnx-ignore-host" class="sr-only">{{ t('options.ignorePlaceholder') }}</label>
          <input
            id="wnx-ignore-host"
            v-model="newHost"
            type="text"
            :placeholder="t('options.ignorePlaceholder')"
            class="flex-1 px-3 py-1.5 rounded-wnx text-xs bg-wnx-elevated border border-wnx-border text-wnx-text placeholder:text-wnx-muted"
          />
          <button
            type="submit"
            class="px-3 py-1.5 rounded-wnx text-xs font-bold bg-wnx-primary hover:bg-wnx-primary-hover text-white"
          >
            {{ t('options.addHost') }}
          </button>
        </form>

        <ul v-if="store.settings.ignoredHosts.length > 0" class="flex flex-wrap gap-2">
          <li
            v-for="host in store.settings.ignoredHosts"
            :key="host"
            class="flex items-center gap-2 px-2.5 py-1 rounded-full text-xs bg-wnx-elevated border border-wnx-border font-mono-version"
          >
            <span>{{ host }}</span>
            <button
              type="button"
              class="text-wnx-link hover:underline text-[11px] font-sans font-bold"
              @click="removeIgnoredHost(host)"
            >
              {{ t('options.remove') }}
            </button>
          </li>
        </ul>
      </section>

      <!-- Privacy, Deep Probes & Optional Host Permissions -->
      <section
        class="rounded-wnx-lg bg-wnx-surface border border-wnx-border p-4 shadow-wnx-sm space-y-3"
      >
        <h2 class="text-sm font-bold">{{ t('options.probesTitle') }}</h2>

        <label class="flex items-start gap-2.5 cursor-pointer">
          <input
            type="checkbox"
            :checked="store.settings.enableDeepProbes"
            class="mt-0.5 accent-[#2563EB]"
            @change="toggleDeepProbes()"
          />
          <span>
            <span class="block text-xs font-semibold">{{ t('options.deepProbes') }}</span>
            <span class="block text-xs text-wnx-muted">{{ t('options.deepProbesDesc') }}</span>
          </span>
        </label>

        <label class="flex items-start gap-2.5 cursor-pointer pt-2 border-t border-wnx-border">
          <input
            type="checkbox"
            :checked="store.settings.autoRescanSpa"
            class="mt-0.5 accent-[#2563EB]"
            @change="toggleAutoRescan()"
          />
          <span>
            <span class="block text-xs font-semibold">{{ t('options.autoRescan') }}</span>
            <span class="block text-xs text-wnx-muted">{{ t('options.autoRescanDesc') }}</span>
          </span>
        </label>

        <div
          class="pt-3 border-t border-wnx-border flex flex-wrap items-center justify-between gap-3"
        >
          <div class="min-w-0 flex-1">
            <div class="flex items-center gap-2">
              <p class="text-xs font-semibold">{{ t('options.hostPermTitle') }}</p>
              <span
                class="px-2 py-0.5 rounded-full text-[10px] font-bold"
                :class="
                  store.hasHostPermission
                    ? 'bg-wnx-accent text-wnx-black'
                    : 'bg-wnx-elevated border border-wnx-border text-wnx-muted'
                "
              >
                {{
                  store.hasHostPermission ? t('options.permGranted') : t('options.permNotGranted')
                }}
              </span>
            </div>
            <p class="text-xs text-wnx-muted mt-0.5">{{ t('options.hostPermDesc') }}</p>
          </div>

          <button
            v-if="!store.hasHostPermission"
            type="button"
            class="px-3 py-1.5 rounded-wnx text-xs font-bold bg-wnx-primary hover:bg-wnx-primary-hover text-white shrink-0"
            @click="store.requestHostPermission()"
          >
            {{ t('options.grantPerm') }}
          </button>
          <button
            v-else
            type="button"
            class="px-3 py-1.5 rounded-wnx text-xs font-bold bg-wnx-elevated border border-wnx-border hover:border-wnx-link shrink-0"
            @click="store.revokeHostPermission()"
          >
            {{ t('options.revokePerm') }}
          </button>
        </div>
      </section>

      <!-- Custom Fingerprints -->
      <section class="rounded-wnx-lg bg-wnx-surface border border-wnx-border p-4 shadow-wnx-sm">
        <div class="flex flex-wrap items-center justify-between gap-2 mb-2">
          <div>
            <h2 class="text-sm font-bold">{{ t('options.customTitle') }}</h2>
            <p class="text-xs text-wnx-muted">{{ t('options.customDesc') }}</p>
          </div>
          <input
            type="file"
            accept=".json,application/json"
            aria-label="Upload custom fingerprint JSON file"
            class="text-xs text-wnx-muted"
            @change="onCustomFileSelected($event)"
          />
        </div>

        <textarea
          v-model="customJsonText"
          rows="4"
          :placeholder="t('options.customPlaceholder')"
          aria-label="Custom fingerprints JSON"
          class="w-full p-2.5 rounded-wnx text-xs font-mono-version bg-wnx-elevated border border-wnx-border text-wnx-text placeholder:text-wnx-muted mb-2.5"
        />

        <p v-if="customError" class="text-xs text-wnx-accent mb-2 font-semibold">
          {{ customError }}
        </p>

        <div class="flex flex-wrap items-center gap-2">
          <button
            type="button"
            class="px-3 py-1.5 rounded-wnx text-xs font-bold bg-wnx-primary hover:bg-wnx-primary-hover text-white"
            @click="importCustomJson()"
          >
            {{ t('options.importBtn') }}
          </button>
          <button
            v-if="store.settings.customFingerprints.length > 0"
            type="button"
            class="px-3 py-1.5 rounded-wnx text-xs font-semibold bg-wnx-elevated border border-wnx-border hover:border-wnx-link"
            @click="clearCustomFingerprints()"
          >
            {{ t('options.clearCustomBtn', { count: store.settings.customFingerprints.length }) }}
          </button>
        </div>
      </section>
    </main>
  </div>
</template>

<script setup lang="ts">
import { FINGERPRINT_CATEGORIES, type CategoryId } from '@webnaxx/fingerprints'
import { ref } from 'vue'
import { useI18n } from '~/composables/useI18n'
import type { LocaleCode } from '~/src/types/messages'
import { parseCustomFingerprintsJson } from '~/src/utils/customFingerprints'
import { useExtensionStore } from '~/stores/extension'

const store = useExtensionStore()
const { t } = useI18n()

const newHost = ref('')
const customJsonText = ref('')
const customError = ref('')
const statusBanner = ref('')

function showSaved(msg = t('options.saved')) {
  statusBanner.value = msg
  window.setTimeout(() => {
    if (statusBanner.value === msg) statusBanner.value = ''
  }, 1800)
}

async function onToggleTheme() {
  await store.toggleTheme()
  showSaved()
}

async function onLocaleChange(event: Event) {
  const value = (event.target as HTMLSelectElement).value as LocaleCode
  await store.setLocale(value)
  showSaved()
}

async function toggleCategoryEnabled(catId: CategoryId) {
  const current = new Set(store.settings.enabledCategories)
  if (current.has(catId)) {
    if (current.size <= 1) return
    current.delete(catId)
  } else {
    current.add(catId)
  }
  await store.updateSettings({ enabledCategories: [...current] })
  showSaved()
}

async function enableAllCategories() {
  await store.updateSettings({ enabledCategories: [...FINGERPRINT_CATEGORIES] })
  showSaved()
}

async function addIgnoredHost() {
  const cleaned =
    newHost.value
      .trim()
      .toLowerCase()
      .replace(/^https?:\/\//, '')
      .split('/')[0] ?? ''
  if (!cleaned) return
  if (!store.settings.ignoredHosts.includes(cleaned)) {
    await store.updateSettings({
      ignoredHosts: [...store.settings.ignoredHosts, cleaned],
    })
    showSaved()
  }
  newHost.value = ''
}

async function removeIgnoredHost(host: string) {
  await store.updateSettings({
    ignoredHosts: store.settings.ignoredHosts.filter((h) => h !== host),
  })
  showSaved()
}

async function toggleDeepProbes() {
  await store.updateSettings({ enableDeepProbes: !store.settings.enableDeepProbes })
  showSaved()
}

async function toggleAutoRescan() {
  await store.updateSettings({ autoRescanSpa: !store.settings.autoRescanSpa })
  showSaved()
}

async function onCustomFileSelected(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  if (!file) return
  customJsonText.value = await file.text()
}

async function importCustomJson() {
  customError.value = ''
  try {
    const imported = parseCustomFingerprintsJson(customJsonText.value)
    const byName = new Map(
      store.settings.customFingerprints.map((item) => [item.name.toLowerCase(), item]),
    )
    for (const item of imported) {
      byName.set(item.name.toLowerCase(), item)
    }
    await store.updateSettings({ customFingerprints: [...byName.values()] })
    customJsonText.value = ''
    showSaved(`${imported.length} imported`)
  } catch (err) {
    customError.value = err instanceof Error ? err.message : 'Invalid JSON'
  }
}

async function clearCustomFingerprints() {
  await store.updateSettings({ customFingerprints: [] })
  showSaved()
}
</script>
