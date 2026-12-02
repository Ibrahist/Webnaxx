// SPDX-License-Identifier: MIT
export default defineNuxtConfig({
  compatibilityDate: '2025-03-01',
  ssr: false,
  telemetry: false,
  devtools: { enabled: false },

  modules: ['@pinia/nuxt', '@vueuse/nuxt', '@nuxtjs/tailwindcss'],

  tailwindcss: {
    cssPath: '~/assets/css/main.css',
    configPath: '~/tailwind.config.ts',
  },

  app: {
    baseURL: './',
    buildAssetsDir: '_nuxt/',
    head: {
      title: 'Webnaxx — Website Technology Detector',
      meta: [
        { charset: 'utf-8' },
        { name: 'viewport', content: 'width=device-width, initial-scale=1' },
      ],
    },
  },

  router: {
    options: {
      hashMode: true,
    },
  },

  experimental: {
    payloadExtraction: false,
    appManifest: false,
  },

  vite: {
    build: {
      assetsInlineLimit: 0,
    },
  },

  typescript: {
    strict: true,
    typeCheck: false,
  },
})
