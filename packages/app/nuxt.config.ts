import pkg from './package.json'

// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  modules: ['@nuxt/eslint', '@nuxt/test-utils', '@nuxtjs/i18n', '@pinia/nuxt', 'nuxt-spyglass', 'nuxt-freeform'],

  // Local development talks to the local player app (pnpm dev:staging)
  $development: {
    runtimeConfig: {
      public: {
        stagingUrl: 'http://localhost:3002',
      },
    },
  },
  devtools: { enabled: true },

  app: {
    head: {
      link: [{ rel: 'icon', type: 'image/png', href: '/favicon.png' }],
    },
    // Short fade between pages (animations.css). Needs one root element per page.
    pageTransition: { name: 'page', mode: 'out-in' },
  },

  css: [
    // MUST be first so the layer order is established before vuetify ships its layers
    '@/assets/css/layer-order.css',
    'vuetify/styles',
    '@mdi/font/css/materialdesignicons.css',
    '@/assets/md-editor-theme.css',
    '@/assets/css/animations.css',
    '@/assets/css/dashboard.css',
    '@/assets/css/emily-theme.css',
    '@/assets/css/music-theme.css',
    '@/assets/css/nocturne-theme.css',
  ],

  runtimeConfig: {
    public: {
      appVersion: pkg.version,
      // Player app (packages/staging) players join on. Override with NUXT_PUBLIC_STAGING_URL
      stagingUrl: 'https://table.dm-hero.com',
    },
  },

  build: {
    transpile: ['vuetify'],
  },
  compatibilityDate: '2025-07-15',

  nitro: {
    storage: {
      pictures: {
        driver: 'fs',
        base: './uploads',
      },
    },
    // Mark better-sqlite3 as external to preserve native bindings
    rollupConfig: {
      external: ['better-sqlite3'],
    },
  },

  vite: {
    ssr: {
      noExternal: ['vuetify'],
    },
  },
  hooks: {
    'vite:extendConfig': extendViteConfig,
  },

  eslint: {
    config: {
      stylistic: {
        indent: 2,
        quotes: 'single',
        semi: false,
      },
    },
  },

  i18n: {
    locales: [
      { code: 'en', name: 'English', file: 'en.json' },
      { code: 'de', name: 'Deutsch', file: 'de.json' },
      { code: 'zh-CN', name: '简体中文', file: 'zh-CN.json' },
      { code: 'it', name: 'Italiano', file: 'it.json' },
      { code: 'fr', name: 'Français', file: 'fr.json' },
      { code: 'es', name: 'Español', file: 'es.json' },
    ],
    defaultLocale: 'de',
    langDir: 'locales',
    strategy: 'no_prefix',
    compilation: {
      strictMessage: false, // Allow HTML in i18n messages (for announcements)
    },
  },

  // Dev-only unified browser+server log capture for AI debugging. Module is a
  // no-op in production builds (it checks `nuxt.options.dev` internally).
  // Logs land in .data/spyglass/logs.ndjson (gitignored by default).
  spyglass: {
    enabled: true,
    logFile: '.data/spyglass/logs.ndjson',
  },
})

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function extendViteConfig(config: any) {
  const plugin = config.plugins?.find((p: unknown) => isPlugin(p, 'nuxt:environments'))
  if (plugin) plugin.enforce = 'pre'
}

function isPlugin(plugin: unknown, name: string): plugin is { name: string, enforce?: string } {
  return !!(plugin && typeof plugin === 'object' && 'name' in plugin && plugin.name === name)
}
