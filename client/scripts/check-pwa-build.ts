/**
 * Asserts the PWA properties of a production build that are invisible in a browser tab and
 * only fail on a real install: precached fonts, the skipWaiting/clientsClaim pair, and a
 * manifest whose icons actually exist. Run after `bun run build`.
 *
 * The brand assertions below exist because "the icon file is present" was the only thing this
 * script used to check, and every icon defect the project actually shipped passed that check: a
 * white ground from an unexamined generator default, a mark using half the area its safe zone
 * allowed, and three different dark hexes for one ground. Presence is not correctness.
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import sharp from 'sharp'
import { MARK, GROUND, SAFE_RADIUS, maxInkRadius } from './brand.ts'
import { inlineScriptHashes } from './securityHeaders.ts'

const dist = join(import.meta.dirname, '..', 'dist')
const failures: string[] = []

function check(condition: boolean, message: string): void {
  if (!condition) failures.push(message)
}

for (const file of ['index.html', 'sw.js', 'manifest.webmanifest']) {
  check(existsSync(join(dist, file)), `dist/${file} is missing — did \`bun run build\` run?`)
}

if (failures.length === 0) {
  const sw = readFileSync(join(dist, 'sw.js'), 'utf8')
  const precached = [...sw.matchAll(/url:"([^"]+)"/g)].map((match) => match[1])

  check(sw.includes('skipWaiting'), 'sw.js has no skipWaiting() — installed clients will park in `waiting` forever')
  check(sw.includes('clientsClaim'), 'sw.js has no clientsClaim() — a new worker will not take over open pages')

  check(precached.length > 0, 'sw.js precaches nothing — the workbox precache manifest is empty')
  check(
    precached.some((url) => url.endsWith('.woff2')),
    'no .woff2 in the precache — vite.config.ts workbox.globPatterns must include woff2 or the app loses its lettering offline',
  )
  for (const required of ['index.html', 'manifest.webmanifest']) {
    check(precached.includes(required), `${required} is not precached — the app will not start offline`)
  }
  for (const url of precached) {
    check(existsSync(join(dist, url)), `precached ${url} does not exist in dist/`)
  }

  /*
   * The other direction, and it is the one code splitting made load-bearing. Every route but the
   * Log page is its own chunk now, so a chunk the precache misses is not a slower first paint —
   * it is a route that throws when tapped in a basement, and nothing else in the build fails.
   * Only `.js` and `.css`: a `--sourcemap` build also emits `.map` files, which are debugging
   * artefacts and have no business in an offline cache.
   */
  const shippedCode = readdirSync(join(dist, 'assets')).filter((file) => /\.(js|css)$/.test(file))
  for (const file of shippedCode) {
    check(
      precached.includes(`assets/${file}`),
      `assets/${file} is not precached — a split chunk outside workbox.globPatterns is a route that fails offline`,
    )
  }

  /*
   * Locale catalogs are `.ts` so they compile into `assets/*.js` and are precached by the checks
   * above. One "tidied" into JSON falls outside `workbox.globPatterns` and is silently left out,
   * which breaks Spanish offline — the same trap the exercise drawings avoid via `?raw`.
   */
  for (const file of readdirSync(dist)) {
    if (!file.endsWith('.json')) continue
    // `_routes.json` is Cloudflare's, read once at deploy time to decide which paths reach the
    // Pages Function. The client never fetches it, so precaching it would cache deploy config.
    if (file === '_routes.json') continue
    check(
      precached.includes(file),
      `${file} is in dist/ but not precached — a locale catalog emitted as .json falls outside workbox.globPatterns and would break Spanish offline`,
    )
  }

  /* A bundler change that inlined the Spanish catalog into the entry, or a tree-shake that
   * dropped it, both produce a build that looks fine and is wrong. */
  check(
    shippedCode.some((file) => /^es-[\w-]+\.js$/.test(file)),
    'no es-*.js chunk in dist/assets — the Spanish catalog must stay a separate dynamic import, not be folded into the entry',
  )

  const manifest = JSON.parse(readFileSync(join(dist, 'manifest.webmanifest'), 'utf8'))
  check(typeof manifest.name === 'string' && manifest.name.length > 0, 'manifest has no name')
  check(manifest.lang === 'en', `manifest lang is ${JSON.stringify(manifest.lang)}, expected "en" — see vite.config.ts`)
  check(manifest.start_url === '/', `manifest start_url is ${JSON.stringify(manifest.start_url)}, expected "/"`)
  check(manifest.display === 'standalone', `manifest display is ${JSON.stringify(manifest.display)}, expected "standalone"`)
  check(Array.isArray(manifest.icons) && manifest.icons.length > 0, 'manifest declares no icons — the install prompt needs at least one')
  for (const icon of manifest.icons ?? []) {
    check(existsSync(join(dist, icon.src)), `manifest icon ${icon.src} does not exist in dist/ — run \`bun run generate-brand-assets\``)
  }
  check(
    (manifest.icons ?? []).some((icon: { purpose?: string }) => icon.purpose === 'maskable'),
    'manifest has no maskable icon — Android will letterbox the launcher icon',
  )
  check(
    (manifest.icons ?? []).some((icon: { purpose?: string }) => icon.purpose === 'monochrome'),
    'manifest has no monochrome icon — Android 13+ themed icons cannot tint the app and it renders as the one untinted tile on the home screen',
  )

  // One ground, spelled the same in all four places it is written by hand.
  const html = readFileSync(join(dist, 'index.html'), 'utf8')
  check(
    manifest.theme_color === GROUND,
    `manifest theme_color is ${JSON.stringify(manifest.theme_color)}, expected ${GROUND} (--neutral-1000)`,
  )
  check(
    manifest.background_color === GROUND,
    `manifest background_color is ${JSON.stringify(manifest.background_color)}, expected ${GROUND} — a background_color that disagrees paints a tonal step between the splash and the first frame`,
  )
  check(
    html.includes('lang="en"'),
    'index.html has no lang="en" — it is the pre-JS floor that localeStore rewrites once the catalog is in hand',
  )
  check(
    html.includes(`content="${GROUND}" media="(prefers-color-scheme: dark)"`),
    `index.html has no dark <meta name="theme-color"> of ${GROUND} — the status bar sits one pixel above the header for the whole session`,
  )

  /*
   * The boot floor. `#root` empty is this app's silent failure — a painted ground, the two rules
   * of `#root`'s border, and nothing else — so `index.html` carries a message behind a timer that
   * `main.tsx` clears once React commits. Both halves are asserted because losing either is
   * invisible in the direction that matters: drop the markup and a failed launch is blank again,
   * drop the `clearTimeout` and every healthy launch accuses itself ten seconds in.
   */
  check(
    html.includes('id="boot-failure"') && html.includes('__bootTimer'),
    'index.html has no boot-failure fallback or no __bootTimer — a launch that never reaches React renders as an empty #root with no message',
  )
  const entry = precached.find((url) => /^assets\/index-[^/]+\.js$/.test(url))
  check(
    entry !== undefined && readFileSync(join(dist, entry), 'utf8').includes('__bootTimer'),
    'the entry chunk never clears __bootTimer — the boot-failure message would fire on every healthy launch',
  )

  /*
   * The CSP is what stands between an injected script and the sync token in localStorage. A hash
   * that no longer matches the inline boot script is the quiet failure: the policy blocks it, and
   * the one recovery path for a launch that never reaches React stops working.
   */
  const headersPath = join(dist, '_headers')
  check(existsSync(headersPath), 'dist/_headers is missing — the build serves the app with no Content-Security-Policy')
  if (existsSync(headersPath)) {
    const headers = readFileSync(headersPath, 'utf8')
    const csp = headers.match(/^ {2}Content-Security-Policy: (.+)$/m)?.[1] ?? ''
    check(csp !== '', 'dist/_headers has no Content-Security-Policy')
    check(csp.includes("frame-ancestors 'none'"), "the CSP has no frame-ancestors 'none'")
    check(!/script-src[^;]*'unsafe-inline'/.test(csp), "the CSP allows 'unsafe-inline' scripts, which is the attack it exists to stop")
    for (const hash of inlineScriptHashes(html)) {
      check(csp.includes(hash), `the CSP does not allow index.html's inline script (${hash}) — the boot-failure fallback would be blocked`)
    }
  }

  // The one-illuminant rule, checked rather than described: every neutral must hold R >= B.
  for (const [source, text] of [
    ['dist/index.html', html],
    ['dist/manifest.webmanifest', JSON.stringify(manifest)],
  ] as const) {
    for (const hex of new Set([...text.matchAll(/#([0-9a-fA-F]{6})\b/g)].map((m) => m[1].toLowerCase()))) {
      const r = parseInt(hex.slice(0, 2), 16)
      const g = parseInt(hex.slice(2, 4), 16)
      const b = parseInt(hex.slice(4, 6), 16)
      const neutral = Math.max(r, g, b) - Math.min(r, g, b) < 24
      check(!neutral || r >= b, `${source} carries #${hex}, a cool neutral (R ${r} < B ${b}) — every step of the ramp holds R >= B`)
    }
  }

  // The maskable contract is a circle, and a bounding box cannot see it: a mark whose box measures
  // a comfortable 79% still has its corners out at radius 286 on a 512 canvas.
  const radius = maxInkRadius(MARK)
  check(
    radius <= SAFE_RADIUS,
    `brand mark ink radius is ${radius.toFixed(2)}, over the ${SAFE_RADIUS} maskable safe radius — an OEM circular mask would clip it`,
  )

  for (const name of ['maskable-icon-512x512.png', 'apple-touch-icon-180x180.png', 'pwa-512x512.png']) {
    const file = join(dist, name)
    if (!existsSync(file)) continue
    const image = sharp(file)
    const meta = await image.metadata()
    check(!meta.hasAlpha, `${name} has an alpha channel — an opaque icon must be flat, or the platform composites it on a ground you did not choose`)
    const { data } = await image.raw().toBuffer({ resolveWithObject: true })
    const corner = `#${[data[0], data[1], data[2]].map((v) => v.toString(16).padStart(2, '0')).join('')}`
    check(
      corner === GROUND,
      `${name} has a ${corner} ground, expected ${GROUND} — this is where a generator default silently became the brand`,
    )
  }
}

if (failures.length > 0) {
  console.error(`PWA build check failed (${failures.length}):`)
  for (const failure of failures) console.error(`  ✗ ${failure}`)
  process.exit(1)
}

console.log('PWA build check passed')
