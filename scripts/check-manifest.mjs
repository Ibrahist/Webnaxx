// SPDX-License-Identifier: MIT
import { spawnSync } from 'node:child_process'
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { resolve } from 'node:path'

const repoRoot = resolve(import.meta.dirname, '..')
const ALLOWED_PERMISSIONS = new Set(['activeTab', 'scripting', 'storage', 'webRequest'])
const ALLOWED_UNDERSCORE_DIRS = new Set(['_locales', '_metadata'])

function checkNoReservedUnderscoreNames(dir, target) {
  for (const entry of readdirSync(dir)) {
    if (entry.startsWith('_') && !ALLOWED_UNDERSCORE_DIRS.has(entry)) {
      throw new Error(
        `${target}: reserved filename or directory "${entry}" starts with "_" (rejected by Chromium)`,
      )
    }
    const full = resolve(dir, entry)
    if (statSync(full).isDirectory()) {
      checkNoReservedUnderscoreNames(full, target)
    }
  }
}

function checkChromiumManifest(target) {
  const manifestPath = resolve(repoRoot, 'dist', target, 'manifest.json')
  if (!existsSync(manifestPath)) {
    throw new Error(`Missing manifest at ${manifestPath}`)
  }

  const manifest = JSON.parse(readFileSync(manifestPath, 'utf-8'))
  if (manifest.manifest_version !== 3) {
    throw new Error(`${target}: manifest_version must be 3`)
  }
  for (const perm of manifest.permissions ?? []) {
    if (!ALLOWED_PERMISSIONS.has(perm)) {
      throw new Error(`${target}: unexpected permission "${perm}"`)
    }
  }
  if (manifest.host_permissions && manifest.host_permissions.length > 0) {
    throw new Error(`${target}: broad host_permissions must not be required at install`)
  }
  if (!manifest.content_security_policy?.extension_pages?.includes("script-src 'self'")) {
    throw new Error(`${target}: strict MV3 extension_pages CSP is required`)
  }

  const html = readFileSync(resolve(repoRoot, 'dist', target, 'index.html'), 'utf-8')
  const inlineScripts = [...html.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/gi)].filter(
    ([, attrs, body]) =>
      !/\bsrc\s*=/.test(attrs) &&
      !/\btype\s*=\s*["']application\/json["']/i.test(attrs) &&
      body.trim().length > 0,
  )
  if (inlineScripts.length > 0) {
    throw new Error(`${target}: index.html contains ${inlineScripts.length} inline script(s)`)
  }
  if (html.includes('@vite/client') || html.includes('node_modules')) {
    throw new Error(
      `${target}: index.html contains dev-server references (@vite/client or node_modules)`,
    )
  }

  checkNoReservedUnderscoreNames(resolve(repoRoot, 'dist', target), target)

  for (const unusedHtml of ['200.html', '404.html']) {
    if (existsSync(resolve(repoRoot, 'dist', target, unusedHtml))) {
      throw new Error(`${target}: unused Nuxt fallback "${unusedHtml}" must not ship in extension`)
    }
  }

  console.log(`[${target}] Manifest V3 permission & CSP check passed.`)
}

function lintFirefox() {
  const firefoxDir = resolve(repoRoot, 'dist/firefox')
  if (!existsSync(firefoxDir)) {
    throw new Error('Missing dist/firefox directory')
  }
  const pnpmCmd = process.platform === 'win32' ? 'pnpm.cmd' : 'pnpm'
  const res = spawnSync(
    pnpmCmd,
    ['--filter', '@webnaxx/extension', 'exec', 'web-ext', 'lint', '--source-dir', firefoxDir],
    {
      cwd: repoRoot,
      stdio: 'inherit',
      shell: process.platform === 'win32',
    },
  )
  if (res.status !== 0) {
    throw new Error(`web-ext lint failed with exit code ${res.status ?? 1}`)
  }
}

for (const target of ['chrome', 'edge']) {
  if (existsSync(resolve(repoRoot, 'dist', target))) {
    checkChromiumManifest(target)
  }
}

if (existsSync(resolve(repoRoot, 'dist/firefox'))) {
  checkChromiumManifest('firefox')
  lintFirefox()
}
