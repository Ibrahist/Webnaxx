<div align="center">

<img src="apps/extension/assets/icons/logo.svg" alt="Webnaxx Logo" width="96" height="96" />

# Webnaxx

**Free & open-source cross-browser website technology detector.**  
Built with Nuxt 3, Vue 3, TypeScript, Pinia, Tailwind CSS, and Manifest V3 — **100% local analysis with zero network calls by default** (opt-in same-origin deep probes disabled by default).

[![CI](https://github.com/Ibrahist/Webnaxx/actions/workflows/ci.yml/badge.svg)](https://github.com/Ibrahist/Webnaxx/actions/workflows/ci.yml)
[![Release](https://img.shields.io/github/v/release/Ibrahist/Webnaxx?label=Release&color=2563EB)](https://github.com/Ibrahist/Webnaxx/releases)
[![Categories](<https://img.shields.io/badge/Categories-28%20(434%20Signatures)-2563EB.svg>)](#detection-categories)
[![Browsers](https://img.shields.io/badge/Browsers-Chrome%20%7C%20Brave%20%7C%20Edge%20%7C%20Firefox-0A0A0A.svg)](#install-in-all-browsers)
[![License: MIT](https://img.shields.io/badge/License-MIT-FACC15.svg)](LICENSE)

[Features](#-features) •
[Install in All Browsers](#-install-in-all-browsers) •
[Architecture](#-architecture--build-pipeline-choice) •
[Permissions](#-permissions-rationale) •
[Commands](#-development--verification-commands) •
[FAQ](#-faq)

</div>

---

## ✨ Features

| Capability                                            | Details                                                                                                                                                                                                                                 |
| :---------------------------------------------------- | :-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **28 Detection Categories (434 Built-in Signatures)** | Full-stack identification across frameworks, CMS, ecommerce, servers, reverse proxies, hosting, security, cookie compliance, live chat, analytics, fonts, and colors.                                                                   |
| **Multi-Signal Engine**                               | Analyzes HTTP response headers, cookies, `<meta>` tags, loaded script/stylesheet/XHR URLs, HTML, CSS variables, DOM selectors, and main-world JavaScript globals (`window.postMessage`) with transitive `implies` and `excludes` rules. |
| **Cross-Browser MV3**                                 | Single codebase building for **Google Chrome**, **Brave**, **Microsoft Edge**, and **Mozilla Firefox**.                                                                                                                                 |
| **Privacy-First**                                     | Bundled Quicksand WOFF2 fonts (SIL OFL 1.1), zero telemetry, zero remote assets, and strict MV3 CSP (`script-src 'self'`).                                                                                                              |
| **Accessible Brand Design**                           | High-contrast dark (default) and light themes using `#0A0A0A` black, `#2563EB` / `#60A5FA` blue, and `#FACC15` yellow ([`docs/DESIGN.md`](docs/DESIGN.md)).                                                                             |

<a id="detection-categories"></a>

### Detection Categories (28 Categories · 434 Built-in Signatures)

|  #  | Category                  | What It Detects / Examples                                                                       |
| :-: | :------------------------ | :----------------------------------------------------------------------------------------------- |
|  1  | **Tech stack summary**    | High-level overview of detected core web stack                                                   |
|  2  | **Primary fonts**         | Family, weights, and source (`Google Fonts`, `Adobe Fonts`, self-hosted, system)                 |
|  3  | **Primary colors**        | CIELAB-clustered palette in `HEX` / `RGB` / `HSL` with suggested role and click-to-copy          |
|  4  | **UI frameworks**         | Tailwind CSS, Bootstrap, Material UI, Bulma, Ant Design, Chakra UI, etc.                         |
|  5  | **Analytics**             | Google Analytics, GTM, Plausible, Matomo, Hotjar, Mixpanel, PostHog, etc.                        |
|  6  | **CMS**                   | WordPress, Shopify, Drupal, Wix, Webflow, Ghost, WooCommerce, etc.                               |
|  7  | **Ecommerce**             | Shopify, WooCommerce, Magento, BigCommerce, Stripe Checkout, Squarespace Commerce, etc.          |
|  8  | **Blogs**                 | WordPress, Ghost, Medium, Substack, Hugo, Jekyll, Hexo, Blogger, etc.                            |
|  9  | **Page builders**         | Elementor, Divi, Webflow, Wix Studio, Gutenberg, WPBakery, Framer, etc.                          |
| 10  | **Font scripts**          | Google Fonts, Adobe Fonts, Font Awesome, Bootstrap Icons, Bunny Fonts, etc.                      |
| 11  | **CDN**                   | Cloudflare, Fastly, CloudFront, jsDelivr, unpkg, Akamai, Vercel Edge, etc.                       |
| 12  | **Performance**           | Cloudflare Rocket Loader, LiteSpeed Cache, WP Rocket, Partytown, Quicklink, HTTP/3, etc.         |
| 13  | **Marketing automation**  | HubSpot, Mailchimp, Klaviyo, Marketo, Intercom, etc.                                             |
| 14  | **Live chat**             | LiveChat, Tawk.to, Crisp, Intercom, Zendesk, Freshchat, Tidio, Olark, etc.                       |
| 15  | **Advertising**           | Google Ads, Meta Pixel, TikTok Pixel, AdSense, LinkedIn Insight, etc.                            |
| 16  | **Tag managers**          | Google Tag Manager, Adobe Launch, Tealium iQ, Segment, Matomo Tag Manager, etc.                  |
| 17  | **JavaScript frameworks** | React, Vue.js, Nuxt, Next.js, Angular, Svelte, Astro, etc.                                       |
| 18  | **JavaScript libraries**  | jQuery, Lodash, GSAP, Three.js, Axios, Chart.js, D3.js, etc.                                     |
| 19  | **WordPress plugins**     | Yoast SEO, WooCommerce, Elementor, Contact Form 7, Rank Math, WP Rocket, etc.                    |
| 20  | **Programming languages** | PHP, Python, Ruby, Java, .NET, Node.js, Go, Rust, etc.                                           |
| 21  | **Web servers**           | Nginx, Apache HTTP Server, LiteSpeed, Caddy, Microsoft IIS, Envoy, etc.                          |
| 22  | **Reverse proxies**       | Nginx, HAProxy, Traefik, Varnish, Envoy, Kong, Squid, AWS ELB, etc.                              |
| 23  | **Databases**             | PostgreSQL, MySQL, MongoDB, Redis, Supabase, Firebase, PlanetScale, etc.                         |
| 24  | **PaaS**                  | Vercel, Netlify, Heroku, Cloudflare Pages, Render, Railway, Fly.io, etc.                         |
| 25  | **Hosting**               | Hostinger, SiteGround, AWS S3/EC2, Azure App Service, Firebase Hosting, Cloudflare Workers, etc. |
| 26  | **Security**              | Cloudflare Turnstile, reCAPTCHA, hCaptcha, HSTS, Content Security Policy, DataDome, etc.         |
| 27  | **Cookie compliance**     | OneTrust, Cookiebot, CookieYes, Didomi, Complianz, Osano, Usercentrics, etc.                     |
| 28  | **Miscellaneous**         | Laravel, Express, Stripe, PWA, etc.                                                              |

---

## 🌐 Install in All Browsers

You can install Webnaxx either from a **GitHub Release `.zip` package** (fastest for testing) or by **building from source**.

### Option A: Install from GitHub Releases (Recommended for Testing)

1. Go to the [Webnaxx Releases](https://github.com/Ibrahist/Webnaxx/releases) page.
2. Download the archive for your browser:

   | Browser             | Release Archive              | Target Folder     |
   | :------------------ | :--------------------------- | :---------------- |
   | **Chrome / Brave**  | `webnaxx-chrome-v0.1.1.zip`  | `webnaxx-chrome`  |
   | **Microsoft Edge**  | `webnaxx-edge-v0.1.1.zip`    | `webnaxx-edge`    |
   | **Mozilla Firefox** | `webnaxx-firefox-v0.1.1.zip` | `webnaxx-firefox` |

3. Extract the downloaded `.zip` into a permanent folder on your computer (for example, `C:\Extensions\webnaxx-chrome\` or `~/extensions/webnaxx-chrome/`).
4. Load the extracted folder using the browser-specific steps below.

---

### Option B: Build from Source

Prerequisites: **Node.js >= 22** and **pnpm >= 10**.

```bash
git clone https://github.com/Ibrahist/Webnaxx.git
cd Webnaxx
pnpm install
pnpm build:all
```

This generates unpacked extension folders under `dist/`:

- `dist/chrome` (for Google Chrome & Brave)
- `dist/edge` (for Microsoft Edge)
- `dist/firefox` (for Mozilla Firefox)

---

### Browser-by-Browser Loading Guide

#### 1. Google Chrome

1. Open `chrome://extensions` in the address bar.
2. Toggle **Developer mode** ON (top-right corner).
3. Click **Load unpacked**.
4. Select the extracted `webnaxx-chrome` folder (or `dist/chrome` if built from source).
5. Pin **Webnaxx** from the Extensions toolbar puzzle icon, visit any website (`https://...`), and click the Webnaxx icon to scan.

#### 2. Brave Browser

Brave uses the Chromium extension engine and runs the Chrome build natively.

1. Open `brave://extensions` in the address bar.
2. Toggle **Developer mode** ON (top-right corner).
3. Click **Load unpacked**.
4. Select the extracted `webnaxx-chrome` folder (or `dist/chrome`).
5. Click the puzzle icon in Brave's toolbar to pin **Webnaxx**, open any webpage, and click the icon to inspect its stack, fonts, and colors.

#### 3. Microsoft Edge

1. Open `edge://extensions` in the address bar.
2. Toggle **Developer mode** ON (left sidebar or top toggle).
3. Click **Load unpacked**.
4. Select the extracted `webnaxx-edge` folder (or `dist/edge`).
5. Pin **Webnaxx** to the Edge toolbar and click it on any HTTP/HTTPS page to run a local scan.

#### 4. Mozilla Firefox

1. Open `about:debugging#/runtime/this-firefox` in the address bar.
2. Click **Load Temporary Add-on...**.
3. Open the extracted `webnaxx-firefox` folder (or `dist/firefox`) and select **`manifest.json`**.
4. Click the puzzle/extensions icon in Firefox's toolbar, open **Webnaxx**, and test on any HTTP/HTTPS website.

> [!NOTE]
> Temporary add-ons remain active until Firefox restarts. For persistent installation across restarts, use a signed `.xpi` from Firefox Add-ons (AMO) or Firefox Developer Edition / Nightly with `xpinstall.signatures.required` disabled.

---

### Verify Installation

1. Visit any public HTTP/HTTPS site (for example, `https://nuxt.com`, `https://wordpress.org`, or `https://tailwindcss.com`).
2. Click the **Webnaxx** toolbar icon and click **Re-scan** if needed.
3. Confirm that:
   - The toolbar badge updates with the yellow/black count of detected technologies.
   - Detected technologies show confidence scores (`0–100%`) and versions where available.
   - **Primary Fonts** and **Primary Colors** swatches populate (click any swatch to copy its HEX value).
   - Switching **Light / Dark** in the navbar updates the theme immediately.

> [!IMPORTANT]
> **Internal pages note:** Browsers block extensions from injecting scripts into `chrome://`, `brave://`, `edge://`, `about:`, or extension store pages (`chromewebstore.google.com`, `addons.mozilla.org`). Test on normal `http://` or `https://` pages.

---

## 🏗️ Architecture & Build Pipeline Choice

To satisfy both **Nuxt 3 (`ssr: false`, `nuxt generate`)** for the extension UI and **Manifest V3** requirements across Chromium and Firefox in one command, Webnaxx uses a **dual-stage Nuxt 3 + Vite build** (`apps/extension/scripts/build-extension.mjs`):

| Approach                                           | Pros                                                                                                                                                                                                                                      | Cons / Trade-offs                                                                                                      |  Decision  |
| :------------------------------------------------- | :---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :--------------------------------------------------------------------------------------------------------------------- | :--------: |
| **WXT**                                            | Great DX & HMR for extension scripts                                                                                                                                                                                                      | Adds another abstraction over Vite; Nuxt 3 static generation + strict inline-script stripping still needs custom hooks | Not chosen |
| **`vite-plugin-web-extension`**                    | Single Vite config for standard HTML pages                                                                                                                                                                                                | Assumes Vite owns HTML entrypoints directly, fighting `nuxt generate` + Nitro static output                            | Not chosen |
| **Nuxt 3 (`nuxt generate`) + Vite (`vite.build`)** | Full Nuxt 3 + Pinia + VueUse + Tailwind UI; deterministic IIFE bundles for MV3 `background`, `content`, and `injected`; automatic MV3 inline-script externalization and relative-path normalization; single `pnpm build:<target>` command | Slightly custom build script                                                                                           | **Chosen** |

---

## 🔐 Permissions Rationale

Webnaxx requests the minimum permissions needed for local inspection:

| Permission                                  | Purpose                                                                                                                                                                                  |
| :------------------------------------------ | :--------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `activeTab`                                 | Grants temporary access to the active tab only when you click the Webnaxx toolbar icon.                                                                                                  |
| `scripting`                                 | Allows injecting the content script and main-world probe into the active tab.                                                                                                            |
| `storage`                                   | Stores UI theme and local user preferences (`browser.storage.local`) and ephemeral per-tab scan buffers (`browser.storage.session`, cleared on tab close or revoke).                     |
| `webRequest`                                | Allows observing response headers and cookie names only (cookie values are discarded) locally for server/CDN/language fingerprints.                                                      |
| `optional_host_permissions: ["<all_urls>"]` | Requested optionally at runtime so passive HTTP header capture is strictly opt-in; DOM/JS/font/color detection works everywhere via `activeTab` without granting broad host permissions. |

---

## 📁 Monorepo Layout

```text
apps/extension/        # Nuxt 3 UI, MV3 background/content/injected scripts, manifest & builder
packages/detector/     # Standalone framework-agnostic TypeScript detection engine
packages/fingerprints/ # Versioned JSON fingerprint database & schema (434 technologies)
docs/                  # Design tokens & reproducible build documentation
scripts/               # Local CI, privacy, bundle budget, and manifest verification scripts
```

---

## 🛠️ Development & Verification Commands

```bash
# Install dependencies
pnpm install

# Start Nuxt UI web preview (http://localhost:3000)
pnpm dev

# Build extension packages
pnpm build:chrome
pnpm build:firefox
pnpm build:edge
pnpm build:all

# Package zipped builds into dist/zips/
pnpm zip

# Quality & verification
pnpm validate:fingerprints
pnpm lint
pnpm format:check
pnpm typecheck
pnpm test
pnpm ci:local
```

---

## ❓ FAQ

**Does Webnaxx send visited URLs anywhere?**  
No. All detection runs locally in your browser with zero external network calls (zero network calls by default; if you opt in to deep probes in Options, Webnaxx only requests `/robots.txt` and `/wp-json` from the visited site itself with `credentials: 'omit'`). See [PRIVACY.md](PRIVACY.md).

**Does the Chrome build work in Brave?**  
Yes. Brave is Chromium-based and loads both the `dist/chrome` unpacked directory and Chrome Web Store packages.

---

## 📄 License

- Code: [MIT License](LICENSE)
- Bundled Quicksand Font: SIL Open Font License 1.1 (see [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md))
