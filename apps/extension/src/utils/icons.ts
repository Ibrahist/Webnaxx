// SPDX-License-Identifier: MIT
import type { CategoryId } from '@webnaxx/fingerprints'

export const CATEGORY_ICON_CLASS: Record<CategoryId, string> = {
  'tech-stack': 'bi-layers-fill',
  'primary-fonts': 'bi-fonts',
  'primary-colors': 'bi-palette-fill',
  'ui-frameworks': 'bi-grid-1x2-fill',
  analytics: 'bi-bar-chart-line-fill',
  cms: 'bi-file-earmark-richtext-fill',
  ecommerce: 'bi-bag-check-fill',
  'web-servers': 'bi-server',
  blogs: 'bi-journal-text',
  'page-builders': 'bi-columns-gap',
  'font-scripts': 'bi-type',
  performance: 'bi-speedometer',
  'wordpress-plugins': 'bi-plug-fill',
  'tag-managers': 'bi-tags-fill',
  databases: 'bi-database-fill',
  paas: 'bi-cloud-upload-fill',
  hosting: 'bi-hdd-network-fill',
  security: 'bi-shield-check',
  'cookie-compliance': 'bi-cookie',
  cdn: 'bi-cloud-arrow-down-fill',
  'reverse-proxies': 'bi-arrow-left-right',
  'marketing-automation': 'bi-megaphone-fill',
  'live-chat': 'bi-chat-dots-fill',
  advertising: 'bi-badge-ad-fill',
  'javascript-frameworks': 'bi-braces-asterisk',
  'javascript-libraries': 'bi-box-seam-fill',
  'programming-languages': 'bi-terminal-fill',
  miscellaneous: 'bi-cpu-fill',
}

const TECHNOLOGY_ICON_MAP: Array<[RegExp, string]> = [
  [
    /wordpress|woocommerce|yoast|rank math|wpforms|gravity forms|jetpack|wp rocket|wordfence|elementor|wpbakery|beaver builder|divi/i,
    'bi-wordpress',
  ],
  [/bootstrap/i, 'bi-bootstrap-fill'],
  [/google|gtag|adsense|recaptcha/i, 'bi-google'],
  [/microsoft|azure|iis|\.net|fluent|kestrel/i, 'bi-microsoft'],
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
  [/firebase/i, 'bi-fire'],
  [/php|laravel/i, 'bi-filetype-php'],
  [/python|django|gunicorn|uvicorn|pelican/i, 'bi-filetype-py'],
  [/ruby|rails|puma|jekyll/i, 'bi-filetype-rb'],
  [/\bjava\b|tomcat|jetty/i, 'bi-filetype-java'],
  [/typescript|trpc/i, 'bi-filetype-tsx'],
  [/node\.js|express|javascript/i, 'bi-filetype-js'],
  [/tailwind|css|bulma|foundation|semantic|chakra|mantine|primer|carbon/i, 'bi-filetype-css'],
  [
    /shopify|magento|prestashop|bigcommerce|opencart|shopware|ecwid|snipcart|medusa|saleor|gumroad|lemon squeezy|paddle|square online|sylius|zen cart|oscommerce|fastspring/i,
    'bi-bag-check-fill',
  ],
  [
    /supabase|mongodb|planetscale|neon|turso|upstash|redis|postgresql|mysql|sqlite|appwrite|pocketbase|convex|algolia/i,
    'bi-database-fill',
  ],
  [
    /vercel|netlify|heroku|render|fly\.io|railway|digitalocean|cloudways|pantheon|wp engine|kinsta|platform\.sh|koyeb|glitch|deno deploy|hostinger|siteground|bluehost|godaddy|dreamhost|namecheap|ovhcloud|hetzner|linode/i,
    'bi-cloud-upload-fill',
  ],
  [
    /didomi|complianz|cookie notice|borlabs|quantcast choice|axeptio|termly|iubenda|civic cookie|klaro|cookiefirst|cookie information|sourcepoint|ketch|consentmanager/i,
    'bi-cookie',
  ],
  [
    /datadome|human|akamai bot|modsecurity|arkose|onetrust|cookiebot|cookieyes|osano|trustarc|usercentrics|auth0|clerk|hsts|content security policy|turnstile|hcaptcha|akismet|bunkerweb|pomerium|f5 big-ip/i,
    'bi-shield-check',
  ],
  [
    /squid|apache traffic server|kong|yarp|pingora|citrix netscaler|apisix|krakend|tyk|aws elastic load|azure front door|google cloud load/i,
    'bi-arrow-left-right',
  ],
  [
    /tealium|adobe experience|matomo tag|piwik pro|commanders act|ensighten|rudderstack|snowplow|jitsu|zaraz|freshpaint|qubit|signal tag|opentag|observepoint/i,
    'bi-tags-fill',
  ],
  [
    /nitropack|autoptimize|litespeed cache|w3 total cache|partytown|quicklink|instant\.page|lazysizes|speculation|new relic|speedcurve|raygun|varnish|polish/i,
    'bi-speedometer',
  ],
  [
    /openresty|tengine|traefik|haproxy|passenger|lighttpd|cherokee|unit|nginx|apache|litespeed|caddy|envoy/i,
    'bi-server',
  ],
  [
    /blogger|substack|medium|hashnode|hexo|eleventy|typecho|write\.as|bear blog|movable type|tumblr|discourse|micro\.blog/i,
    'bi-journal-text',
  ],
  [
    /bricks|oxygen|brizy|framer|carrd|unbounce|instapage|leadpages|shogun|gempages|pagefly/i,
    'bi-columns-gap',
  ],
  [
    /intercom|drift|crisp|zendesk|livechat|tawk\.to|freshchat|tidio|olark|gorgias|help scout|chatwoot|smartsupp|jivochat|front chat|userlike|pure chat|comm100|liveperson/i,
    'bi-chat-dots-fill',
  ],
  [
    /mailchimp|klaviyo|brevo|convertkit|customer\.io|hubspot|marketo|activecampaign|pardot|braze|drip/i,
    'bi-envelope-fill',
  ],
  [/cloudflare|fastly|akamai|bunnycdn|keycdn|stackpath/i, 'bi-cloud-fill'],
  [/jsdelivr|unpkg|cdnjs/i, 'bi-hdd-network-fill'],
  [/http\/3|pwa|vite|webpack|webassembly/i, 'bi-lightning-charge-fill'],
  [
    /analytics|matomo|plausible|hotjar|mixpanel|amplitude|segment|posthog|fathom|heap|sentry|datadog|logrocket|umami|monsterinsights/i,
    'bi-graph-up-arrow',
  ],
  [/criteo|taboola|outbrain|adroll/i, 'bi-bullseye'],
  [
    /font|typekit|webfont|cloud\.typography|myfonts|boxicon|lucide|heroicons|phosphor|feather|ionicons|inter|jetbrains|quicksand/i,
    'bi-fonts',
  ],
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
