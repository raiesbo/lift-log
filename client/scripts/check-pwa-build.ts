/**
 * Asserts the PWA properties of a production build that are invisible in a browser tab and
 * only fail on a real install: precached fonts, the skipWaiting/clientsClaim pair, and a
 * manifest whose icons actually exist. Run after `bun run build`.
 */
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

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

  const manifest = JSON.parse(readFileSync(join(dist, 'manifest.webmanifest'), 'utf8'))
  check(typeof manifest.name === 'string' && manifest.name.length > 0, 'manifest has no name')
  check(manifest.start_url === '/', `manifest start_url is ${JSON.stringify(manifest.start_url)}, expected "/"`)
  check(manifest.display === 'standalone', `manifest display is ${JSON.stringify(manifest.display)}, expected "standalone"`)
  check(Array.isArray(manifest.icons) && manifest.icons.length > 0, 'manifest declares no icons — the install prompt needs at least one')
  for (const icon of manifest.icons ?? []) {
    check(existsSync(join(dist, icon.src)), `manifest icon ${icon.src} does not exist in dist/ — run \`bun run generate-pwa-assets\``)
  }
  check(
    (manifest.icons ?? []).some((icon: { purpose?: string }) => icon.purpose === 'maskable'),
    'manifest has no maskable icon — Android will letterbox the launcher icon',
  )
}

if (failures.length > 0) {
  console.error(`PWA build check failed (${failures.length}):`)
  for (const failure of failures) console.error(`  ✗ ${failure}`)
  process.exit(1)
}

console.log('PWA build check passed')
