// SPDX-License-Identifier: MIT
import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import {
  cpSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs'
import { dirname, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import JSZip from 'jszip'
import { build as viteBuild } from 'vite'
import { createManifest } from './manifest.mjs'

const __dirname = dirname(fileURLToPath(import.meta.url))
const extRoot = resolve(__dirname, '..')
const repoRoot = resolve(extRoot, '../..')

const VALID_TARGETS = ['chrome', 'firefox', 'edge']

function parseArgs(argv) {
  const targets = []
  let shouldZip = false
  let skipUi = false

  for (const arg of argv) {
    if (arg.startsWith('--target=')) {
      const t = arg.slice('--target='.length)
      if (!VALID_TARGETS.includes(t)) {
        throw new Error(`Invalid target "${t}". Expected one of: ${VALID_TARGETS.join(', ')}`)
      }
      targets.push(t)
    } else if (arg === '--all') {
      targets.push(...VALID_TARGETS)
    } else if (arg === '--zip') {
      shouldZip = true
    } else if (arg === '--skip-ui') {
      skipUi = true
    }
  }

  return {
    targets: targets.length > 0 ? [...new Set(targets)] : ['chrome'],
    shouldZip,
    skipUi,
  }
}

function runNuxtGenerate() {
  const pnpmCmd = process.platform === 'win32' ? 'pnpm.cmd' : 'pnpm'
  const res = spawnSync(pnpmCmd, ['exec', 'nuxt', 'generate'], {
    cwd: extRoot,
    stdio: 'inherit',
    shell: process.platform === 'win32',
  })
  if (res.status !== 0) {
    throw new Error(`nuxt generate failed with exit code ${res.status ?? 1}`)
  }
}

async function buildExtensionScripts(outScriptsDir) {
  const entries = [
    { name: 'background', entry: resolve(extRoot, 'src/entrypoints/background.ts') },
    { name: 'content', entry: resolve(extRoot, 'src/entrypoints/content.ts') },
    { name: 'injected', entry: resolve(extRoot, 'src/entrypoints/injected.ts') },
  ]

  mkdirSync(outScriptsDir, { recursive: true })

  for (const item of entries) {
    await viteBuild({
      configFile: false,
      root: extRoot,
      logLevel: 'warn',
      build: {
        outDir: outScriptsDir,
        emptyOutDir: false,
        sourcemap: false,
        minify: 'esbuild',
        lib: {
          entry: item.entry,
          name: `Webnaxx_${item.name}`,
          formats: ['iife'],
          fileName: () => `${item.name}.js`,
        },
        rollupOptions: {
          output: {
            inlineDynamicImports: true,
          },
        },
      },
    })
  }
}

/**
 * MV3 CSP (`script-src 'self'`) forbids inline executable <script> tags.
 * Extract any executable inline script blocks into external files under `_nuxt/`,
 * and normalize root-relative asset paths to `./` so extension URLs resolve cleanly.
 */
function sanitizeHtmlForMv3(distDir) {
  const indexPath = resolve(distDir, 'index.html')
  if (!existsSync(indexPath)) {
    throw new Error(`Missing generated Nuxt index.html at ${indexPath}`)
  }

  let html = readFileSync(indexPath, 'utf-8')
  let inlineCount = 0

  html = html.replace(/<script([^>]*)>([\s\S]*?)<\/script>/gi, (fullMatch, attrs, body) => {
    const hasSrc = /\bsrc\s*=/.test(attrs)
    const isJson = /\btype\s*=\s*["']application\/json["']/i.test(attrs)
    if (hasSrc || isJson || !body.trim()) {
      return fullMatch
    }

    inlineCount += 1
    const hash = createHash('sha256').update(body).digest('hex').slice(0, 8)
    const fileName = `mv3-inline-${inlineCount}-${hash}.js`
    const targetJs = resolve(distDir, 'assets', fileName)
    mkdirSync(dirname(targetJs), { recursive: true })
    writeFileSync(targetJs, body, 'utf-8')
    return `<script src="./assets/${fileName}"></script>`
  })

  // Normalize any remaining leading-slash asset references in HTML attributes
  html = html.replace(/(href|src)=["']\/(?!\/)([^"']+)["']/g, '$1="./$2"')

  writeFileSync(indexPath, html, 'utf-8')
}

function collectFiles(dir, baseDir = dir) {
  const results = []
  for (const entry of readdirSync(dir)) {
    const fullPath = resolve(dir, entry)
    const stat = statSync(fullPath)
    if (stat.isDirectory()) {
      results.push(...collectFiles(fullPath, baseDir))
    } else {
      results.push({
        fullPath,
        relPath: relative(baseDir, fullPath).replace(/\\/g, '/'),
      })
    }
  }
  return results.sort((a, b) => a.relPath.localeCompare(b.relPath))
}

async function createZipArchive(sourceDir, zipOutPath) {
  const zip = new JSZip()
  const files = collectFiles(sourceDir)
  for (const file of files) {
    zip.file(file.relPath, readFileSync(file.fullPath), {
      date: new Date('2026-01-01T00:00:00Z'),
    })
  }
  const buffer = await zip.generateAsync({
    type: 'nodebuffer',
    compression: 'DEFLATE',
    compressionOptions: { level: 9 },
  })
  mkdirSync(dirname(zipOutPath), { recursive: true })
  writeFileSync(zipOutPath, buffer)
  console.log(`Packaged ${zipOutPath} (${buffer.byteLength} bytes)`)
}

async function main() {
  const { targets, shouldZip, skipUi } = parseArgs(process.argv.slice(2))
  const pkg = JSON.parse(readFileSync(resolve(extRoot, 'package.json'), 'utf-8'))

  const iconsDir = resolve(extRoot, 'public/icons')
  if (!existsSync(resolve(iconsDir, 'icon-128.png'))) {
    const genRes = spawnSync('node', [resolve(extRoot, 'scripts/generate-icons.mjs')], {
      cwd: extRoot,
      stdio: 'inherit',
    })
    if (genRes.status !== 0) {
      throw new Error('Failed to generate extension icons')
    }
  }

  if (!skipUi) {
    console.log('Building Nuxt 3 static UI...')
    runNuxtGenerate()
  }

  const nuxtOutputDir = resolve(extRoot, '.output/public')
  if (!existsSync(nuxtOutputDir)) {
    throw new Error(`Nuxt output directory not found at ${nuxtOutputDir}`)
  }

  const sharedScriptsDir = resolve(extRoot, '.output/scripts')
  rmSync(sharedScriptsDir, { recursive: true, force: true })
  console.log('Bundling MV3 background, content, and injected scripts with Vite...')
  await buildExtensionScripts(sharedScriptsDir)

  for (const target of targets) {
    const targetDir = resolve(repoRoot, 'dist', target)
    rmSync(targetDir, { recursive: true, force: true })
    mkdirSync(targetDir, { recursive: true })

    cpSync(nuxtOutputDir, targetDir, { recursive: true })
    for (const unusedHtml of ['200.html', '404.html']) {
      rmSync(resolve(targetDir, unusedHtml), { force: true })
    }
    cpSync(sharedScriptsDir, resolve(targetDir, 'scripts'), { recursive: true })

    sanitizeHtmlForMv3(targetDir)

    const manifest = createManifest(target, pkg.version)
    writeFileSync(resolve(targetDir, 'manifest.json'), `${JSON.stringify(manifest, null, 2)}\n`)
    console.log(`Built ${target} extension at ${targetDir}`)

    if (shouldZip) {
      const zipPath = resolve(repoRoot, 'dist/zips', `webnaxx-${target}-v${pkg.version}.zip`)
      await createZipArchive(targetDir, zipPath)
    }
  }
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
