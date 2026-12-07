# Changelog

All notable changes to **Webnaxx** are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [0.1.1] - 2026-12-07

### Fixed

- **Confidence percentages:** Compute graded confidence percentages from matched signal strength, version extraction, multi-signal corroboration, and implied-technology discounts instead of reporting `100%` for every detected technology.
- **Custom fingerprints (`js`, `dom`, `implies`, `excludes`):** Forward custom JS global paths, DOM selectors, and DOM attribute/property rules from the background worker to the content script; validate and preserve `dom`, `implies`, and `excludes` during JSON import; reject entries without detection rules.
- **Service worker persistence & MV3 `webRequest`:** Persist per-tab network buffers and scan results in `storage.session` (with in-memory fallback and cleanup on tab close or permission revoke), and register `webRequest` listeners synchronously at top level so sleeping MV3 workers wake and capture initial response headers.
- **Modern CSS colors:** Support CSS Color 4 functions (`oklch()`, `oklab()`, `lab()`, `lch()`, and `color()`) in palette extraction and `:root` custom property sampling.
- **Fingerprint accuracy & deep probes:** Remove standalone `PHPSESSID` from Magento (fixing false positives on PHP sites) while matching empty cookie/header existence patterns; cache opt-in deep-probe results per origin during the 5-minute cooldown; replace the broad `shopify-probe` check with Shopify's specific `robots.txt` header.
- **Options, i18n, and Firefox compatibility:** Normalize ignore-list entries to bare hostnames (stripping schemes, credentials, ports, paths, queries, `*.`, and leading `www.`); localize popup status messages and loading labels in English and Swahili; serialize settings patches before `runtime.sendMessage` so Firefox structured cloning succeeds with Vue reactive proxies.
- **Manifest, packaging, and exports:** Update Firefox manifest `strict_min_version` to `140.0` (`142.0` on Android) with `data_collection_permissions: { required: ["none"] }`; remove unused Nuxt `200.html`/`404.html` files from extension builds; ignore `dist` symlinks in `.gitignore`; escape CSV formula prefixes (`=`, `+`, `-`, `@`) and Markdown table pipes (`|`) in exports.

## [0.1.0] - 2026-12-03 (First Release)

### Added

- Cross-browser Manifest V3 extension packages for **Chrome**, **Brave** (Chromium), **Edge**, and **Firefox** (`background.service_worker` on Chromium; `background.scripts` + `browser_specific_settings.gecko` on Firefox).
- Standalone TypeScript detection engine (`@webnaxx/detector`) supporting HTTP headers, cookies, `<meta>` tags, script/stylesheet/XHR URLs, HTML, CSS rules/variables, DOM selectors, main-world JS globals (`window.postMessage`), regex version extraction, confidence aggregation, `implies`, and `excludes`.
- Versioned JSON fingerprint database (`@webnaxx/fingerprints`) with **434 built-in technologies across 28 detection categories** (`Tech Stack`, `Primary Fonts`, `Primary Colors`, `UI Frameworks`, `Analytics`, `CMS`, `Ecommerce`, `Web Servers`, `Reverse Proxies`, `Blogs`, `Page Builders`, `Font Scripts`, `Performance`, `WordPress Plugins`, `Tag Managers`, `Databases`, `PaaS`, `Hosting`, `Security`, `Cookie Compliance`, `CDN`, `Marketing Automation`, `Live Chat`, `Advertising`, `JavaScript Frameworks`, `JavaScript Libraries`, `Programming Languages`, and `Miscellaneous`), Draft-07 JSON Schema validation, and a license-gated community importer.
- Weighted font provenance analyzer (`Google Fonts`, `Adobe Fonts`, `self-hosted`, `system`) and CIELAB ($\Delta E_{76}$) primary color clustering with click-to-copy HEX/RGB/HSL swatches.
- Tight two-column CSS Masonry (`columns-2`) popup displaying all detected categories immediately without click-to-expand, self-hosted `bootstrap-icons` WOFF2 glyph font (`0` network calls), English/Swahili (`en`/`sw`) localization, interactive `/about` overview, and `/options` settings.
- Permission-gated `webRequest` observer (`permissions.contains` + `onAdded` / `onRemoved` for optional `<all_urls>` access), on-demand `activeTab` script injection, SPA route-change detection, toolbar badge counter, and opt-in rate-limited same-origin probes (`/robots.txt`, `/wp-json`).
- Non-underscore asset/chunk prefixes (`assets/`, `c-`, `e-`, `a-`) for full Chromium MV3 compatibility and automated CI checks enforcing ESLint, Prettier, `vue-tsc`, Vitest, fingerprint validation, `web-ext lint`, bundle budgets, and zero-network privacy guarantees.

[0.1.1]: https://github.com/Ibrahist/Webnaxx/compare/v0.1.0...v0.1.1
[0.1.0]: https://github.com/Ibrahist/Webnaxx/releases/tag/v0.1.0
