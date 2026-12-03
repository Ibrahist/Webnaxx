// SPDX-License-Identifier: MIT
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { resolve } from 'node:path'

const repoRoot = resolve(import.meta.dirname, '..')
const targets = ['chrome', 'firefox', 'edge']

// Hosts allowed only as passive string checks or documentation metadata, never fetched/loaded.
const ALLOWED_URL_PREFIXES = [
  'https://example.com',
  'http://www.w3.org/2000/svg',
  'https://vuejs.org',
  'https://nuxt.com',
]

const FORBIDDEN_PATTERNS = [
  { name: 'eval()', regex: /\beval\s*\(/g },
  { name: 'new Function()', regex: /\bnew\s+Function\s*\(/g },
  { name: 'Google Fonts CDN', regex: /fonts\.(googleapis|gstatic)\.com/gi },
  {
    name: 'Remote script/style/font tag',
    regex: /<(script|link)[^>]+(src|href)\s*=\s*["']https?:\/\//gi,
  },
]

function walkFiles(dir) {
  const files = []
  for (const entry of readdirSync(dir)) {
    const full = resolve(dir, entry)
    const st = statSync(full)
    if (st.isDirectory()) {
      files.push(...walkFiles(full))
    } else if (/\.(js|mjs|cjs|html|css|json)$/i.test(entry)) {
      files.push(full)
    }
  }
  return files
}

const violations = []

for (const target of targets) {
  const distDir = resolve(repoRoot, 'dist', target)
  if (!existsSync(distDir)) continue

  for (const file of walkFiles(distDir)) {
    const content = readFileSync(file, 'utf-8')
    const rel = file.replace(repoRoot, '').replace(/\\/g, '/')

    for (const rule of FORBIDDEN_PATTERNS) {
      if (rule.regex.test(content)) {
        violations.push(`${rel}: matched forbidden pattern "${rule.name}"`)
      }
      rule.regex.lastIndex = 0
    }

    // Check for remote URLs in CSS url(...) or script/HTML attributes
    const urlMatches = content.match(/https?:\/\/[a-zA-Z0-9.-]+[^\s"'`<>)]*/g) ?? []
    for (const url of urlMatches) {
      const isAllowed = ALLOWED_URL_PREFIXES.some((prefix) => url.startsWith(prefix))
      // Ignore standard schema/license/spec strings embedded inside bundled dependencies (e.g. w3.org, vuejs.org, github)
      const isVendorMetadata =
        (file.includes('/assets/') || file.includes('\\assets\\')) &&
        (url.includes('w3.org') ||
          url.includes('vuejs.org') ||
          url.includes('nuxt.com') ||
          url.includes('github.com') ||
          url.includes('mozilla.org') ||
          url.includes('tc39.es'))
      if (!isAllowed && !isVendorMetadata && file.endsWith('.html')) {
        violations.push(`${rel}: unexpected remote URL in HTML "${url}"`)
      }
      if (!isAllowed && !isVendorMetadata && file.endsWith('.css')) {
        violations.push(`${rel}: unexpected remote URL in CSS "${url}"`)
      }
    }
  }
}

// Check extension source files directly for forbidden runtime calls
const extSrcDirs = [
  resolve(repoRoot, 'apps/extension/src'),
  resolve(repoRoot, 'apps/extension/stores'),
  resolve(repoRoot, 'apps/extension/pages'),
]

const ALLOWLISTED_FETCH_FILES = new Set(['/apps/extension/src/probes.ts'])

for (const dir of extSrcDirs) {
  if (!existsSync(dir)) continue
  for (const entry of readdirSync(dir, { recursive: true })) {
    const full = resolve(dir, String(entry))
    if (!statSync(full).isFile() || !/\.(ts|js|vue)$/.test(full)) continue
    const content = readFileSync(full, 'utf-8')
    const rel = full.replace(repoRoot, '').replace(/\\/g, '/')

    if (/\beval\s*\(/.test(content)) {
      violations.push(`${rel}: forbidden eval() in extension source`)
    }
    if (/\bnew\s+Function\s*\(/.test(content)) {
      violations.push(`${rel}: forbidden new Function() in extension source`)
    }
    if (/\bXMLHttpRequest\b/.test(content)) {
      violations.push(`${rel}: forbidden XMLHttpRequest in extension source`)
    }
    if (/\bfetch\s*\(/.test(content)) {
      if (!ALLOWLISTED_FETCH_FILES.has(rel)) {
        violations.push(`${rel}: unallowlisted network call (fetch)`)
      } else if (
        !content.includes('if (!enabled) return') ||
        !content.includes('target.origin !== origin')
      ) {
        violations.push(`${rel}: allowlisted probe file missing opt-in or same-origin guard`)
      }
    }
  }
}

if (violations.length > 0) {
  console.error('Privacy check failed:\n' + violations.map((v) => `  - ${v}`).join('\n'))
  process.exit(1)
}

console.log(
  'Privacy check passed: zero remote fonts/scripts, zero eval, zero unallowlisted network calls.',
)
