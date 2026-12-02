<!-- SPDX-License-Identifier: MIT -->
<template>
  <main class="w-[380px] min-h-[440px] p-4 flex flex-col gap-4">
    <header class="flex items-center justify-between border-b border-wnx-border pb-3">
      <div class="flex items-center gap-2.5">
        <img
          src="/icons/icon-32.png"
          alt="Webnaxx logo"
          width="28"
          height="28"
          class="rounded-lg"
        />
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
          to="/options"
          class="px-2.5 py-1.5 rounded-wnx text-xs font-semibold text-wnx-link hover:underline"
        >
          Options
        </NuxtLink>
      </div>
    </header>

    <section class="rounded-wnx-lg bg-wnx-surface border border-wnx-border p-3.5 shadow-wnx-sm">
      <div class="flex items-center justify-between gap-2 mb-2">
        <span class="text-xs font-bold uppercase tracking-wider text-wnx-muted"> Active Tab </span>
        <span class="px-2 py-0.5 rounded-full text-xs font-bold bg-wnx-accent text-wnx-black">
          {{ store.pingOk ? 'Worker Online' : 'Local Preview' }}
        </span>
      </div>

      <p class="text-sm font-semibold truncate" :title="store.activeTab.title">
        {{ store.activeTab.title || 'Loading tab...' }}
      </p>
      <p class="text-xs text-wnx-muted truncate mt-0.5 font-mono-version">
        {{ store.activeTab.url || 'No active URL' }}
      </p>
      <p class="text-xs mt-2 text-wnx-text">
        {{ store.activeTab.message }}
      </p>
    </section>

    <section class="rounded-wnx-lg bg-wnx-surface border border-wnx-border p-3.5 flex-1">
      <div class="flex items-center justify-between mb-2">
        <h2 class="text-sm font-bold">Phase 1 Shell Ready</h2>
        <span class="px-2 py-0.5 rounded-full text-xs font-bold bg-wnx-primary text-white">
          MV3
        </span>
      </div>
      <p class="text-xs text-wnx-muted leading-relaxed">
        Webnaxx runs 100% locally with bundled Quicksand typography and zero external network
        requests. Technology fingerprints, content scripts, and font/color analysis arrive in Phases
        2–4.
      </p>
    </section>

    <footer class="flex items-center justify-between pt-1">
      <span class="text-xs text-wnx-muted">Zero-network privacy mode</span>
      <button
        type="button"
        class="px-3.5 py-2 rounded-wnx text-xs font-bold bg-wnx-primary hover:bg-wnx-primary-hover text-white transition-colors"
        @click="store.refreshActiveTab()"
      >
        Refresh Tab
      </button>
    </footer>
  </main>
</template>

<script setup lang="ts">
import { useExtensionStore } from '~/stores/extension'

const store = useExtensionStore()
</script>
