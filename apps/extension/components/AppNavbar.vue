<!-- SPDX-License-Identifier: MIT -->
<template>
  <header class="sticky top-0 z-20 border-b border-wnx-border bg-wnx-bg/95 backdrop-blur">
    <div
      class="mx-auto flex flex-wrap items-center justify-between gap-2"
      :class="compact ? 'px-4 py-3' : 'max-w-5xl px-5 py-3.5'"
    >
      <NuxtLink to="/" class="flex items-center gap-2.5 group">
        <img
          src="/icons/logo.svg"
          alt="Webnaxx logo"
          :width="compact ? 28 : 34"
          :height="compact ? 28 : 34"
          class="rounded-lg shadow-wnx-sm"
        />
        <div>
          <div class="flex items-center gap-1.5">
            <span
              class="font-bold tracking-tight leading-none group-hover:text-wnx-link transition-colors"
              :class="compact ? 'text-base' : 'text-lg'"
            >
              Webnaxx
            </span>
            <span
              v-if="!compact"
              class="px-2 py-0.5 rounded-full text-[11px] font-bold bg-wnx-accent text-wnx-black font-mono-version"
            >
              v{{ store.extensionVersion }}
            </span>
          </div>
          <p v-if="compact" class="text-[11px] text-wnx-muted mt-0.5 font-mono-version">
            v{{ store.extensionVersion }}
          </p>
        </div>
      </NuxtLink>

      <nav
        aria-label="Primary pages"
        class="flex flex-wrap items-center gap-1.5 text-xs font-semibold"
      >
        <NuxtLink
          v-for="item in navItems"
          :key="item.to"
          :to="item.to"
          class="px-2 py-1.5 rounded-wnx transition-colors"
          :class="
            route.path === item.to
              ? 'bg-wnx-primary text-white font-bold'
              : 'text-wnx-link hover:bg-wnx-surface'
          "
          :aria-current="route.path === item.to ? 'page' : undefined"
        >
          {{ t(item.key) }}
        </NuxtLink>

        <button
          type="button"
          class="px-2 py-1.5 rounded-wnx bg-wnx-surface border border-wnx-border hover:bg-wnx-elevated transition-colors font-mono-version uppercase"
          :aria-label="
            store.locale === 'en' ? 'Switch language to Swahili' : 'Switch language to English'
          "
          @click="store.setLocale(store.locale === 'en' ? 'sw' : 'en')"
        >
          {{ store.locale }}
        </button>

        <button
          type="button"
          class="px-2 py-1.5 rounded-wnx bg-wnx-surface border border-wnx-border hover:bg-wnx-elevated transition-colors"
          :aria-label="store.theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'"
          @click="store.toggleTheme()"
        >
          {{ store.theme === 'dark' ? t('nav.light') : t('nav.dark') }}
        </button>
      </nav>
    </div>

    <slot name="subnav" />
  </header>
</template>

<script setup lang="ts">
import { useRoute } from 'vue-router'
import { useI18n } from '~/composables/useI18n'
import { useExtensionStore } from '~/stores/extension'

withDefaults(
  defineProps<{
    compact?: boolean
  }>(),
  {
    compact: false,
  },
)

const route = useRoute()
const store = useExtensionStore()
const { t } = useI18n()

const navItems = [
  { to: '/', key: 'nav.popup' },
  { to: '/about', key: 'nav.about' },
  { to: '/options', key: 'nav.options' },
]
</script>
