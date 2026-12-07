// SPDX-License-Identifier: MIT
import type { ScanResult } from '@webnaxx/detector'

export function sanitizeWebsiteUrl(raw: string): string {
  try {
    const parsed = new URL(raw)
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString()
    }
  } catch {
    // Invalid URL
  }
  return ''
}

function escapeCsvCell(value: string): string {
  const neutralized = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value
  const escaped = neutralized.replace(/"/g, '""')
  if (/[",\n\r]/.test(escaped)) {
    return `"${escaped}"`
  }
  return escaped
}

function escapeMarkdownCell(value: string): string {
  return value.replace(/\|/g, '\\|').replace(/\r?\n/g, ' ')
}

export function formatAsJson(result: ScanResult): string {
  return `${JSON.stringify(result, null, 2)}\n`
}

export function formatAsCsv(result: ScanResult): string {
  const header = ['Name', 'Categories', 'Version', 'Confidence', 'Website', 'Signals']
  const rows = [header.join(',')]

  for (const tech of result.technologies) {
    rows.push(
      [
        escapeCsvCell(tech.name),
        escapeCsvCell(tech.categories.join('; ')),
        escapeCsvCell(tech.version ?? ''),
        escapeCsvCell(String(tech.confidence)),
        escapeCsvCell(tech.website),
        escapeCsvCell(tech.matchedSignals.join('; ')),
      ].join(','),
    )
  }

  return `${rows.join('\n')}\n`
}

export function formatAsMarkdown(result: ScanResult): string {
  const lines: string[] = [
    `# Webnaxx Scan Report`,
    '',
    `- **URL:** ${result.url}`,
    `- **Title:** ${result.title || 'Untitled'}`,
    `- **Scanned:** ${new Date(result.scannedAt).toISOString()}`,
    `- **Technologies:** ${result.technologies.length}`,
    '',
    '## Detected Technologies',
    '',
    '| Name | Categories | Version | Confidence | Website |',
    '| --- | --- | --- | --- | --- |',
  ]

  for (const tech of result.technologies) {
    lines.push(
      `| ${escapeMarkdownCell(tech.name)} | ${escapeMarkdownCell(tech.categories.join(', '))} | ${escapeMarkdownCell(tech.version ?? '—')} | ${tech.confidence}% | ${escapeMarkdownCell(tech.website)} |`,
    )
  }

  if (result.fonts.length > 0) {
    lines.push('', '## Primary Fonts', '')
    for (const font of result.fonts) {
      lines.push(
        `- **${font.family}** (${font.source}) — weights: ${font.weights.join(', ')} (${font.usagePercent}%)`,
      )
    }
  }

  if (result.colors.length > 0) {
    lines.push('', '## Primary Colors', '')
    for (const color of result.colors) {
      lines.push(
        `- \`${color.hex}\` (${color.rgb} / ${color.hsl}) — ${color.role} (${color.percentage}%)`,
      )
    }
  }

  return `${lines.join('\n')}\n`
}

export function formatShareableSummary(result: ScanResult): string {
  const topTechs = result.technologies
    .slice(0, 12)
    .map((t) => (t.version ? `${t.name} ${t.version}` : t.name))
    .join(', ')
  const topFonts = result.fonts
    .map((f) => f.family)
    .slice(0, 3)
    .join(', ')
  const topColors = result.colors
    .map((c) => c.hex)
    .slice(0, 5)
    .join(', ')

  const parts = [`Webnaxx Stack Scan — ${result.url}`]
  parts.push(`Technologies (${result.technologies.length}): ${topTechs || 'None detected'}`)
  if (topFonts) parts.push(`Fonts: ${topFonts}`)
  if (topColors) parts.push(`Colors: ${topColors}`)
  return parts.join('\n')
}
