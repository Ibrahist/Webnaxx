# Webnaxx

[![CI](https://img.shields.io/github/actions/workflow/status/webnaxx/webnaxx/ci.yml?label=CI)](.github/workflows/ci.yml)
[![E2E](https://img.shields.io/badge/E2E-Phase%206-lightgrey)](#roadmap)
[![CodeQL](https://img.shields.io/badge/CodeQL-Phase%206-lightgrey)](#roadmap)
[![License: MIT](https://img.shields.io/badge/License-MIT-FACC15.svg)](LICENSE)

> **Free & open-source cross-browser website technology detector.**  
> Built with Nuxt 3, Vue 3, TypeScript, Pinia, Tailwind CSS, and Manifest V3 — 100% local analysis with zero network calls.

![Webnaxx Logo](apps/extension/assets/icons/logo.svg)

## Features

- **13 Detection Categories** _(Phases 2–4)_: Tech stack summary, primary fonts, primary colors, UI frameworks, analytics, CMS, CDN, marketing automation, advertising, JS frameworks, JS libraries, programming languages, and miscellaneous infrastructure.
- **Cross-Browser MV3**: Single codebase building for **Chrome**, **Brave** (via Chromium build), **Edge**, and **Firefox**.
- **Privacy-First**: Bundled Quicksand WOFF2 fonts (SIL OFL 1.1), zero external requests, strict MV3 CSP (`script-src 'self'`).
- **Accessible Brand Design**: High-contrast dark (default) and light themes using `#0A0A0A` black, `#2563EB` / `#60A5FA` blue, and `#FACC15` yellow ([`docs/DESIGN.md`](docs/DESIGN.md)).

## Architecture & Build Pipeline Choice

To satisfy both **Nuxt 3 (`ssr: false`, `nuxt generate`)** for the extension UI and **Manifest V3** requirements across Chromium and Firefox in one command, Webnaxx uses a **dual-stage Nuxt 3 + Vite build** (`apps/extension/scripts/build-extension.mjs`):

| Approach                                           | Pros                                                                                                                                                                                                                                      | Cons / Trade-offs                                                                                                      | Decision   |
| -------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- | ---------- |
| **WXT**                                            | Great DX & HMR for extension scripts                                                                                                                                                                                                      | Adds another abstraction over Vite; Nuxt 3 static generation + strict inline-script stripping still needs custom hooks | Not chosen |
| **`vite-plugin-web-extension`**                    | Single Vite config for standard HTML pages                                                                                                                                                                                                | Assumes Vite owns HTML entrypoints directly, fighting `nuxt generate` + Nitro static output                            | Not chosen |
| **Nuxt 3 (`nuxt generate`) + Vite (`vite.build`)** | Full Nuxt 3 + Pinia + VueUse + Tailwind UI; deterministic IIFE bundles for MV3 `background`, `content`, and `injected`; automatic MV3 inline-script externalization and relative-path normalization; single `pnpm build:<target>` command | Slightly custom build script (~160 lines)                                                                              | **Chosen** |

## Permissions Rationale

Webnaxx requests the minimum permissions needed for local inspection:

- `activeTab` — Grants temporary access to the active tab only when you click the Webnaxx toolbar icon.
- `scripting` — Allows injecting the content script and main-world probe into the active tab.
- `storage` — Stores UI theme and local user preferences on your device (`browser.storage.local`).
- `webRequest` — Allows observing response headers/cookies locally for server/CDN/language fingerprints.
- `optional_host_permissions: ["<all_urls>"]` — Requested optionally at runtime so passive HTTP header capture is strictly opt-in; DOM/JS/font/color detection works everywhere via `activeTab` without granting broad host permissions.

## Monorepo Layout

```text
apps/extension/        # Nuxt 3 UI, MV3 background/content/injected scripts, manifest & builder
packages/detector/     # Standalone framework-agnostic TypeScript detection engine
packages/fingerprints/ # Versioned JSON fingerprint database & schema (Phase 2)
docs/                  # Design tokens & architecture documentation
scripts/               # Local CI, privacy, bundle budget, and manifest verification scripts
```

## Build & Development Commands

```bash
# Install dependencies
pnpm install

# Start Nuxt UI dev preview
pnpm dev

# Build extension packages
pnpm build:chrome
pnpm build:firefox
pnpm build:edge
pnpm build:all

# Package zipped builds into dist/zips/
pnpm zip

# Quality & verification
pnpm lint
pnpm format:check
pnpm typecheck
pnpm test
pnpm ci:local
```

## Install from Source

1. Run `pnpm install` and `pnpm build:chrome` (or `build:edge` / `build:firefox`).
2. **Chrome / Brave / Edge:** Open `chrome://extensions` (or `edge://extensions`), enable **Developer mode**, click **Load unpacked**, and select `dist/chrome` (or `dist/edge`).
3. **Firefox:** Open `about:debugging#/runtime/this-firefox`, click **Load Temporary Add-on**, and select `dist/firefox/manifest.json`.

## Screenshots

_Popup and Options UI screenshots will be added in Phase 5 once the full detector cards and palettes are complete._

## Roadmap

- **Phase 1 (Complete):** Monorepo scaffolding, Quicksand + black/blue/yellow design system, Nuxt 3 + Vite MV3 build pipeline, minimal popup/options in Chrome/Edge/Brave/Firefox, base `ci.yml`.
- **Phase 2:** Detector core, JSON Schema & category fingerprints, unit tests, CI fingerprint validation.
- **Phase 3:** Content & main-world injected scripts, background `webRequest` header/cookie capture.
- **Phase 4:** Visible font & CIELAB color palette extraction.
- **Phase 5:** Full popup cards, search/export (JSON/CSV/Markdown), options page, English & Swahili i18n.
- **Phase 6:** Playwright E2E tests against local fixtures, performance profiling, CodeQL/security workflow.
- **Phase 7:** Automated GitHub Releases & Chrome/Firefox/Edge store publishing workflows.

## FAQ

**Does Webnaxx send visited URLs anywhere?**  
No. All detection runs locally in your browser with zero external network calls. See [PRIVACY.md](PRIVACY.md).

**Does the Chrome build work in Brave?**  
Yes. Brave is Chromium-based and loads both the `dist/chrome` unpacked directory and Chrome Web Store packages.

## License

- Code: [MIT License](LICENSE)
- Bundled Quicksand Font: SIL Open Font License 1.1 (see [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md))
