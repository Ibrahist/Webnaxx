// SPDX-License-Identifier: MIT
import { Resvg } from '@resvg/resvg-js'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const svgPath = resolve(__dirname, '../assets/icons/logo.svg')
const outDir = resolve(__dirname, '../public/icons')

const sizes = [16, 32, 48, 128]
const svg = readFileSync(svgPath, 'utf-8')

mkdirSync(outDir, { recursive: true })

for (const size of sizes) {
  const resvg = new Resvg(svg, {
    fitTo: {
      mode: 'width',
      value: size,
    },
  })
  const pngData = resvg.render()
  const pngBuffer = pngData.asPng()
  const outPath = resolve(outDir, `icon-${size}.png`)
  writeFileSync(outPath, pngBuffer)
  console.log(`Generated ${outPath} (${pngBuffer.byteLength} bytes)`)
}
