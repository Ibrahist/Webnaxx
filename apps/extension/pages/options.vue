<!-- SPDX-License-Identifier: MIT -->
<template>
  <div class="min-h-screen bg-wnx-bg text-wnx-text">
    <AppNavbar />
    <main class="max-w-xl mx-auto p-6 flex flex-col gap-5">
      <div>
        <h1 class="text-xl font-bold leading-tight">Webnaxx Settings</h1>
        <p class="text-xs text-wnx-muted">Local-first extension configuration</p>
      </div>

      <section class="rounded-wnx-lg bg-wnx-surface border border-wnx-border p-4 shadow-wnx-sm">
        <div class="flex items-center justify-between">
          <div>
            <h2 class="text-sm font-bold">Appearance</h2>
            <p class="text-xs text-wnx-muted mt-0.5">
              Switch between high-contrast Dark (default) and Light themes.
            </p>
          </div>
          <button
            type="button"
            class="px-3 py-1.5 rounded-wnx text-xs font-bold bg-wnx-accent hover:bg-wnx-accent-hover text-wnx-black transition-colors"
            @click="store.toggleTheme()"
          >
            Theme: {{ store.theme === 'dark' ? 'Dark' : 'Light' }}
          </button>
        </div>
      </section>

      <section class="rounded-wnx-lg bg-wnx-surface border border-wnx-border p-4">
        <h2 class="text-sm font-bold">Privacy &amp; Permissions</h2>
        <p class="text-xs text-wnx-muted mt-1 leading-relaxed">
          Webnaxx uses minimal permissions (<code class="font-mono-version">activeTab</code>,
          <code class="font-mono-version">scripting</code>,
          <code class="font-mono-version">storage</code>,
          <code class="font-mono-version">webRequest</code>) and optional host access for passive
          header capture. No telemetry or external requests are ever sent.
        </p>
      </section>
    </main>
  </div>
</template>

<script setup lang="ts">
import { useExtensionStore } from '~/stores/extension'

const store = useExtensionStore()
</script>
