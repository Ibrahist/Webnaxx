# Privacy Policy

Webnaxx is built with a strict **zero-network, local-only** privacy architecture.

## What Webnaxx Does Not Collect

- **Zero telemetry or analytics:** Webnaxx never sends usage metrics, crash reports, or page URLs to any external server.
- **Zero remote assets:** All UI fonts (Quicksand WOFF2), icons, stylesheets, and fingerprint databases are bundled locally inside the extension package.
- **Zero remote code execution:** Strict Manifest V3 CSP (`script-src 'self'; object-src 'self';`) forbids `eval()`, `new Function()`, and external scripts.

## Local Storage

Webnaxx uses `browser.storage.local` strictly on your device to remember preferences such as:

- Selected UI theme (`dark` or `light`)
- Per-site ignore rules, category toggles, and opt-in deep probe settings (added in later phases)

## Permissions Explained

| Permission                                 | Purpose                                                                            | Scope                                |
| ------------------------------------------ | ---------------------------------------------------------------------------------- | ------------------------------------ |
| `activeTab`                                | Inspect the active website only when you open Webnaxx                              | Temporary, user-initiated            |
| `scripting`                                | Inject the content and main-world global reader on the active tab                  | Active tab only                      |
| `storage`                                  | Save your local theme and extension settings                                       | Local device only                    |
| `webRequest`                               | Observe HTTP response headers and cookie names locally when host access is granted | Local memory only                    |
| `<all_urls>` (`optional_host_permissions`) | Opt-in host access required by MV3 to capture response headers during page loads   | Disabled by default; user-controlled |
