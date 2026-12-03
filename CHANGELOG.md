# Changelog

All notable changes to **Webnaxx** are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [0.1.6] - 2026-12-03

### Fixed

- Gated `webRequest` listener registration in the background service worker behind an explicit `permissions.contains({ origins: ['<all_urls>'] })` check and `permissions.onAdded` / `onRemoved` listeners, eliminating the Chromium MV3 error _"You need to request host permissions in the manifest file in order to be notified about requests from the webRequest API."_ when optional all-sites access has not been granted yet.

## [0.1.5] - 2026-12-03

### Added

- Expanded detection coverage from 13 to **24 categories** (**374 built-in technologies**), adding `Ecommerce`, `Web Servers`, `Blogs`, `Page Builders`, `Font Scripts`, `Performance`, `WordPress Plugins`, `Tag Managers`, `Databases`, `PaaS`, and `Security`.
- Added cross-category technology mappings across CMS, Analytics, Font Scripts, Web Servers, Security, and Performance, and expanded the popup `Tech Stack Summary` fallback pool.
- Added English and Swahili category labels plus bundled local Bootstrap Icons glyphs for all new categories and technologies.

## [0.1.4] - 2026-12-03

### Changed

- Switched popup category cards from CSS Grid rows to tight two-column CSS Masonry (`columns-2`) with zero vacant vertical gaps between cards.
- Bundled self-hosted `bootstrap-icons` WOFF2 icon font (`0` network calls) and mapped icons for all 13 detection categories and detected technologies.

## [0.1.3] - 2026-12-03

### Changed

- Redesigned the extension popup to a 720px two-column layout with all detected category cards expanded immediately upon opening (no click-to-expand required).

## [0.1.2] - 2026-12-03

### Fixed

- Run `nuxt prepare` before `vitest run` in CI and Release workflows so `.nuxt/tsconfig.json` resolves on fresh checkouts.
- Skip `actions/attest-build-provenance` when running on a private repository so GitHub Releases succeed cleanly.

## [0.1.1] - 2026-12-03

### Fixed

- Changed Nuxt `buildAssetsDir` from `_nuxt/` to `assets/` so Chromium/Chrome/Brave/Edge do not reject unpacked or zipped extensions with `"Filenames starting with '_' are reserved for use by the system"`.
- Added an automated leading-underscore file/directory check in `scripts/check-manifest.mjs`.

## [0.1.0] - 2026-12-03

### Added

- Cross-browser Manifest V3 extension packages for **Chrome**, **Brave** (Chromium), **Edge**, and **Firefox** (`background.service_worker` on Chromium; `background.scripts` + `browser_specific_settings.gecko` on Firefox).
- Standalone TypeScript detection engine (`@webnaxx/detector`) supporting HTTP headers, cookies, `<meta>` tags, script/stylesheet/XHR URLs, HTML, CSS rules/variables, DOM selectors, main-world JS globals (`window.postMessage`), regex version extraction, confidence aggregation, `implies`, and `excludes`.
- Versioned JSON fingerprint database (`@webnaxx/fingerprints`) with **209 technologies** across 13 categories, Draft-07 JSON Schema validation, and a license-gated community importer.
- Weighted font provenance analyzer (`Google Fonts`, `Adobe Fonts`, `self-hosted`, `system`) and CIELAB ($\Delta E_{76}$) primary color clustering with click-to-copy HEX swatches.
- Background `webRequest` observer, on-demand `activeTab` script injection, SPA route-change detection, toolbar badge counter, and opt-in rate-limited same-origin probes (`/robots.txt`, `/wp-json`).
- Nuxt 3 + Vue 3 + Pinia + Tailwind CSS UI featuring bundled Quicksand WOFF2 fonts (SIL OFL 1.1), WCAG AA dark/light themes, custom SVG brand icon (`16`, `32`, `48`, `128` px PNGs + SVG favicon), interactive `/about` tool overview, and `/options` settings.
- Automated CI and release workflows enforcing ESLint, Prettier, `vue-tsc`, Vitest coverage, fingerprint validation, `web-ext lint`, bundle budgets, and zero-network privacy checks.

[0.1.6]: https://github.com/Ibrahist/Webnaxx/releases/tag/v0.1.6
[0.1.5]: https://github.com/Ibrahist/Webnaxx/releases/tag/v0.1.5
[0.1.4]: https://github.com/Ibrahist/Webnaxx/releases/tag/v0.1.4
[0.1.3]: https://github.com/Ibrahist/Webnaxx/releases/tag/v0.1.3
[0.1.2]: https://github.com/Ibrahist/Webnaxx/releases/tag/v0.1.2
[0.1.1]: https://github.com/Ibrahist/Webnaxx/releases/tag/v0.1.1
[0.1.0]: https://github.com/Ibrahist/Webnaxx/releases/tag/v0.1.0
