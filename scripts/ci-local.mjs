// SPDX-License-Identifier: MIT
import { spawnSync } from 'node:child_process'
import { resolve } from 'node:path'

const repoRoot = resolve(import.meta.dirname, '..')
const pnpmCmd = process.platform === 'win32' ? 'pnpm.cmd' : 'pnpm'

const steps = [
  ['lint'],
  ['format:check'],
  ['typecheck'],
  ['validate:fingerprints'],
  ['--filter', '@webnaxx/extension', 'exec', 'nuxt', 'prepare'],
  ['test:coverage'],
  [
    '--filter',
    '@webnaxx/extension',
    'exec',
    'node',
    'scripts/build-extension.mjs',
    '--all',
    '--zip',
  ],
  ['check:manifest'],
  ['check:budget'],
  ['check:privacy'],
]

for (const args of steps) {
  console.log(`\n==> Running: pnpm ${args.join(' ')}`)
  const res = spawnSync(pnpmCmd, args, {
    cwd: repoRoot,
    stdio: 'inherit',
    shell: process.platform === 'win32',
  })
  if (res.status !== 0) {
    process.exit(res.status ?? 1)
  }
}

console.log('\nAll local CI checks passed!')
