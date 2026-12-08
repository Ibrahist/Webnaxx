<!-- SPDX-License-Identifier: MIT -->
<template>
  <div class="w-[740px] min-h-[460px] flex flex-col bg-wnx-bg text-wnx-text">
    <AppNavbar compact />

    <main class="w-full p-3 flex flex-col gap-2.5 flex-1">
      <!-- Web Preview Banner -->
      <div
        v-if="store.activeTab.tabId === null"
        class="rounded-wnx-lg bg-wnx-surface border border-wnx-border px-3 py-2 flex items-center justify-between gap-2"
      >
        <span class="text-xs text-wnx-muted">{{ t('popup.webPreviewBanner') }}</span>
        <div class="flex items-center gap-1.5 shrink-0">
          <button
            v-if="!store.scanResult"
            type="button"
            class="px-2.5 py-1 rounded-wnx text-xs font-bold bg-wnx-primary hover:bg-wnx-primary-hover text-white"
            @click="store.loadDemoScan()"
          >
            {{ t('popup.loadDemo') }}
          </button>
          <NuxtLink
            to="/about"
            class="px-2.5 py-1 rounded-wnx text-xs font-bold bg-wnx-accent hover:bg-wnx-accent-hover text-wnx-black"
          >
            {{ t('popup.fullDetails') }}
          </NuxtLink>
        </div>
      </div>

      <!-- Top Bar: Active Tab Summary + Search & Export in Two Columns -->
      <div class="grid grid-cols-2 gap-2.5 items-stretch">
        <!-- Active Tab Card -->
        <section
          class="rounded-wnx-lg bg-wnx-surface border border-wnx-border p-2.5 shadow-wnx-sm flex flex-col justify-between gap-1"
        >
          <div class="flex items-center justify-between gap-2">
            <span class="text-[11px] font-bold uppercase tracking-wider text-wnx-muted">
              {{ t('popup.activeTab') }}
            </span>
            <span
              class="px-2 py-0.5 rounded-full text-[11px] font-bold bg-wnx-accent text-wnx-black"
            >
              {{
                store.scanResult
                  ? t('popup.detectedCount', { count: store.scanResult.technologies.length })
                  : store.pingOk
                    ? t('popup.workerOnline')
                    : t('popup.localPreview')
              }}
            </span>
          </div>

          <div class="min-w-0">
            <p class="text-sm font-bold truncate" :title="store.activeTab.title">
              {{
                store.scanResult?.title ||
                store.activeTab.title ||
                (store.hydrated ? t('popup.untitledTab') : t('popup.loading'))
              }}
            </p>
            <p class="text-[11px] text-wnx-muted truncate font-mono-version">
              {{ store.scanResult?.url || store.activeTab.url || '—' }}
            </p>
          </div>

          <div class="flex items-center justify-between gap-2 pt-0.5">
            <p aria-live="polite" class="text-[11px] text-wnx-text truncate">
              {{
                store.scanning
                  ? t('popup.scanning')
                  : store.activeTab.rawMessage ||
                    t(store.activeTab.messageKey, store.activeTab.messageParams)
              }}
            </p>
            <button
              type="button"
              :disabled="store.scanning || store.activeTab.status === 'unsupported'"
              class="px-2.5 py-1 rounded-wnx text-xs font-bold bg-wnx-primary hover:bg-wnx-primary-hover disabled:opacity-50 text-white transition-colors shrink-0 inline-flex items-center gap-1"
              @click="store.scanActiveTab(true)"
            >
              <i class="bi bi-arrow-clockwise" aria-hidden="true" />
              <span>{{ store.scanning ? t('popup.rescanning') : t('popup.rescan') }}</span>
            </button>
          </div>
        </section>

        <!-- Search + Export Card -->
        <section
          class="rounded-wnx-lg bg-wnx-surface border border-wnx-border p-2.5 shadow-wnx-sm flex flex-col justify-between gap-1.5"
        >
          <div class="flex items-center gap-1.5">
            <label for="wnx-search" class="sr-only">{{ t('popup.searchPlaceholder') }}</label>
            <div class="relative flex-1">
              <i
                class="bi bi-search absolute left-2.5 top-1/2 -translate-y-1/2 text-[11px] text-wnx-muted pointer-events-none"
                aria-hidden="true"
              />
              <input
                id="wnx-search"
                ref="searchInput"
                v-model="searchQuery"
                type="search"
                :disabled="!store.scanResult"
                :placeholder="t('popup.searchPlaceholder')"
                class="w-full pl-7 pr-2.5 py-1 rounded-wnx text-xs bg-wnx-elevated border border-wnx-border text-wnx-text placeholder:text-wnx-muted disabled:opacity-50"
              />
            </div>
            <button
              v-if="searchQuery"
              type="button"
              class="px-2 py-1 rounded-wnx text-xs font-semibold bg-wnx-elevated border border-wnx-border hover:border-wnx-link"
              @click="searchQuery = ''"
            >
              {{ t('popup.clearSearch') }}
            </button>
          </div>

          <div class="flex flex-wrap items-center justify-between gap-1.5">
            <div class="flex items-center gap-1">
              <span
                class="text-[11px] font-semibold text-wnx-muted mr-0.5 inline-flex items-center gap-1"
              >
                <i class="bi bi-download" aria-hidden="true" />
                {{ t('popup.exportLabel') }}:
              </span>
              <button
                type="button"
                :disabled="!store.scanResult"
                class="px-2 py-0.5 rounded-wnx text-[11px] font-bold bg-wnx-elevated border border-wnx-border hover:border-wnx-link disabled:opacity-50"
                @click="downloadExport('json')"
              >
                JSON
              </button>
              <button
                type="button"
                :disabled="!store.scanResult"
                class="px-2 py-0.5 rounded-wnx text-[11px] font-bold bg-wnx-elevated border border-wnx-border hover:border-wnx-link disabled:opacity-50"
                @click="downloadExport('csv')"
              >
                CSV
              </button>
              <button
                type="button"
                :disabled="!store.scanResult"
                class="px-2 py-0.5 rounded-wnx text-[11px] font-bold bg-wnx-elevated border border-wnx-border hover:border-wnx-link disabled:opacity-50"
                @click="downloadExport('md')"
              >
                MD
              </button>
            </div>

            <button
              type="button"
              :disabled="!store.scanResult"
              class="px-2.5 py-1 rounded-wnx text-[11px] font-bold bg-wnx-accent hover:bg-wnx-accent-hover text-wnx-black disabled:opacity-50 transition-colors inline-flex items-center gap-1"
              @click="copySummary()"
            >
              <i class="bi bi-clipboard-check" aria-hidden="true" />
              <span>{{ summaryCopied ? t('popup.copied') : t('popup.copySummary') }}</span>
            </button>
          </div>

          <p class="text-[11px] text-wnx-muted">
            {{
              store.settings.enableDeepProbes ? t('popup.deepProbesActive') : t('popup.zeroPrivacy')
            }}
          </p>
        </section>
      </div>

      <!-- Tight Masonry Two-Column Category Layout (Zero Vacant Row Gaps) -->
      <section
        v-if="store.scanResult"
        aria-label="Detected technologies by category"
        class="w-full"
      >
        <p
          v-if="visibleCategories.length === 0"
          class="rounded-wnx-lg bg-wnx-surface border border-wnx-border p-3 text-xs text-wnx-muted"
        >
          {{ t('popup.noResults', { query: searchQuery }) }}
        </p>

        <div v-else class="columns-2 gap-2.5">
          <article
            v-for="cat in visibleCategories"
            :key="cat.id"
            class="break-inside-avoid mb-2.5 rounded-wnx-lg bg-wnx-surface border border-wnx-border overflow-hidden shadow-wnx-sm"
          >
            <header
              class="px-2.5 py-1.5 flex items-center justify-between gap-2 border-b border-wnx-border bg-wnx-surface"
            >
              <div class="flex items-center gap-1.5 min-w-0">
                <i
                  class="bi text-xs text-wnx-link shrink-0"
                  :class="getCategoryIconClass(cat.id)"
                  aria-hidden="true"
                />
                <h2 class="text-xs font-bold truncate">{{ t(`categories.${cat.id}`) }}</h2>
              </div>
              <span
                class="px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-wnx-primary text-white font-mono-version shrink-0"
              >
                {{ cat.count }}
              </span>
            </header>

            <div class="p-2 flex flex-col gap-1.5">
              <!-- Font Provenance List inside primary-fonts -->
              <ul v-if="cat.id === 'primary-fonts' && filteredFonts.length > 0" class="space-y-1.5">
                <li
                  v-for="font in filteredFonts"
                  :key="font.family"
                  class="flex items-center justify-between gap-2 rounded-wnx bg-wnx-elevated border border-wnx-border px-2.5 py-1.5"
                >
                  <div class="min-w-0">
                    <p class="text-xs font-bold truncate">{{ font.family }}</p>
                    <p class="text-[11px] text-wnx-muted font-mono-version truncate">
                      {{ font.weights.join(', ') }} · {{ font.usagePercent }}%
                    </p>
                  </div>
                  <span
                    class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-wnx-accent text-wnx-black shrink-0"
                  >
                    {{ t(`fonts.${font.source}`) }}
                  </span>
                </li>
              </ul>

              <!-- CIELAB Color Swatches inside primary-colors -->
              <div
                v-if="cat.id === 'primary-colors' && filteredColors.length > 0"
                class="space-y-1.5"
              >
                <div class="flex items-center justify-between">
                  <button
                    type="button"
                    class="text-[11px] font-semibold text-wnx-link hover:underline font-mono-version"
                    @click="cycleColorFormat()"
                  >
                    {{ t('popup.colorFormatToggle', { format: colorFormat.toUpperCase() }) }}
                  </button>
                  <span
                    v-if="copiedColorValue"
                    aria-live="polite"
                    class="px-1.5 py-0.5 rounded text-[10px] font-bold bg-wnx-accent text-wnx-black"
                  >
                    {{ t('popup.copiedColor', { value: copiedColorValue }) }}
                  </span>
                </div>

                <div class="grid grid-cols-2 gap-1.5">
                  <button
                    v-for="color in filteredColors"
                    :key="color.hex"
                    type="button"
                    class="flex items-center gap-2 rounded-wnx bg-wnx-elevated border border-wnx-border px-2 py-1.5 text-left hover:border-wnx-link transition-colors"
                    :title="`${color.hex} | ${color.rgb} | ${color.hsl}`"
                    @click="copyColor(color[colorFormat])"
                  >
                    <span
                      class="w-4 h-4 rounded border border-wnx-border shrink-0"
                      :style="{ backgroundColor: color.hex }"
                    />
                    <span class="min-w-0">
                      <span class="block text-[11px] font-mono-version font-bold truncate">
                        {{ color[colorFormat] }}
                      </span>
                      <span class="block text-[10px] text-wnx-muted truncate">
                        {{ t(`colors.${color.role}`) }} · {{ color.percentage }}%
                      </span>
                    </span>
                  </button>
                </div>
              </div>

              <!-- Technology Items -->
              <ul v-if="cat.items.length > 0" class="space-y-1.5">
                <li
                  v-for="tech in cat.items"
                  :key="`${cat.id}-${tech.id}`"
                  class="rounded-wnx bg-wnx-elevated border border-wnx-border px-2.5 py-1.5 flex flex-col gap-1"
                >
                  <div class="flex items-center justify-between gap-2">
                    <div class="flex items-center gap-2 min-w-0">
                      <TechIconBadge :name="tech.name" :categories="tech.categories" />
                      <div class="min-w-0">
                        <div class="flex items-center gap-1.5">
                          <a
                            v-if="sanitizeWebsiteUrl(tech.website)"
                            :href="sanitizeWebsiteUrl(tech.website)"
                            target="_blank"
                            rel="noopener noreferrer"
                            class="text-xs font-bold text-wnx-link hover:underline truncate"
                            :aria-label="t('popup.visitWebsite', { name: tech.name })"
                          >
                            {{ tech.name }}
                          </a>
                          <span v-else class="text-xs font-bold truncate">{{ tech.name }}</span>

                          <span
                            v-if="tech.version"
                            class="px-1.5 py-0.5 rounded bg-wnx-surface border border-wnx-border text-[10px] font-mono-version font-semibold shrink-0"
                          >
                            v{{ tech.version }}
                          </span>
                        </div>
                        <p
                          v-if="tech.impliedBy && tech.impliedBy.length > 0"
                          class="text-[10px] text-wnx-muted truncate"
                        >
                          {{ t('popup.impliedBy', { source: tech.impliedBy.join(', ') }) }}
                        </p>
                      </div>
                    </div>

                    <span
                      class="px-1.5 py-0.5 rounded text-[11px] font-bold bg-wnx-accent text-wnx-black shrink-0 font-mono-version"
                      :title="t('popup.confidence', { score: tech.confidence })"
                    >
                      {{ tech.confidence }}%
                    </span>
                  </div>

                  <div
                    class="w-full h-1 rounded-full bg-wnx-surface overflow-hidden"
                    role="progressbar"
                    :aria-valuenow="tech.confidence"
                    aria-valuemin="0"
                    aria-valuemax="100"
                    :aria-label="t('popup.confidence', { score: tech.confidence })"
                  >
                    <div
                      class="h-full rounded-full transition-all"
                      :class="tech.confidence >= 80 ? 'bg-wnx-accent' : 'bg-wnx-primary'"
                      :style="{ width: `${tech.confidence}%` }"
                    />
                  </div>
                </li>
              </ul>
            </div>
          </article>
        </div>
      </section>

      <section
        v-else
        class="rounded-wnx-lg bg-wnx-surface border border-wnx-border p-6 flex-1 flex items-center justify-center text-center"
      >
        <p class="text-xs text-wnx-muted leading-relaxed max-w-md">
          {{ t('popup.emptyHint') }}
        </p>
      </section>
    </main>
  </div>
</template>

<script setup lang="ts">
import type { DetectedTechnology } from '@webnaxx/detector'
import { FINGERPRINT_CATEGORIES, type CategoryId } from '@webnaxx/fingerprints'
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useI18n } from '~/composables/useI18n'
import {
  formatAsCsv,
  formatAsJson,
  formatAsMarkdown,
  formatShareableSummary,
  sanitizeWebsiteUrl,
} from '~/src/utils/export'
import { getCategoryIconClass } from '~/src/utils/icons'
import { useExtensionStore } from '~/stores/extension'

const store = useExtensionStore()
const { t } = useI18n()

const searchQuery = ref('')
const searchInput = ref<HTMLInputElement | null>(null)
const colorFormat = ref<'hex' | 'rgb' | 'hsl'>('hex')
const copiedColorValue = ref('')
const summaryCopied = ref(false)

function onKeyDown(e: KeyboardEvent) {
  if (e.key === '/' && document.activeElement?.tagName !== 'INPUT') {
    e.preventDefault()
    searchInput.value?.focus()
  }
}

onMounted(() => window.addEventListener('keydown', onKeyDown))
onBeforeUnmount(() => window.removeEventListener('keydown', onKeyDown))

function cycleColorFormat() {
  const order: Array<'hex' | 'rgb' | 'hsl'> = ['hex', 'rgb', 'hsl']
  const idx = order.indexOf(colorFormat.value)
  colorFormat.value = order[(idx + 1) % order.length] ?? 'hex'
}

const normalizedQuery = computed(() => searchQuery.value.trim().toLowerCase())

const filteredFonts = computed(() => {
  const fonts = store.scanResult?.fonts ?? []
  const q = normalizedQuery.value
  if (!q) return fonts
  return fonts.filter(
    (f) => f.family.toLowerCase().includes(q) || f.source.toLowerCase().includes(q),
  )
})

const filteredColors = computed(() => {
  const colors = store.scanResult?.colors ?? []
  const q = normalizedQuery.value
  if (!q) return colors
  return colors.filter(
    (c) =>
      c.hex.toLowerCase().includes(q) ||
      c.rgb.toLowerCase().includes(q) ||
      c.role.toLowerCase().includes(q),
  )
})

const visibleCategories = computed(() => {
  const res = store.scanResult
  if (!res) return []
  const q = normalizedQuery.value
  const enabled = new Set(store.settings.enabledCategories)

  const cards: Array<{ id: CategoryId; items: DetectedTechnology[]; count: number }> = []

  for (const catId of FINGERPRINT_CATEGORIES) {
    if (!enabled.has(catId)) continue

    let items = res.grouped[catId] ?? []
    if (catId === 'tech-stack' && items.length === 0) {
      const summaryPool = res.technologies.filter((tech) =>
        tech.categories.some((c) =>
          [
            'javascript-frameworks',
            'cms',
            'ecommerce',
            'programming-languages',
            'ui-frameworks',
            'web-servers',
            'paas',
            'hosting',
            'databases',
            'cdn',
          ].includes(c),
        ),
      )
      items = summaryPool.slice(0, 5)
    }

    if (q) {
      items = items.filter(
        (item) =>
          item.name.toLowerCase().includes(q) ||
          (item.version?.toLowerCase().includes(q) ?? false) ||
          catId.toLowerCase().includes(q),
      )
    }

    let extraCount = 0
    if (catId === 'primary-fonts') extraCount = filteredFonts.value.length
    if (catId === 'primary-colors') extraCount = filteredColors.value.length

    const count = items.length + extraCount
    if (count > 0) {
      cards.push({ id: catId, items, count })
    }
  }

  return cards
})

async function copyColor(value: string) {
  try {
    await navigator.clipboard.writeText(value)
  } catch {
    // Fallback silent in non-HTTPS contexts
  }
  copiedColorValue.value = value
  window.setTimeout(() => {
    if (copiedColorValue.value === value) copiedColorValue.value = ''
  }, 1500)
}

async function copySummary() {
  if (!store.scanResult) return
  try {
    await navigator.clipboard.writeText(formatShareableSummary(store.scanResult))
  } catch {
    // Ignore clipboard failure
  }
  summaryCopied.value = true
  window.setTimeout(() => {
    summaryCopied.value = false
  }, 1500)
}

function downloadExport(format: 'json' | 'csv' | 'md') {
  if (!store.scanResult) return
  const host = (() => {
    try {
      return new URL(store.scanResult.url).hostname.replace(/[^a-z0-9.-]/gi, '_')
    } catch {
      return 'scan'
    }
  })()

  const content =
    format === 'json'
      ? formatAsJson(store.scanResult)
      : format === 'csv'
        ? formatAsCsv(store.scanResult)
        : formatAsMarkdown(store.scanResult)

  const mime =
    format === 'json'
      ? 'application/json;charset=utf-8'
      : format === 'csv'
        ? 'text/csv;charset=utf-8'
        : 'text/markdown;charset=utf-8'

  const blob = new Blob([content], { type: mime })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `webnaxx-${host}.${format}`
  document.body.appendChild(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(url)
}
</script>
