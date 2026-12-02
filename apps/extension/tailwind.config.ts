// SPDX-License-Identifier: MIT

export default {
  content: [
    './app.vue',
    './pages/**/*.vue',
    './components/**/*.vue',
    './layouts/**/*.vue',
    './composables/**/*.ts',
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Quicksand', 'system-ui', '-apple-system', 'Segoe UI', 'sans-serif'],
        mono: [
          'ui-monospace',
          'SFMono-Regular',
          'Menlo',
          'Monaco',
          'Consolas',
          'Liberation Mono',
          'Courier New',
          'monospace',
        ],
      },
      colors: {
        wnx: {
          black: '#0A0A0A',
          surface1: '#141414',
          surface2: '#1F1F1F',
          blue: '#2563EB',
          'blue-light': '#60A5FA',
          yellow: '#FACC15',
          'yellow-dark': '#EAB308',
          white: '#FFFFFF',
          neutral: '#F5F5F5',
          bg: 'var(--wnx-bg)',
          surface: 'var(--wnx-surface)',
          elevated: 'var(--wnx-surface-elevated)',
          border: 'var(--wnx-border)',
          text: 'var(--wnx-text)',
          muted: 'var(--wnx-text-muted)',
          link: 'var(--wnx-link)',
          primary: 'var(--wnx-primary)',
          'primary-hover': 'var(--wnx-primary-hover)',
          accent: 'var(--wnx-accent)',
          'accent-hover': 'var(--wnx-accent-hover)',
        },
      },
      borderRadius: {
        wnx: 'var(--wnx-radius-md)',
        'wnx-lg': 'var(--wnx-radius-lg)',
      },
      boxShadow: {
        'wnx-sm': 'var(--wnx-shadow-sm)',
        'wnx-md': 'var(--wnx-shadow-md)',
      },
    },
  },
  plugins: [],
}
