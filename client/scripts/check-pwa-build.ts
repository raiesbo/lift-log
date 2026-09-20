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
import { MARK, MAT, SAFE_RADIUS, maxInkRadius } from './brand.ts'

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
   * Locale catalogs are `.ts` modules so they compile into `assets/*.js` and are precached by the
   * two checks above. A catalog "tidied" into JSON — dropped in `public/`, or emitted as a data
   * file — falls outside `workbox.globPatterns` (`js,wasm,css,html,woff2`) and is silently left
   * out of the precache, which breaks Spanish offline in exactly the basement the app exists for.
   * That is the same trap the exercise drawings avoid by being inlined with `?raw`.
   */
  for (const file of readdirSync(dist)) {
    if (!file.endsWith('.json')) continue
    check(
      precached.includes(file),
      `${file} is in dist/ but not precached — a locale catalog emitted as .json falls outside workbox.globPatterns and would break Spanish offline`,
    )
  }

  /*
   * The Spanish catalog is `import()`ed, so it must come out as its own chunk. A bundler change
   * that inlined it into the entry, or a tree-shake that dropped it, both produce a build that
   * looks fine and either bloats the English launch path or fails to switch language at all.
   */
  check(
    shippedCode.some((file) => /^es-[\w-]+\.js$/.test(file)),
    'no es-*.js chunk in dist/assets — the Spanish catalog must stay a separate dynamic import, not be folded into the entry',
  )

  const manifest = JSON.parse(readFileSync(join(dist, 'manifest.webmanifest'), 'utf8'))
  check(typeof manifest.name === 'string' && manifest.name.length > 0, 'manifest has no name')
  /*
   * A web app manifest carries exactly one `lang` per build, and this is one static build on one
   * origin — so the installed app's name, description and launcher shortcuts are English whatever
   * the in-app language is. `<html lang>` is the part that does follow the setting, rewritten at
   * runtime by `localeStore`. A second `manifest-es.webmanifest` is not the fix: `.webmanifest`
   * is not in `workbox.globPatterns` either (today's is precached because the plugin injects it),
   * so a hand-added one would be missing offline — on the file that gates installability.
   */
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
    manifest.theme_color === MAT,
    `manifest theme_color is ${JSON.stringify(manifest.theme_color)}, expected ${MAT} (--mat-900)`,
  )
  check(
    manifest.background_color === MAT,
    `manifest background_color is ${JSON.stringify(manifest.background_color)}, expected ${MAT} — a background_color that disagrees paints a tonal step between the splash and the first frame`,
  )
  check(
    html.includes('lang="en"'),
    'index.html has no lang="en" — it is the pre-JS floor that localeStore rewrites once the catalog is in hand',
  )
  check(
    html.includes(`content="${MAT}" media="(prefers-color-scheme: dark)"`),
    `index.html has no dark <meta name="theme-color"> of ${MAT} — the status bar sits one pixel above the header for the whole session`,
  )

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
      corner === MAT,
      `${name} has a ${corner} ground, expected ${MAT} — this is where a generator default silently became the brand`,
    )
  }
}

if (failures.length > 0) {
  console.error(`PWA build check failed (${failures.length}):`)
  for (const failure of failures) console.error(`  ✗ ${failure}`)
  process.exit(1)
}

console.log('PWA build check passed')
