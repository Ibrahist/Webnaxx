# Contributing to Webnaxx

Thank you for contributing to Webnaxx!

## Adding or Updating Fingerprints

Fingerprints live in `packages/fingerprints/data/`, with **one JSON file per category**, validated against `packages/fingerprints/schema/fingerprint.schema.json`.

### Entry Format

Each technology object requires `name`, `categories`, `website`, and `icon`, plus any combination of signal matchers:

```json
{
  "name": "Nuxt",
  "categories": ["javascript-frameworks"],
  "website": "https://nuxt.com",
  "icon": "nuxt.svg",
  "meta": {
    "generator": ["^Nuxt(?:\\s+([\\d.]+))?\\;version:\\1"]
  },
  "html": ["id=\"__nuxt\"", "id=\"__NUXT_DATA__\""],
  "scripts": ["/_nuxt/"],
  "js": {
    "__NUXT__.config": ""
  },
  "implies": ["Vue.js", "Node.js"]
}
```

### Pattern DSL

- Append `\;confidence:<0-100>` to weight weaker or heuristic signals (default is `100`).
- Append `\;version:\1` (or ternary `\1?\2:\3`) to extract a version string from regex capture groups.
- Use `implies` for guaranteed dependencies (e.g., `WooCommerce` implies `WordPress` and `PHP`) and `excludes` for mutually exclusive tools.
- Every regex is compiled case-insensitively (`i`) and validated by CI.

### Community Fingerprint Imports & Licensing

Before reusing any external fingerprint list:

1. Verify its license is MIT-compatible (`MIT`, `Apache-2.0`, `BSD-2-Clause`, `BSD-3-Clause`, `ISC`, `CC0-1.0`, `MPL-2.0`). **Do not** import proprietary or GPL/AGPL-licensed datasets (such as commercial post-2023 Wappalyzer forks).
2. Use the license-gated importer:

```bash
pnpm --filter @webnaxx/fingerprints exec node scripts/import-fingerprints.mjs \
  --input path/to/source.json --license MIT --category cms --dry-run
```

3. Run validation and tests:

```bash
pnpm validate:fingerprints
pnpm test
```

## Development Workflow

1. Create a feature branch from `main`.
2. Use [Conventional Commits](https://www.conventionalcommits.org/) (`feat:`, `fix:`, `docs:`, `chore:`).
3. Run `pnpm ci:local` before opening a pull request so lint, formatting, type-checking, unit tests, fingerprint validation, builds, and privacy checks all pass.
