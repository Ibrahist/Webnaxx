// SPDX-License-Identifier: MIT
import { existsSync, readdirSync, statSync } from 'node:fs'
import { resolve } from 'node:path'

const repoRoot = resolve(import.meta.dirname, '..')
const targets = ['chrome', 'firefox', 'edge']

const LIMITS = {
  popupUiBytes: 1500 * 1024, // 1.5 MB for Nuxt/Vue/Pinia/Tailwind popup UI bundle
  backgroundBytes: 250 * 1024,
  contentBytes: 100 * 1024,
  injectedBytes: 50 * 1024,
}

function dirSize(dir) {
  let total = 0
  for (const entry of readdirSync(dir)) {
    const full = resolve(dir, entry)
    const st = statSync(full)
    total += st.isDirectory() ? dirSize(full) : st.size
  }
  return total
}

const failures = []

for (const target of targets) {
  const distDir = resolve(repoRoot, 'dist', target)
  if (!existsSync(distDir)) continue

  const uiDir = resolve(distDir, 'assets')
  const uiSize = existsSync(uiDir) ? dirSize(uiDir) : 0
  const bgSize = statSync(resolve(distDir, 'scripts/background.js')).size
  const contentSize = statSync(resolve(distDir, 'scripts/content.js')).size
  const injectedSize = statSync(resolve(distDir, 'scripts/injected.js')).size

  console.log(
    `[${target}] UI: ${(uiSize / 1024).toFixed(1)} KB | background: ${(bgSize / 1024).toFixed(1)} KB | content: ${(contentSize / 1024).toFixed(1)} KB | injected: ${(injectedSize / 1024).toFixed(1)} KB`,
  )

  if (uiSize > LIMITS.popupUiBytes) {
    failures.push(`${target} popup UI exceeded ${LIMITS.popupUiBytes} bytes (${uiSize})`)
  }
  if (bgSize > LIMITS.backgroundBytes) {
    failures.push(`${target} background.js exceeded ${LIMITS.backgroundBytes} bytes (${bgSize})`)
  }
  if (contentSize > LIMITS.contentBytes) {
    failures.push(`${target} content.js exceeded ${LIMITS.contentBytes} bytes (${contentSize})`)
  }
  if (injectedSize > LIMITS.injectedBytes) {
    failures.push(`${target} injected.js exceeded ${LIMITS.injectedBytes} bytes (${injectedSize})`)
  }
}

if (failures.length > 0) {
  console.error('Bundle budget check failed:\n' + failures.join('\n'))
  process.exit(1)
}

console.log('Bundle size budget check passed.')
