// SPDX-License-Identifier: MIT
import Ajv from 'ajv'
import addFormats from 'ajv-formats'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = dirname(fileURLToPath(import.meta.url))

export const FINGERPRINT_CATEGORIES = [
  'tech-stack',
  'primary-fonts',
  'primary-colors',
  'ui-frameworks',
  'analytics',
  'cms',
  'ecommerce',
  'web-servers',
  'blogs',
  'page-builders',
  'font-scripts',
  'performance',
  'wordpress-plugins',
  'tag-managers',
  'databases',
  'paas',
  'hosting',
  'security',
  'cookie-compliance',
  'cdn',
  'reverse-proxies',
  'marketing-automation',
  'live-chat',
  'advertising',
  'javascript-frameworks',
  'javascript-libraries',
  'programming-languages',
  'miscellaneous',
]

function toArray(value) {
  if (!value) return []
  return Array.isArray(value) ? value : [value]
}

/**
 * Extracts the regex portion and metadata tags from a Webnaxx/Wappalyzer pattern string.
 * Format: `regex\;confidence:80\;version:\1`
 */
export function splitPatternMetadata(rawPattern) {
  const parts = rawPattern.split('\\;')
  const regex = parts[0] ?? ''
  let confidence = 100
  let versionTemplate

  for (const tag of parts.slice(1)) {
    if (tag.startsWith('confidence:')) {
      const parsed = Number(tag.slice('confidence:'.length))
      if (Number.isFinite(parsed)) {
        confidence = Math.max(0, Math.min(100, parsed))
      }
    } else if (tag.startsWith('version:')) {
      versionTemplate = tag.slice('version:'.length)
    }
  }

  return { regex, confidence, versionTemplate }
}

function validateRegex(rawPattern, context, file, issues) {
  const { regex } = splitPatternMetadata(rawPattern)
  if (regex === '') return
  try {
    new RegExp(regex, 'i')
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err)
    issues.push({
      file,
      message: `Invalid regex in ${context}: "${regex}" (${msg})`,
    })
  }
}

function validateTechnologyPatterns(tech, file, issues) {
  for (const [header, patterns] of Object.entries(tech.headers ?? {})) {
    for (const p of toArray(patterns)) {
      validateRegex(p, `${tech.name}.headers["${header}"]`, file, issues)
    }
  }
  for (const [cookie, patterns] of Object.entries(tech.cookies ?? {})) {
    for (const p of toArray(patterns)) {
      validateRegex(p, `${tech.name}.cookies["${cookie}"]`, file, issues)
    }
  }
  for (const [metaKey, patterns] of Object.entries(tech.meta ?? {})) {
    for (const p of toArray(patterns)) {
      validateRegex(p, `${tech.name}.meta["${metaKey}"]`, file, issues)
    }
  }
  for (const p of toArray(tech.scripts)) {
    validateRegex(p, `${tech.name}.scripts`, file, issues)
  }
  for (const p of toArray(tech.html)) {
    validateRegex(p, `${tech.name}.html`, file, issues)
  }
  for (const p of toArray(tech.css)) {
    validateRegex(p, `${tech.name}.css`, file, issues)
  }
  for (const p of toArray(tech.url)) {
    validateRegex(p, `${tech.name}.url`, file, issues)
  }
  for (const [globalPath, pattern] of Object.entries(tech.js ?? {})) {
    validateRegex(pattern, `${tech.name}.js["${globalPath}"]`, file, issues)
  }

  if (tech.dom && !Array.isArray(tech.dom) && typeof tech.dom === 'object') {
    for (const [selector, rule] of Object.entries(tech.dom)) {
      if (rule.text) {
        validateRegex(rule.text, `${tech.name}.dom["${selector}"].text`, file, issues)
      }
      for (const [attr, pattern] of Object.entries(rule.attributes ?? {})) {
        validateRegex(
          pattern,
          `${tech.name}.dom["${selector}"].attributes["${attr}"]`,
          file,
          issues,
        )
      }
      for (const [prop, pattern] of Object.entries(rule.properties ?? {})) {
        validateRegex(
          pattern,
          `${tech.name}.dom["${selector}"].properties["${prop}"]`,
          file,
          issues,
        )
      }
    }
  }
}

export function validateFingerprintDirectory(options = {}) {
  const pkgRoot = resolve(__dirname, '..')
  const dataDir = options.dataDir ?? resolve(pkgRoot, 'data')
  const schemaPath = options.schemaPath ?? resolve(pkgRoot, 'schema/fingerprint.schema.json')
  const minPerCategory = options.minPerCategory ?? 15

  const issues = []
  const countsByCategory = {}
  const seenNames = new Map()
  const allEntries = []

  if (!existsSync(schemaPath)) {
    issues.push({ file: schemaPath, message: 'Missing fingerprint JSON schema file' })
    return { valid: false, fileCount: 0, technologyCount: 0, countsByCategory, issues }
  }
  if (!existsSync(dataDir)) {
    issues.push({ file: dataDir, message: 'Missing fingerprint data directory' })
    return { valid: false, fileCount: 0, technologyCount: 0, countsByCategory, issues }
  }

  const schema = JSON.parse(readFileSync(schemaPath, 'utf-8'))
  const ajv = new Ajv({ allErrors: true, strict: false })
  addFormats(ajv)
  const validateSchema = ajv.compile(schema)

  const files = readdirSync(dataDir)
    .filter((f) => f.endsWith('.json'))
    .sort()

  for (const fileName of files) {
    const fullPath = resolve(dataDir, fileName)
    let parsed
    try {
      parsed = JSON.parse(readFileSync(fullPath, 'utf-8'))
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err)
      issues.push({ file: fileName, message: `Invalid JSON: ${msg}` })
      continue
    }

    const ok = validateSchema(parsed)
    if (!ok) {
      for (const err of validateSchema.errors ?? []) {
        issues.push({
          file: fileName,
          message: `Schema error at ${err.instancePath || '/'}: ${err.message ?? 'invalid'}`,
        })
      }
      if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.technologies)) {
        continue
      }
    }

    const expectedFileName = `${parsed.category}.json`
    if (fileName !== expectedFileName) {
      issues.push({
        file: fileName,
        message: `Category "${parsed.category}" must live in "${expectedFileName}"`,
      })
    }

    countsByCategory[parsed.category] = parsed.technologies.length
    if (parsed.technologies.length < minPerCategory) {
      issues.push({
        file: fileName,
        message: `Category "${parsed.category}" has ${parsed.technologies.length} entries (minimum ${minPerCategory})`,
      })
    }

    for (const tech of parsed.technologies) {
      if (!tech.categories.includes(parsed.category)) {
        issues.push({
          file: fileName,
          message: `Technology "${tech.name}" must include its file category "${parsed.category}"`,
        })
      }

      const key = tech.name.trim().toLowerCase()
      const existingFile = seenNames.get(key)
      if (existingFile) {
        issues.push({
          file: fileName,
          message: `Duplicate technology name "${tech.name}" (already defined in ${existingFile})`,
        })
      } else {
        seenNames.set(key, fileName)
      }

      validateTechnologyPatterns(tech, fileName, issues)
      allEntries.push({ file: fileName, tech })
    }
  }

  for (const category of FINGERPRINT_CATEGORIES) {
    if (!(category in countsByCategory)) {
      issues.push({
        file: `${category}.json`,
        message: `Missing category fingerprint file for "${category}"`,
      })
    }
  }

  for (const { file, tech } of allEntries) {
    for (const rawImplied of toArray(tech.implies)) {
      const targetName = splitPatternMetadata(rawImplied).regex.trim().toLowerCase()
      if (!seenNames.has(targetName)) {
        issues.push({
          file,
          message: `"${tech.name}" implies unknown technology "${rawImplied}"`,
        })
      }
    }
    for (const rawExcluded of toArray(tech.excludes)) {
      const targetName = splitPatternMetadata(rawExcluded).regex.trim().toLowerCase()
      if (!seenNames.has(targetName)) {
        issues.push({
          file,
          message: `"${tech.name}" excludes unknown technology "${rawExcluded}"`,
        })
      }
    }
  }

  return {
    valid: issues.length === 0,
    fileCount: files.length,
    technologyCount: allEntries.length,
    countsByCategory,
    issues,
  }
}
