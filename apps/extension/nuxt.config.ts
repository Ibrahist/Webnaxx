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
    buildAssetsDir: 'assets/',
    head: {
      title: 'Webnaxx — Website Technology Detector',
      meta: [
        { charset: 'utf-8' },
        { name: 'viewport', content: 'width=device-width, initial-scale=1' },
      ],
      link: [
        { rel: 'icon', type: 'image/svg+xml', href: '/icons/logo.svg' },
        { rel: 'alternate icon', type: 'image/png', sizes: '32x32', href: '/icons/icon-32.png' },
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

  hooks: {
    // Chromium rejects any file whose basename starts with "_" (reserved by the browser),
    // and Rollup's URL-safe base64 [hash] can randomly begin with "_".
    'vite:extendConfig'(config, { isClient }) {
      if (!isClient) return
      const mutable = config as {
        build?: {
          rollupOptions?: {
            output?: Record<string, unknown> | Array<Record<string, unknown>>
          }
        }
      }
      mutable.build ??= {}
      mutable.build.rollupOptions ??= {}
      const out = mutable.build.rollupOptions.output
      const patchOutput = (target: Record<string, unknown>) => {
        target.chunkFileNames = 'assets/c-[hash].js'
        target.entryFileNames = 'assets/e-[hash].js'
        target.assetFileNames = 'assets/a-[name]-[hash][extname]'
      }
      if (Array.isArray(out)) {
        out.forEach((item) => patchOutput(item))
      } else if (out) {
        patchOutput(out)
      } else {
        mutable.build.rollupOptions.output = {
          chunkFileNames: 'assets/c-[hash].js',
          entryFileNames: 'assets/e-[hash].js',
          assetFileNames: 'assets/a-[name]-[hash][extname]',
        }
      }
    },
  },

  typescript: {
    strict: true,
    typeCheck: false,
  },
})
