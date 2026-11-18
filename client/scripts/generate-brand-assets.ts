/*
 * Emits every brand asset from `brand.ts`. Run after changing the geometry there:
 *
 *   bun run generate-brand-assets
 *
 * This replaced `@vite-pwa/assets-generator` deliberately. That tool's `minimal2023Preset` decides
 * the icon's background and padding for you, and its defaults — a white ground and 0.30 padding —
 * silently became this product's brand: a white tile in a design system that contains no white, and
 * a mark using 53% of the area its safe zone allows. A generated asset is still a design decision,
 * so the decisions are made here, in the open, and asserted by `check-pwa-build.ts`.
 */

import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import sharp from 'sharp'
import {
  GROUND,
  MARK,
  SAFE_RADIUS,
  iconSvg,
  markSvg,
  maxInkRadius,
  monoSvg,
  ogCardSvg,
  small16Svg,
  small32Svg,
} from './brand.ts'

const root = join(import.meta.dirname, '..')
const pub = join(root, 'public')

function write(rel: string, contents: string) {
  const path = join(root, rel)
  mkdirSync(dirname(path), { recursive: true })
  writeFileSync(path, contents)
  console.log(`  ${rel}`)
}

async function png(svg: string, size: number, rel: string, opaque: boolean) {
  let img = sharp(Buffer.from(svg))
  if (size > 0) img = img.resize(size, size)
  // An opaque icon must have no alpha at all: iOS composites a web clip on its own ground, and a
  // stray alpha channel there is how a "dark" icon turns into a pale one on a light home screen.
  if (opaque) img = img.flatten({ background: GROUND })
  await img.png({ compressionLevel: 9 }).toFile(join(root, rel))
  console.log(`  ${rel}`)
}

/*
 * A .ico is a 6-byte header, then one 16-byte directory entry per image, then the payloads. Every
 * modern browser reads PNG-in-ICO, so the payloads are just PNGs.
 *
 * The shipped file used to hold a single 48×48, which meant every 16px and 32px rendering was a
 * browser downscale of it. The two small sizes are authored for their own grids instead.
 */
function buildIco(images: { size: number; data: Buffer }[]): Buffer {
  const header = Buffer.alloc(6)
  header.writeUInt16LE(0, 0)
  header.writeUInt16LE(1, 2)
  header.writeUInt16LE(images.length, 4)

  const entries = Buffer.alloc(16 * images.length)
  let offset = 6 + 16 * images.length

  images.forEach((img, i) => {
    const at = i * 16
    entries.writeUInt8(img.size >= 256 ? 0 : img.size, at)
    entries.writeUInt8(img.size >= 256 ? 0 : img.size, at + 1)
    entries.writeUInt8(0, at + 2)
    entries.writeUInt8(0, at + 3)
    entries.writeUInt16LE(1, at + 4)
    entries.writeUInt16LE(32, at + 6)
    entries.writeUInt32LE(img.data.length, at + 8)
    entries.writeUInt32LE(offset, at + 12)
    offset += img.data.length
  })

  return Buffer.concat([header, entries, ...images.map((i) => i.data)])
}

const radius = maxInkRadius(MARK)
if (radius > SAFE_RADIUS) {
  throw new Error(
    `mark ink radius ${radius.toFixed(2)} exceeds the ${SAFE_RADIUS} maskable safe radius — ` +
      `an OEM circular mask would clip it. Shrink the geometry in scripts/brand.ts.`,
  )
}
console.log(`mark ink radius ${radius.toFixed(2)} / ${SAFE_RADIUS} (${((radius / SAFE_RADIUS) * 100).toFixed(1)}%)\n`)

const icon = iconSvg()

write('src/assets/brand/mark.svg', markSvg())
write('public/logo.svg', icon)
write('public/logo-mono.svg', monoSvg())

await png(icon, 64, 'public/pwa-64x64.png', true)
await png(icon, 192, 'public/pwa-192x192.png', true)
await png(icon, 512, 'public/pwa-512x512.png', true)
await png(icon, 512, 'public/maskable-icon-512x512.png', true)
await png(icon, 180, 'public/apple-touch-icon-180x180.png', true)
await png(monoSvg(), 512, 'public/monochrome-icon-512x512.png', false)

await png(ogCardSvg(), 0, 'public/og-card.png', true)

const ico = buildIco([
  { size: 16, data: await sharp(Buffer.from(small16Svg())).resize(16, 16).png().toBuffer() },
  { size: 32, data: await sharp(Buffer.from(small32Svg())).resize(32, 32).png().toBuffer() },
  { size: 48, data: await sharp(Buffer.from(icon)).resize(48, 48).png().toBuffer() },
])
writeFileSync(join(pub, 'favicon.ico'), ico)
console.log(`  public/favicon.ico (16, 32, 48)`)
