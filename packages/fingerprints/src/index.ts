// SPDX-License-Identifier: MIT
import advertising from '../data/advertising.json'
import analytics from '../data/analytics.json'
import blogs from '../data/blogs.json'
import cdn from '../data/cdn.json'
import cms from '../data/cms.json'
import cookieCompliance from '../data/cookie-compliance.json'
import databases from '../data/databases.json'
import ecommerce from '../data/ecommerce.json'
import fontScripts from '../data/font-scripts.json'
import hosting from '../data/hosting.json'
import javascriptFrameworks from '../data/javascript-frameworks.json'
import javascriptLibraries from '../data/javascript-libraries.json'
import liveChat from '../data/live-chat.json'
import marketingAutomation from '../data/marketing-automation.json'
import miscellaneous from '../data/miscellaneous.json'
import paas from '../data/paas.json'
import pageBuilders from '../data/page-builders.json'
import performance from '../data/performance.json'
import primaryColors from '../data/primary-colors.json'
import primaryFonts from '../data/primary-fonts.json'
import programmingLanguages from '../data/programming-languages.json'
import reverseProxies from '../data/reverse-proxies.json'
import security from '../data/security.json'
import tagManagers from '../data/tag-managers.json'
import techStack from '../data/tech-stack.json'
import uiFrameworks from '../data/ui-frameworks.json'
import webServers from '../data/web-servers.json'
import wordpressPlugins from '../data/wordpress-plugins.json'
import type { CategoryFingerprintFile, TechnologyFingerprint } from './types.js'

export * from './types.js'

export const CATEGORY_FINGERPRINT_FILES: CategoryFingerprintFile[] = [
  techStack as unknown as CategoryFingerprintFile,
  primaryFonts as unknown as CategoryFingerprintFile,
  primaryColors as unknown as CategoryFingerprintFile,
  uiFrameworks as unknown as CategoryFingerprintFile,
  analytics as unknown as CategoryFingerprintFile,
  cms as unknown as CategoryFingerprintFile,
  ecommerce as unknown as CategoryFingerprintFile,
  webServers as unknown as CategoryFingerprintFile,
  blogs as unknown as CategoryFingerprintFile,
  pageBuilders as unknown as CategoryFingerprintFile,
  fontScripts as unknown as CategoryFingerprintFile,
  performance as unknown as CategoryFingerprintFile,
  wordpressPlugins as unknown as CategoryFingerprintFile,
  tagManagers as unknown as CategoryFingerprintFile,
  databases as unknown as CategoryFingerprintFile,
  paas as unknown as CategoryFingerprintFile,
  hosting as unknown as CategoryFingerprintFile,
  security as unknown as CategoryFingerprintFile,
  cookieCompliance as unknown as CategoryFingerprintFile,
  cdn as unknown as CategoryFingerprintFile,
  reverseProxies as unknown as CategoryFingerprintFile,
  marketingAutomation as unknown as CategoryFingerprintFile,
  liveChat as unknown as CategoryFingerprintFile,
  advertising as unknown as CategoryFingerprintFile,
  javascriptFrameworks as unknown as CategoryFingerprintFile,
  javascriptLibraries as unknown as CategoryFingerprintFile,
  programmingLanguages as unknown as CategoryFingerprintFile,
  miscellaneous as unknown as CategoryFingerprintFile,
]

/**
 * Returns a flattened list of all bundled technology fingerprints.
 * Optionally merges custom user fingerprints (overriding by case-insensitive name).
 */
export function getFingerprints(custom: TechnologyFingerprint[] = []): TechnologyFingerprint[] {
  const byName = new Map<string, TechnologyFingerprint>()

  for (const file of CATEGORY_FINGERPRINT_FILES) {
    for (const tech of file.technologies) {
      byName.set(tech.name.trim().toLowerCase(), tech)
    }
  }

  for (const tech of custom) {
    byName.set(tech.name.trim().toLowerCase(), tech)
  }

  return [...byName.values()]
}
