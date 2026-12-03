# Reproducible Build Instructions

These instructions describe how to reproduce the exact Chrome, Brave, Edge, and Firefox Webnaxx extension packages from source (including for Firefox Add-ons / AMO source-code review).

## Build Environment

- **Operating System:** Linux (`ubuntu-latest`), macOS, or Windows
- **Node.js:** `v22.x` (LTS)
- **Package Manager:** `pnpm@12.15.0` (via Corepack or `pnpm/action-setup`)

## Steps to Reproduce

1. Unpack the source archive (`webnaxx-source-v<version>.zip`) or check out the release tag:

```bash
git clone https://github.com/Ibrahist/Webnaxx.git
cd Webnaxx
git checkout v0.1.2
```

2. Install exact locked dependencies:

```bash
pnpm install --frozen-lockfile
```

3. Run verification checks:

```bash
pnpm lint
pnpm format:check
pnpm typecheck
pnpm validate:fingerprints
pnpm test:coverage
```

4. Generate browser extension bundles and deterministic `.zip` archives:

```bash
pnpm --filter @webnaxx/extension exec node scripts/build-extension.mjs --all --zip
pnpm check:manifest
pnpm check:budget
pnpm check:privacy
```

5. Resulting artifacts:
   - `dist/chrome/` & `dist/zips/webnaxx-chrome-v0.1.2.zip`
   - `dist/edge/` & `dist/zips/webnaxx-edge-v0.1.2.zip`
   - `dist/firefox/` & `dist/zips/webnaxx-firefox-v0.1.2.zip`
