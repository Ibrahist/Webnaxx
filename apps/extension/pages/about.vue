<!-- SPDX-License-Identifier: MIT -->
<template>
  <div class="min-h-screen bg-wnx-bg text-wnx-text">
    <!-- Top Navigation -->
    <header class="sticky top-0 z-20 border-b border-wnx-border bg-wnx-bg/95 backdrop-blur">
      <div class="max-w-5xl mx-auto px-5 py-3.5 flex items-center justify-between gap-4">
        <div class="flex items-center gap-3">
          <img
            src="/icons/logo.svg"
            alt="Webnaxx logo"
            width="36"
            height="36"
            class="rounded-xl shadow-wnx-sm"
          />
          <div>
            <span class="text-lg font-bold tracking-tight">Webnaxx</span>
            <span
              class="ml-2 px-2 py-0.5 rounded-full text-[11px] font-bold bg-wnx-accent text-wnx-black"
            >
              v{{ store.extensionVersion }}
            </span>
          </div>
        </div>

        <nav aria-label="Primary navigation" class="flex items-center gap-3 text-xs font-semibold">
          <a href="#categories" class="text-wnx-link hover:underline hidden sm:inline">
            Categories
          </a>
          <a href="#architecture" class="text-wnx-link hover:underline hidden sm:inline">
            How It Works
          </a>
          <a href="#privacy" class="text-wnx-link hover:underline hidden sm:inline">Privacy</a>
          <a href="#install" class="text-wnx-link hover:underline hidden sm:inline">Install</a>
          <button
            type="button"
            class="px-2.5 py-1.5 rounded-wnx bg-wnx-surface border border-wnx-border hover:bg-wnx-elevated transition-colors"
            :aria-label="store.theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'"
            @click="store.toggleTheme()"
          >
            {{ store.theme === 'dark' ? 'Light Theme' : 'Dark Theme' }}
          </button>
          <NuxtLink
            to="/"
            class="px-3 py-1.5 rounded-wnx font-bold bg-wnx-primary hover:bg-wnx-primary-hover text-white transition-colors"
          >
            Popup UI
          </NuxtLink>
        </nav>
      </div>
    </header>

    <main class="max-w-5xl mx-auto px-5 py-10 flex flex-col gap-12">
      <!-- Hero -->
      <section
        class="rounded-wnx-lg bg-wnx-surface border border-wnx-border p-6 sm:p-8 shadow-wnx-md grid md:grid-cols-[1fr_auto] gap-6 items-center"
      >
        <div>
          <div class="flex flex-wrap items-center gap-2 mb-3">
            <span class="px-2.5 py-1 rounded-full text-xs font-bold bg-wnx-accent text-wnx-black">
              Free &amp; Open Source (MIT)
            </span>
            <span class="px-2.5 py-1 rounded-full text-xs font-bold bg-wnx-primary text-white">
              Zero Network Calls
            </span>
            <span
              class="px-2.5 py-1 rounded-full text-xs font-semibold bg-wnx-elevated border border-wnx-border"
            >
              Manifest V3
            </span>
          </div>

          <h1 class="text-3xl sm:text-4xl font-bold tracking-tight leading-tight">
            Inspect any website’s tech stack, fonts, and color palette — 100% locally.
          </h1>

          <p class="text-sm sm:text-base text-wnx-muted mt-3 leading-relaxed max-w-2xl">
            Webnaxx is a privacy-first cross-browser extension for
            <strong class="text-wnx-text">Chrome, Firefox, Brave, and Edge</strong>. It analyzes
            HTTP headers, cookies, DOM signatures, main-world JavaScript globals, typography
            provenance, and CIELAB color palettes right inside your browser without sending a single
            byte to external servers.
          </p>

          <div class="mt-5 flex flex-wrap items-center gap-3">
            <a
              href="#install"
              class="px-4 py-2.5 rounded-wnx text-xs font-bold bg-wnx-primary hover:bg-wnx-primary-hover text-white transition-colors"
            >
              Install from Source
            </a>
            <NuxtLink
              to="/options"
              class="px-4 py-2.5 rounded-wnx text-xs font-bold bg-wnx-accent hover:bg-wnx-accent-hover text-wnx-black transition-colors"
            >
              Open Settings
            </NuxtLink>
          </div>
        </div>

        <div class="flex flex-col items-center gap-3">
          <img
            src="/icons/logo.svg"
            alt="Webnaxx icon"
            width="112"
            height="112"
            class="rounded-3xl shadow-wnx-md"
          />
          <div class="grid grid-cols-3 gap-2 text-center text-xs">
            <div class="rounded-wnx bg-wnx-elevated border border-wnx-border px-3 py-2">
              <p class="font-bold text-base">{{ totalTechnologies }}</p>
              <p class="text-wnx-muted text-[11px]">Signatures</p>
            </div>
            <div class="rounded-wnx bg-wnx-elevated border border-wnx-border px-3 py-2">
              <p class="font-bold text-base">{{ categoryList.length }}</p>
              <p class="text-wnx-muted text-[11px]">Categories</p>
            </div>
            <div class="rounded-wnx bg-wnx-elevated border border-wnx-border px-3 py-2">
              <p class="font-bold text-base">4</p>
              <p class="text-wnx-muted text-[11px]">Browsers</p>
            </div>
          </div>
        </div>
      </section>

      <!-- Core Capabilities -->
      <section class="grid sm:grid-cols-3 gap-4">
        <article class="rounded-wnx-lg bg-wnx-surface border border-wnx-border p-5 shadow-wnx-sm">
          <span class="px-2 py-0.5 rounded-full text-[11px] font-bold bg-wnx-accent text-wnx-black">
            Multi-Signal Engine
          </span>
          <h2 class="text-base font-bold mt-2.5">Deep Stack Detection</h2>
          <p class="text-xs text-wnx-muted mt-1.5 leading-relaxed">
            Matches HTTP response headers, cookies, meta tags, script/request URLs, HTML, CSS
            variables, DOM selectors, and main-world JS globals with confidence weights, regex
            version extraction, and transitive <code class="font-mono-version">implies</code> rules.
          </p>
        </article>

        <article class="rounded-wnx-lg bg-wnx-surface border border-wnx-border p-5 shadow-wnx-sm">
          <span class="px-2 py-0.5 rounded-full text-[11px] font-bold bg-wnx-primary text-white">
            Typography
          </span>
          <h2 class="text-base font-bold mt-2.5">Weighted Font Provenance</h2>
          <p class="text-xs text-wnx-muted mt-1.5 leading-relaxed">
            Reads <code class="font-mono-version">getComputedStyle</code> across visible text nodes,
            weights families by character count and rendered area, cross-checks
            <code class="font-mono-version">document.fonts</code> and
            <code class="font-mono-version">@font-face</code> rules, and classifies Google Fonts,
            Adobe Fonts, self-hosted, or system fonts.
          </p>
        </article>

        <article class="rounded-wnx-lg bg-wnx-surface border border-wnx-border p-5 shadow-wnx-sm">
          <span class="px-2 py-0.5 rounded-full text-[11px] font-bold bg-wnx-accent text-wnx-black">
            CIELAB Palette
          </span>
          <h2 class="text-base font-bold mt-2.5">Perceptual Color Extraction</h2>
          <p class="text-xs text-wnx-muted mt-1.5 leading-relaxed">
            Samples visible <code class="font-mono-version">color</code>,
            <code class="font-mono-version">background-color</code>,
            <code class="font-mono-version">border-color</code>, and CSS variables, clusters similar
            shades via CIELAB <code class="font-mono-version">ΔE</code> distance, suggests roles,
            and provides one-click copy in HEX/RGB/HSL.
          </p>
        </article>
      </section>

      <!-- Interactive 13 Categories Explorer -->
      <section
        id="categories"
        class="rounded-wnx-lg bg-wnx-surface border border-wnx-border p-6 shadow-wnx-sm"
      >
        <div class="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div>
            <h2 class="text-xl font-bold">13 Detection Categories</h2>
            <p class="text-xs text-wnx-muted mt-0.5">
              Select a category to inspect the {{ totalTechnologies }} built-in versioned JSON
              fingerprints.
            </p>
          </div>
          <input
            v-model="searchQuery"
            type="search"
            placeholder="Filter technologies..."
            aria-label="Filter fingerprint catalog"
            class="px-3 py-1.5 rounded-wnx text-xs bg-wnx-elevated border border-wnx-border text-wnx-text placeholder:text-wnx-muted w-full sm:w-56"
          />
        </div>

        <div class="flex flex-wrap gap-1.5 mb-4">
          <button
            v-for="cat in categoryList"
            :key="cat.category"
            type="button"
            class="px-2.5 py-1 rounded-full text-xs font-semibold border transition-colors"
            :class="
              selectedCategory === cat.category
                ? 'bg-wnx-primary text-white border-wnx-primary'
                : 'bg-wnx-elevated text-wnx-text border-wnx-border hover:border-wnx-link'
            "
            @click="selectedCategory = cat.category"
          >
            {{ formatCategoryLabel(cat.category) }} ({{ cat.technologies.length }})
          </button>
        </div>

        <div class="grid sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
          <div
            v-for="tech in filteredTechnologies"
            :key="tech.name"
            class="rounded-wnx bg-wnx-elevated border border-wnx-border p-3 flex flex-col justify-between gap-2"
          >
            <div class="flex items-start justify-between gap-2">
              <div class="min-w-0">
                <p class="text-sm font-bold truncate">{{ tech.name }}</p>
                <p class="text-[11px] text-wnx-link truncate font-mono-version">
                  {{ tech.website.replace(/^https?:\/\//, '') }}
                </p>
              </div>
              <span
                v-if="tech.implies"
                class="px-1.5 py-0.5 rounded text-[10px] font-bold bg-wnx-accent text-wnx-black shrink-0"
              >
                implies
              </span>
            </div>
            <div class="flex flex-wrap gap-1">
              <span
                v-for="sig in describeSignals(tech)"
                :key="sig"
                class="px-1.5 py-0.5 rounded text-[10px] font-mono-version bg-wnx-surface border border-wnx-border text-wnx-muted"
              >
                {{ sig }}
              </span>
            </div>
          </div>
        </div>
      </section>

      <!-- Architecture -->
      <section
        id="architecture"
        class="rounded-wnx-lg bg-wnx-surface border border-wnx-border p-6 shadow-wnx-sm"
      >
        <h2 class="text-xl font-bold mb-3">Architecture &amp; Tech Stack</h2>
        <div class="grid sm:grid-cols-2 gap-4 text-xs leading-relaxed">
          <div class="rounded-wnx bg-wnx-elevated border border-wnx-border p-4">
            <h3 class="font-bold text-sm mb-1.5">Extension UI &amp; State</h3>
            <ul class="space-y-1 text-wnx-muted">
              <li>
                <strong class="text-wnx-text">Nuxt 3 + Vue 3:</strong> Static SPA generation (<code
                  class="font-mono-version"
                  >ssr: false</code
                >) with automated MV3 inline-script externalization for strict
                <code class="font-mono-version">script-src 'self'</code>.
              </li>
              <li>
                <strong class="text-wnx-text">Pinia + VueUse + Tailwind:</strong> Design tokens for
                black (<code class="font-mono-version">#0A0A0A</code>), blue (<code
                  class="font-mono-version"
                  >#2563EB</code
                >/<code class="font-mono-version">#60A5FA</code>), and yellow (<code
                  class="font-mono-version"
                  >#FACC15</code
                >) with bundled Quicksand WOFF2 fonts.
              </li>
            </ul>
          </div>

          <div class="rounded-wnx bg-wnx-elevated border border-wnx-border p-4">
            <h3 class="font-bold text-sm mb-1.5">Background &amp; Page Probes</h3>
            <ul class="space-y-1 text-wnx-muted">
              <li>
                <strong class="text-wnx-text">Background Worker:</strong> Cross-browser MV3 via
                <code class="font-mono-version">webextension-polyfill</code>; captures headers,
                cookies, and resource URLs locally and updates the toolbar badge.
              </li>
              <li>
                <strong class="text-wnx-text">Content + Main-World Script:</strong> Collects DOM,
                CSS, fonts, and colors on idle; reads main-world JS globals via
                <code class="font-mono-version">window.postMessage</code> and observes SPA route
                changes.
              </li>
            </ul>
          </div>
        </div>
      </section>

      <!-- Privacy & Permissions -->
      <section
        id="privacy"
        class="rounded-wnx-lg bg-wnx-surface border border-wnx-border p-6 shadow-wnx-sm"
      >
        <h2 class="text-xl font-bold mb-2">Privacy &amp; Minimal Permissions</h2>
        <p class="text-xs text-wnx-muted mb-4 leading-relaxed">
          Webnaxx bundles all fonts, icons, and fingerprint databases inside the extension package.
          Automated CI checks fail the build on remote script/font URLs, dynamic code evaluation, or
          unallowlisted network calls.
        </p>

        <div class="overflow-x-auto">
          <table class="w-full text-left text-xs border-collapse">
            <thead>
              <tr class="border-b border-wnx-border text-wnx-muted">
                <th class="py-2 pr-4 font-bold">Permission</th>
                <th class="py-2 pr-4 font-bold">Why It Is Needed</th>
                <th class="py-2 font-bold">Scope</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-wnx-border">
              <tr>
                <td class="py-2 pr-4 font-mono-version text-wnx-link">activeTab</td>
                <td class="py-2 pr-4">Inspect the current website only when you open Webnaxx</td>
                <td class="py-2">User-initiated</td>
              </tr>
              <tr>
                <td class="py-2 pr-4 font-mono-version text-wnx-link">scripting</td>
                <td class="py-2 pr-4">Inject the content and main-world global probe on demand</td>
                <td class="py-2">Active tab only</td>
              </tr>
              <tr>
                <td class="py-2 pr-4 font-mono-version text-wnx-link">storage</td>
                <td class="py-2 pr-4">Persist theme, category toggles, and ignore rules locally</td>
                <td class="py-2">Local device</td>
              </tr>
              <tr>
                <td class="py-2 pr-4 font-mono-version text-wnx-link">webRequest</td>
                <td class="py-2 pr-4">Observe response headers and cookies in local memory</td>
                <td class="py-2">Local memory</td>
              </tr>
              <tr>
                <td class="py-2 pr-4 font-mono-version text-wnx-link">
                  &lt;all_urls&gt; (optional)
                </td>
                <td class="py-2 pr-4">
                  Opt-in host access for passive header capture on page load
                </td>
                <td class="py-2">Disabled by default</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <!-- Cross-Browser Install -->
      <section
        id="install"
        class="rounded-wnx-lg bg-wnx-surface border border-wnx-border p-6 shadow-wnx-sm"
      >
        <h2 class="text-xl font-bold mb-3">Build &amp; Load in All 4 Browsers</h2>
        <div class="grid sm:grid-cols-2 gap-4 text-xs">
          <div class="rounded-wnx bg-wnx-elevated border border-wnx-border p-4">
            <h3 class="font-bold text-sm mb-2">Chrome, Brave &amp; Edge</h3>
            <ol class="list-decimal list-inside space-y-1 text-wnx-muted">
              <li>
                Run <code class="font-mono-version text-wnx-text">pnpm build:chrome</code> (or
                <code class="font-mono-version text-wnx-text">pnpm build:edge</code>).
              </li>
              <li>
                Open <code class="font-mono-version text-wnx-link">chrome://extensions</code> or
                <code class="font-mono-version text-wnx-link">edge://extensions</code>.
              </li>
              <li>Enable <strong class="text-wnx-text">Developer mode</strong>.</li>
              <li>
                Click <strong class="text-wnx-text">Load unpacked</strong> and choose
                <code class="font-mono-version text-wnx-text">dist/chrome</code> (or
                <code class="font-mono-version text-wnx-text">dist/edge</code>).
              </li>
            </ol>
          </div>

          <div class="rounded-wnx bg-wnx-elevated border border-wnx-border p-4">
            <h3 class="font-bold text-sm mb-2">Firefox (MV3)</h3>
            <ol class="list-decimal list-inside space-y-1 text-wnx-muted">
              <li>Run <code class="font-mono-version text-wnx-text">pnpm build:firefox</code>.</li>
              <li>
                Open
                <code class="font-mono-version text-wnx-link">
                  about:debugging#/runtime/this-firefox
                </code>
                .
              </li>
              <li>Click <strong class="text-wnx-text">Load Temporary Add-on</strong>.</li>
              <li>
                Select
                <code class="font-mono-version text-wnx-text">dist/firefox/manifest.json</code>.
              </li>
            </ol>
          </div>
        </div>
      </section>
    </main>

    <footer class="border-t border-wnx-border py-6 text-center text-xs text-wnx-muted">
      <p>Webnaxx — MIT License · Bundled Quicksand Font (SIL OFL 1.1) · 100% Local Analysis</p>
    </footer>
  </div>
</template>

<script setup lang="ts">
import {
  CATEGORY_FINGERPRINT_FILES,
  type CategoryId,
  type TechnologyFingerprint,
} from '@webnaxx/fingerprints'
import { computed, ref } from 'vue'
import { useExtensionStore } from '~/stores/extension'

const store = useExtensionStore()
const categoryList = CATEGORY_FINGERPRINT_FILES
const selectedCategory = ref<CategoryId>('javascript-frameworks')
const searchQuery = ref('')

const totalTechnologies = computed(() =>
  categoryList.reduce((sum, file) => sum + file.technologies.length, 0),
)

const filteredTechnologies = computed(() => {
  const query = searchQuery.value.trim().toLowerCase()
  const pool = query
    ? categoryList.flatMap((file) => file.technologies)
    : (categoryList.find((file) => file.category === selectedCategory.value)?.technologies ?? [])

  if (!query) return pool
  return pool.filter(
    (tech) =>
      tech.name.toLowerCase().includes(query) ||
      tech.categories.some((c) => c.toLowerCase().includes(query)),
  )
})

function formatCategoryLabel(category: string): string {
  return category
    .split('-')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ')
}

function describeSignals(tech: TechnologyFingerprint): string[] {
  const signals: string[] = []
  if (tech.headers) signals.push('headers')
  if (tech.cookies) signals.push('cookies')
  if (tech.meta) signals.push('meta')
  if (tech.scripts) signals.push('scripts')
  if (tech.html) signals.push('html')
  if (tech.dom) signals.push('dom')
  if (tech.js) signals.push('js')
  if (tech.css) signals.push('css')
  if (tech.url) signals.push('url')
  return signals
}
</script>
