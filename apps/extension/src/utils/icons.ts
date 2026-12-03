// SPDX-License-Identifier: MIT
import type { CategoryId } from '@webnaxx/fingerprints'

export const CATEGORY_ICON_CLASS: Record<CategoryId, string> = {
  'tech-stack': 'bi-layers-fill',
  'primary-fonts': 'bi-fonts',
  'primary-colors': 'bi-palette-fill',
  'ui-frameworks': 'bi-grid-1x2-fill',
  analytics: 'bi-bar-chart-line-fill',
  cms: 'bi-file-earmark-richtext-fill',
  cdn: 'bi-cloud-arrow-down-fill',
  'marketing-automation': 'bi-megaphone-fill',
  advertising: 'bi-badge-ad-fill',
  'javascript-frameworks': 'bi-braces-asterisk',
  'javascript-libraries': 'bi-box-seam-fill',
  'programming-languages': 'bi-terminal-fill',
  miscellaneous: 'bi-cpu-fill',
}

const TECHNOLOGY_ICON_MAP: Array<[RegExp, string]> = [
  [/wordpress|woocommerce/i, 'bi-wordpress'],
  [/bootstrap/i, 'bi-bootstrap-fill'],
  [/google|gtag|adsense|recaptcha/i, 'bi-google'],
  [/microsoft|azure|iis|\.net|fluent/i, 'bi-microsoft'],
  [/meta pixel/i, 'bi-meta'],
  [/tiktok/i, 'bi-tiktok'],
  [/linkedin/i, 'bi-linkedin'],
  [/\bx pixel\b/i, 'bi-twitter-x'],
  [/pinterest/i, 'bi-pinterest'],
  [/reddit/i, 'bi-reddit'],
  [/snapchat/i, 'bi-snapchat'],
  [/amazon|aws|cloudfront/i, 'bi-amazon'],
  [/stripe/i, 'bi-stripe'],
  [/paypal/i, 'bi-paypal'],
  [/github/i, 'bi-github'],
  [/php|laravel/i, 'bi-filetype-php'],
  [/python|django/i, 'bi-filetype-py'],
  [/ruby|rails/i, 'bi-filetype-rb'],
  [/\bjava\b/i, 'bi-filetype-java'],
  [/typescript|trpc/i, 'bi-filetype-tsx'],
  [/node\.js|express|javascript/i, 'bi-filetype-js'],
  [/tailwind|css|bulma|foundation|semantic|chakra|mantine|primer|carbon/i, 'bi-filetype-css'],
  [/shopify|magento|prestashop/i, 'bi-shop'],
  [/intercom|drift|crisp|zendesk/i, 'bi-chat-dots-fill'],
  [
    /mailchimp|klaviyo|brevo|convertkit|customer\.io|hubspot|marketo|activecampaign|pardot|braze|drip/i,
    'bi-envelope-fill',
  ],
  [/hsts|content security policy|turnstile|hcaptcha|imperva|sucuri/i, 'bi-shield-lock-fill'],
  [/cloudflare|fastly|akamai|bunnycdn|keycdn|stackpath|netlify|vercel/i, 'bi-cloud-fill'],
  [/jsdelivr|unpkg|cdnjs/i, 'bi-hdd-network-fill'],
  [/http\/3|pwa|vite|webpack|webassembly/i, 'bi-lightning-charge-fill'],
  [/nginx|apache|litespeed|caddy|envoy/i, 'bi-hdd-network-fill'],
  [
    /analytics|matomo|plausible|hotjar|mixpanel|amplitude|segment|posthog|fathom|heap|sentry|datadog|logrocket|umami/i,
    'bi-graph-up-arrow',
  ],
  [/criteo|taboola|outbrain|adroll/i, 'bi-bullseye'],
  [/font|lucide|heroicons|phosphor|feather|ionicons|inter|jetbrains|quicksand/i, 'bi-fonts'],
  [/color|oklch|radix colors|catppuccin|dracula|nord|open color/i, 'bi-palette-fill'],
  [
    /react|vue|nuxt|next\.js|angular|svelte|astro|remix|solid|qwik|gatsby|ember|alpine|preact|backbone/i,
    'bi-code-slash',
  ],
  [
    /jquery|lodash|gsap|three|axios|chart|d3|moment|day\.js|socket|rxjs|swiper|anime|prism|highlight|lottie/i,
    'bi-puzzle-fill',
  ],
  [/graphql/i, 'bi-diagram-3-fill'],
]

export function getCategoryIconClass(categoryId: CategoryId): string {
  return CATEGORY_ICON_CLASS[categoryId] ?? 'bi-cpu-fill'
}

export function getTechnologyIconClass(name: string, categories: CategoryId[] = []): string {
  for (const [pattern, iconClass] of TECHNOLOGY_ICON_MAP) {
    if (pattern.test(name)) {
      return iconClass
    }
  }
  const primaryCategory = categories[0]
  if (primaryCategory) {
    return getCategoryIconClass(primaryCategory)
  }
  return 'bi-code-square'
}
