# Webnaxx Design System

> **Note:** This document defines the **Webnaxx extension UI brand palette** and typography. It is separate from the _Primary Colors_ detection feature, which inspects the color palette of scanned websites.

## Brand Identity

Webnaxx pairs soft, friendly rounded geometry with high-contrast black, blue, and yellow surfaces to feel approachable yet technical.

### Typography

- **Primary Font:** `Quicksand` (weights `400`, `500`, `600`, `700`), bundled locally as self-hosted `.woff2` files under `apps/extension/assets/fonts/` (SIL OFL 1.1). Zero external font requests are ever made.
- **Fallback Stack:** `'Quicksand', system-ui, -apple-system, 'Segoe UI', sans-serif`
- **Monospace Stack (version numbers & code snippets only):** `ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, 'Liberation Mono', 'Courier New', monospace`

## Color Tokens

Defined in `apps/extension/assets/css/tokens.css` and mapped into Tailwind (`wnx.*`) in `apps/extension/tailwind.config.ts`:

| Token                | Hex       | Purpose                                                   |
| -------------------- | --------- | --------------------------------------------------------- |
| `--wnx-black`        | `#0A0A0A` | Dark theme base background & text on yellow/white         |
| `--wnx-surface-1`    | `#141414` | Dark theme card surface                                   |
| `--wnx-surface-2`    | `#1F1F1F` | Dark theme elevated surface / interactive hover           |
| `--wnx-blue`         | `#2563EB` | Primary button fill, light-mode links & active states     |
| `--wnx-blue-hover`   | `#1D4ED8` | Primary button hover state                                |
| `--wnx-blue-light`   | `#60A5FA` | Links & interactive text on dark backgrounds              |
| `--wnx-yellow`       | `#FACC15` | Badges, highlights, confidence indicators, beacon accents |
| `--wnx-yellow-hover` | `#EAB308` | Accent hover/pressed fill                                 |
| `--wnx-white`        | `#FFFFFF` | Light theme base background & text on dark/blue           |
| `--wnx-neutral-100`  | `#F5F5F5` | Light theme card surface                                  |

## WCAG AA Contrast Rules

1. **Never place yellow text on white** (`#FACC15` on `#FFFFFF` fails contrast).
2. **Never place dark blue text on black** (`#2563EB` on `#0A0A0A` fails AA for normal text).
3. **Yellow surfaces always use black text** (`#0A0A0A` on `#FACC15` achieves ~14.7:1).
4. **Dark surfaces use white or light-blue text** (`#FFFFFF` on `#0A0A0A` ~19.6:1; `#60A5FA` on `#0A0A0A` ~7.5:1; `#60A5FA` on `#1F1F1F` ~6.3:1).
5. **Primary blue buttons always use white text** (`#FFFFFF` on `#2563EB` ~5.17:1).

## Shape, Spacing & Elevation

- **Corner Radii:** `0.5rem` (badges/inputs), `0.75rem` (buttons/cards), `1rem` (containers), `9999px` (pills).
- **Icons:** Generated from `apps/extension/assets/icons/logo.svg` into `16px`, `32px`, `48px`, and `128px` PNGs.
