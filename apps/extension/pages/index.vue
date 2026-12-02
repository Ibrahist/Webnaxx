<!-- SPDX-License-Identifier: MIT -->
<template>
  <main class="w-[380px] min-h-[460px] p-4 flex flex-col gap-3.5">
    <header class="flex items-center justify-between border-b border-wnx-border pb-3">
      <div class="flex items-center gap-2.5">
        <img src="/icons/logo.svg" alt="Webnaxx logo" width="28" height="28" class="rounded-lg" />
        <div>
          <h1 class="text-lg font-bold tracking-tight leading-none">Webnaxx</h1>
          <p class="text-xs text-wnx-muted mt-0.5 font-mono-version">
            v{{ store.extensionVersion }}
          </p>
        </div>
      </div>

      <div class="flex items-center gap-2">
        <button
          type="button"
          class="px-2.5 py-1.5 rounded-wnx text-xs font-semibold bg-wnx-surface border border-wnx-border hover:bg-wnx-elevated transition-colors"
          :aria-label="store.theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'"
          @click="store.toggleTheme()"
        >
          {{ store.theme === 'dark' ? 'Light' : 'Dark' }}
        </button>
        <NuxtLink
          to="/about"
          class="px-2 py-1.5 rounded-wnx text-xs font-semibold text-wnx-link hover:underline"
        >
          About
        </NuxtLink>
        <NuxtLink
          to="/options"
          class="px-2 py-1.5 rounded-wnx text-xs font-semibold text-wnx-link hover:underline"
        >
          Options
        </NuxtLink>
      </div>
    </header>

    <div
      v-if="store.activeTab.tabId === null"
      class="rounded-wnx-lg bg-wnx-surface border border-wnx-border px-3 py-2 flex items-center justify-between gap-2"
    >
      <span class="text-xs text-wnx-muted">Viewing popup in web preview</span>
      <NuxtLink
        to="/about"
        class="px-2.5 py-1 rounded-wnx text-xs font-bold bg-wnx-accent hover:bg-wnx-accent-hover text-wnx-black shrink-0"
      >
        Full Tool Details
      </NuxtLink>
    </div>

    <section class="rounded-wnx-lg bg-wnx-surface border border-wnx-border p-3.5 shadow-wnx-sm">
      <div class="flex items-center justify-between gap-2 mb-1.5">
        <span class="text-xs font-bold uppercase tracking-wider text-wnx-muted"> Active Tab </span>
        <span class="px-2 py-0.5 rounded-full text-xs font-bold bg-wnx-accent text-wnx-black">
          {{
            store.scanResult
              ? `${store.scanResult.technologies.length} Detected`
              : store.pingOk
                ? 'Worker Online'
                : 'Local Preview'
          }}
        </span>
      </div>

      <p class="text-sm font-semibold truncate" :title="store.activeTab.title">
        {{ store.activeTab.title || 'Loading tab...' }}
      </p>
      <p class="text-xs text-wnx-muted truncate mt-0.5 font-mono-version">
        {{ store.activeTab.url || 'No active URL' }}
      </p>
      <p class="text-xs mt-1.5 text-wnx-text">
        {{ store.scanning ? 'Scanning page signals...' : store.activeTab.message }}
      </p>
    </section>

    <section
      class="rounded-wnx-lg bg-wnx-surface border border-wnx-border p-3.5 flex-1 flex flex-col gap-2 max-h-[250px] overflow-y-auto"
    >
      <div class="flex items-center justify-between">
        <h2 class="text-sm font-bold">Detected Stack</h2>
        <span class="px-2 py-0.5 rounded-full text-xs font-bold bg-wnx-primary text-white">
          Local MV3
        </span>
      </div>

      <ul v-if="store.scanResult && store.scanResult.technologies.length > 0" class="space-y-1.5">
        <li
          v-for="tech in store.scanResult.technologies"
          :key="tech.id"
          class="flex items-center justify-between rounded-wnx bg-wnx-elevated border border-wnx-border px-2.5 py-1.5"
        >
          <div class="min-w-0">
            <p class="text-xs font-bold truncate">{{ tech.name }}</p>
            <p class="text-[11px] text-wnx-muted truncate">
              {{ tech.categories.join(', ') }}
            </p>
          </div>
          <div class="flex items-center gap-1.5 shrink-0">
            <span
              v-if="tech.version"
              class="text-[11px] font-mono-version text-wnx-link font-semibold"
            >
              {{ tech.version }}
            </span>
            <span class="px-1.5 py-0.5 rounded text-[11px] font-bold bg-wnx-accent text-wnx-black">
              {{ tech.confidence }}%
            </span>
          </div>
        </li>
      </ul>

      <p v-else class="text-xs text-wnx-muted leading-relaxed">
        Click Re-scan on an HTTP/HTTPS tab to inspect DOM selectors, main-world JS globals,
        stylesheets, cookies, and response headers locally.
      </p>

      <div
        v-if="store.scanResult && store.scanResult.fonts.length > 0"
        class="pt-2 border-t border-wnx-border"
      >
        <h3 class="text-xs font-bold uppercase tracking-wider text-wnx-muted mb-1.5">
          Primary Fonts
        </h3>
        <ul class="space-y-1">
          <li
            v-for="font in store.scanResult.fonts"
            :key="font.family"
            class="flex items-center justify-between rounded-wnx bg-wnx-elevated border border-wnx-border px-2.5 py-1.5"
          >
            <div class="min-w-0">
              <p class="text-xs font-bold truncate">{{ font.family }}</p>
              <p class="text-[11px] text-wnx-muted font-mono-version truncate">
                {{ font.weights.join(', ') }}
              </p>
            </div>
            <span
              class="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-wnx-surface border border-wnx-border shrink-0"
            >
              {{ font.source }}
            </span>
          </li>
        </ul>
      </div>

      <div
        v-if="store.scanResult && store.scanResult.colors.length > 0"
        class="pt-2 border-t border-wnx-border"
      >
        <div class="flex items-center justify-between mb-1.5">
          <h3 class="text-xs font-bold uppercase tracking-wider text-wnx-muted">Primary Colors</h3>
          <span
            v-if="copiedHex"
            class="px-1.5 py-0.5 rounded text-[10px] font-bold bg-wnx-accent text-wnx-black"
          >
            Copied {{ copiedHex }}
          </span>
        </div>
        <div class="grid grid-cols-2 gap-1.5">
          <button
            v-for="color in store.scanResult.colors"
            :key="color.hex"
            type="button"
            class="flex items-center gap-2 rounded-wnx bg-wnx-elevated border border-wnx-border px-2 py-1.5 text-left hover:border-wnx-link transition-colors"
            :title="`Copy ${color.hex} (${color.rgb} / ${color.hsl})`"
            @click="copyColor(color.hex)"
          >
            <span
              class="w-5 h-5 rounded-md border border-wnx-border shrink-0"
              :style="{ backgroundColor: color.hex }"
            />
            <span class="min-w-0">
              <span class="block text-[11px] font-mono-version font-bold truncate">
                {{ color.hex }}
              </span>
              <span class="block text-[10px] text-wnx-muted capitalize truncate">
                {{ color.role }} · {{ color.percentage }}%
              </span>
            </span>
          </button>
        </div>
      </div>
    </section>

    <footer class="flex items-center justify-between pt-1">
      <span class="text-xs text-wnx-muted">Zero-network privacy mode</span>
      <button
        type="button"
        :disabled="store.scanning || store.activeTab.status === 'unsupported'"
        class="px-3.5 py-2 rounded-wnx text-xs font-bold bg-wnx-primary hover:bg-wnx-primary-hover disabled:opacity-50 text-white transition-colors"
        @click="store.scanActiveTab(true)"
      >
        {{ store.scanning ? 'Scanning...' : 'Re-scan' }}
      </button>
    </footer>
  </main>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { useExtensionStore } from '~/stores/extension'

const store = useExtensionStore()
const copiedHex = ref('')

async function copyColor(hex: string) {
  try {
    await navigator.clipboard.writeText(hex)
    copiedHex.value = hex
    window.setTimeout(() => {
      if (copiedHex.value === hex) copiedHex.value = ''
    }, 1500)
  } catch {
    copiedHex.value = hex
  }
}
</script>
