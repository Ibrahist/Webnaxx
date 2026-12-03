# Changelog

All notable changes to **Webnaxx** are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [0.1.0] - 2026-12-03 (First Release)

### Added

- Cross-browser Manifest V3 extension packages for **Chrome**, **Brave** (Chromium), **Edge**, and **Firefox** (`background.service_worker` on Chromium; `background.scripts` + `browser_specific_settings.gecko` on Firefox).
- Standalone TypeScript detection engine (`@webnaxx/detector`) supporting HTTP headers, cookies, `<meta>` tags, script/stylesheet/XHR URLs, HTML, CSS rules/variables, DOM selectors, main-world JS globals (`window.postMessage`), regex version extraction, confidence aggregation, `implies`, and `excludes`.
- Versioned JSON fingerprint database (`@webnaxx/fingerprints`) with **434 built-in technologies across 28 detection categories** (`Tech Stack`, `Primary Fonts`, `Primary Colors`, `UI Frameworks`, `Analytics`, `CMS`, `Ecommerce`, `Web Servers`, `Reverse Proxies`, `Blogs`, `Page Builders`, `Font Scripts`, `Performance`, `WordPress Plugins`, `Tag Managers`, `Databases`, `PaaS`, `Hosting`, `Security`, `Cookie Compliance`, `CDN`, `Marketing Automation`, `Live Chat`, `Advertising`, `JavaScript Frameworks`, `JavaScript Libraries`, `Programming Languages`, and `Miscellaneous`), Draft-07 JSON Schema validation, and a license-gated community importer.
- Weighted font provenance analyzer (`Google Fonts`, `Adobe Fonts`, `self-hosted`, `system`) and CIELAB ($\Delta E_{76}$) primary color clustering with click-to-copy HEX/RGB/HSL swatches.
- Tight two-column CSS Masonry (`columns-2`) popup displaying all detected categories immediately without click-to-expand, self-hosted `bootstrap-icons` WOFF2 glyph font (`0` network calls), English/Swahili (`en`/`sw`) localization, interactive `/about` overview, and `/options` settings.
- Permission-gated `webRequest` observer (`permissions.contains` + `onAdded` / `onRemoved` for optional `<all_urls>` access), on-demand `activeTab` script injection, SPA route-change detection, toolbar badge counter, and opt-in rate-limited same-origin probes (`/robots.txt`, `/wp-json`).
- Non-underscore asset/chunk prefixes (`assets/`, `c-`, `e-`, `a-`) for full Chromium MV3 compatibility and automated CI checks enforcing ESLint, Prettier, `vue-tsc`, Vitest, fingerprint validation, `web-ext lint`, bundle budgets, and zero-network privacy guarantees.

[0.1.0]: https://github.com/Ibrahist/Webnaxx/releases/tag/v0.1.0
