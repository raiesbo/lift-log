import { createHash } from 'node:crypto'

/**
 * The response headers every host serves the app with: Cloudflare Pages reads them from `dist/_headers`,
 * and the Docker image turns that same file into nginx `add_header` lines, so there is one list.
 *
 * The CSP is what keeps an injected script from reading the sync token out of `localStorage`. It is
 * computed per build because two of its inputs are only known then: the API origin, baked in as
 * `VITE_API_URL`, and the hash of `index.html`'s inline boot script, which has to stay inline — it is the
 * recovery path for a launch where no other script arrived.
 */

/** Google Identity Services, as its own CSP guidance lists it. Only allowed in a build that can sign in. */
const GSI = {
  script: 'https://accounts.google.com/gsi/client',
  style: 'https://accounts.google.com/gsi/style',
  frame: 'https://accounts.google.com/gsi/',
  connect: 'https://accounts.google.com/gsi/',
}

export interface BuildInputs {
  /** The built `index.html`, exactly as it will be served. */
  html: string
  apiUrl: string
  googleClientId: string
}

export function inlineScriptHashes(html: string): string[] {
  return [...html.matchAll(/<script\b(?![^>]*\bsrc\s*=)[^>]*>([\s\S]*?)<\/script>/gi)].map(
    ([, body]) => `'sha256-${createHash('sha256').update(body, 'utf8').digest('base64')}'`,
  )
}

/** A relative or unreadable URL is served from this origin, which `'self'` already covers. */
function originOf(url: string): string[] {
  try {
    return [new URL(url).origin]
  } catch {
    return []
  }
}

export function contentSecurityPolicy({ html, apiUrl, googleClientId }: BuildInputs): string {
  const api = apiUrl.trim().replace(/\/+$/, '')
  // The same condition as `syncConfigured()` in src/lib/api.ts: without both there is no account UI.
  const canSync = api !== '' && googleClientId.trim() !== ''

  const directives: [string, ...string[]][] = [
    ['default-src', "'self'"],
    ['script-src', "'self'", ...inlineScriptHashes(html), ...(canSync ? [GSI.script] : [])],
    // Inline styles stay allowed: the boot fallback carries its own because the stylesheet may be what
    // failed, and Google's button injects some. A style cannot read storage or make requests the
    // directives below don't already permit.
    ['style-src', "'self'", "'unsafe-inline'", ...(canSync ? [GSI.style] : [])],
    ['img-src', "'self'", 'data:', 'blob:'],
    ['font-src', "'self'", 'data:'],
    ['connect-src', "'self'", ...(canSync ? [...originOf(api), GSI.connect] : [])],
    ['frame-src', ...(canSync ? [GSI.frame] : ["'none'"])],
    ['worker-src', "'self'"],
    ['manifest-src', "'self'"],
    ['object-src', "'none'"],
    ['base-uri', "'none'"],
    ['form-action', "'self'"],
    ['frame-ancestors', "'none'"],
  ]
  return directives.map((directive) => [...new Set(directive)].join(' ')).join('; ')
}

export function securityHeaders(inputs: BuildInputs): Record<string, string> {
  return {
    'Content-Security-Policy': contentSecurityPolicy(inputs),
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    // Ignored over plain HTTP, so it is harmless on the local nginx. No includeSubDomains: the app
    // does not own the rest of whatever domain it is deployed under.
    'Strict-Transport-Security': 'max-age=31536000',
    // Google's sign-in button opens a popup that has to be able to report back to this window.
    'Cross-Origin-Opener-Policy': 'same-origin-allow-popups',
    // Screen wake lock is deliberately absent: the rest timer keeps the screen on with it.
    'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=(), usb=()',
  }
}

/** Cloudflare Pages' `_headers` format: one rule for every path. Each line must stay under 2,000 characters. */
export function headersFile(headers: Record<string, string>): string {
  const lines = Object.entries(headers).map(([name, value]) => `  ${name}: ${value}`)
  for (const line of lines) {
    if (line.length >= 2000) throw new Error(`_headers line is ${line.length} characters, over Cloudflare's 2,000 limit`)
  }
  return ['/*', ...lines, ''].join('\n')
}
