// SPDX-License-Identifier: MIT
import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { mergeFingerprints } from '../src/importer.mjs'

const __dirname = dirname(fileURLToPath(import.meta.url))
const defaultDataDir = resolve(__dirname, '../data')

function parseFlags(argv) {
  const args = { dryRun: false, category: 'miscellaneous', license: '', input: '' }
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i]
    if (arg === '--dry-run') args.dryRun = true
    else if (arg === '--input' && argv[i + 1]) args.input = argv[++i]
    else if (arg === '--license' && argv[i + 1]) args.license = argv[++i]
    else if (arg === '--category' && argv[i + 1]) args.category = argv[++i]
  }
  return args
}

const flags = parseFlags(process.argv.slice(2))
if (!flags.input || !flags.license) {
  console.error(
    'Usage: node scripts/import-fingerprints.mjs --input <path.json> --license <SPDX> [--category <id>] [--dry-run]',
  )
  process.exit(1)
}

const payload = JSON.parse(readFileSync(resolve(process.cwd(), flags.input), 'utf-8'))
const result = mergeFingerprints({
  inputPayload: payload,
  license: flags.license,
  targetCategory: flags.category,
  dataDir: defaultDataDir,
  dryRun: flags.dryRun,
})

console.log(
  `Imported ${result.added.length} new fingerprint(s), skipped ${result.skipped.length} duplicate(s) -> ${result.targetFile}${result.dryRun ? ' (dry-run)' : ''}`,
)
