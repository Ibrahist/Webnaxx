// SPDX-License-Identifier: MIT
import { validateFingerprintDirectory } from '../src/validate.mjs'

const summary = validateFingerprintDirectory()

console.log(
  `Validated ${summary.fileCount} fingerprint files (${summary.technologyCount} technologies total).`,
)
for (const [cat, count] of Object.entries(summary.countsByCategory)) {
  console.log(`  - ${cat}: ${count}`)
}

if (!summary.valid) {
  console.error('\nFingerprint validation failed:')
  for (const issue of summary.issues) {
    console.error(`  [${issue.file}] ${issue.message}`)
  }
  process.exit(1)
}

console.log('\nAll fingerprint files passed JSON Schema and integrity validation.')
