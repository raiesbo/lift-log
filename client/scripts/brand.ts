/*
 * The brand mark's geometry, defined exactly once.
 *
 * Every shipped icon, the favicon, the Android monochrome layer and the in-app header mark are
 * emitted from the numbers below by `generate-brand-assets.ts`. Nothing downstream is hand-drawn,
 * so the mark cannot drift between the home screen and the header — which is the failure this
 * file exists to make impossible, not merely unlikely.
 *
 * The two small forms are hand-placed on their own pixel grids rather than downscaled. At 16px a
 * 512-unit stroke lands on fractions of a pixel and antialiases into a grey smudge; the bar is the
 * first thing to go, and a barbell without its bar is two blobs.
 */

/* The app's dark ground (`--neutral-1000`): the tile is what you see when the app opens. */
export const GROUND = '#0c0b0a'
export const BONE = '#eceae4'

export interface Rect {
  x: number
  y: number
  w: number
  h: number
}

/** The mark on a 512 canvas: a loaded bar, sleeve ends past the outermost plates. */
export const MARK: Rect[] = [
  { x: 81, y: 242, w: 350, h: 28 }, // bar
  { x: 160, y: 150, w: 53, h: 212 }, // inner plate, left
  { x: 299, y: 150, w: 53, h: 212 }, // inner plate, right
  { x: 112, y: 205, w: 39, h: 102 }, // collar, left
  { x: 361, y: 205, w: 39, h: 102 }, // collar, right
]

/*
 * Machined, not soft. 7 on a 512 canvas renders 2.5px at the 180px touch icon and 2.3px at 64px —
 * inside the design system's 2/3/4px radius band at the sizes the icon is actually seen.
 */
export const RADIUS = 7

/**
 * Distance from the canvas centre to the furthest ink, in 512-canvas units.
 *
 * Android's maskable contract is a *circle* of 80% diameter (radius 204.8), and a bounding box is
 * the wrong test for it: a mark whose box measures a comfortable 79% still has its corners out at
 * radius 286. This measures the corners.
 */
export function maxInkRadius(rects: Rect[] = MARK): number {
  let max = 0
  for (const r of rects) {
    for (const x of [r.x, r.x + r.w]) {
      for (const y of [r.y, r.y + r.h]) {
        max = Math.max(max, Math.hypot(256 - x, 256 - y))
      }
    }
  }
  return max
}

export const SAFE_RADIUS = 204.8

function rects(list: Rect[], fill: string) {
  return list
    .map((r) => `  <rect x="${r.x}" y="${r.y}" width="${r.w}" height="${r.h}" rx="${RADIUS}" fill="${fill}"/>`)
    .join('\n')
}

/** The icon source: bone mark on the app's own ground, full bleed so a mask has something to crop. */
export function iconSvg(): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <rect width="512" height="512" fill="${GROUND}"/>
${rects(MARK, BONE)}
</svg>
`
}

/**
 * Android 13+ themed icons tint this layer and supply their own ground, so it is one solid colour
 * on transparency. White is the conventional source; the launcher never renders it as white.
 */
export function monoSvg(): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
${rects(MARK, '#ffffff')}
</svg>
`
}

/** The mark's ink bounds, so the header can size the mark against cap height rather than padding. */
export function inkBox() {
  const x = Math.min(...MARK.map((r) => r.x))
  const y = Math.min(...MARK.map((r) => r.y))
  const x2 = Math.max(...MARK.map((r) => r.x + r.w))
  const y2 = Math.max(...MARK.map((r) => r.y + r.h))
  return { x, y, w: x2 - x, h: y2 - y }
}

/**
 * The in-app mark. `currentColor` is the whole point: inlined into the header it inherits `--ink`
 * and is correct in both themes with no second asset, and it carries no yellow — the nav's active
 * stub is the only signal in that strip, which is what keeps a signal a signal.
 *
 * Cropped to the ink rather than sharing the icon's 512 box: the icon needs margin for OEM masks,
 * a lockup needs none, and the padding would otherwise read as a mark set too small beside the word.
 */
export function markSvg(): string {
  const b = inkBox()
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${b.x} ${b.y} ${b.w} ${b.h}" fill="currentColor" aria-hidden="true">
${rects(MARK, 'currentColor')}
</svg>
`
}

/** 16px, hand-placed. Collars are dropped — at this size they are noise, not detail. */
export function small16Svg(): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" shape-rendering="crispEdges">
  <rect width="16" height="16" fill="${GROUND}"/>
  <rect x="2" y="7" width="12" height="2" fill="${BONE}"/>
  <rect x="3" y="4" width="3" height="8" fill="${BONE}"/>
  <rect x="10" y="4" width="3" height="8" fill="${BONE}"/>
</svg>
`
}

/** 32px, hand-placed. Collars return; there is room for them here. */
export function small32Svg(): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" shape-rendering="crispEdges">
  <rect width="32" height="32" fill="${GROUND}"/>
  <rect x="5" y="15" width="22" height="3" fill="${BONE}"/>
  <rect x="9" y="8" width="4" height="17" fill="${BONE}"/>
  <rect x="19" y="8" width="4" height="17" fill="${BONE}"/>
  <rect x="6" y="12" width="2" height="9" fill="${BONE}"/>
  <rect x="24" y="12" width="2" height="9" fill="${BONE}"/>
</svg>
`
}

/**
 * The link-preview card. The mark alone, on the app's ground.
 *
 * There is deliberately no wordmark in it: the lettering is Geist and the rasteriser
 * used here silently falls back to a system grotesque rather than honouring an embedded
 * `@font-face`, so setting the name in the image would ship the brand in the wrong face.
 * `og:title` and `og:description` carry the words, in the reader's own UI, correctly.
 */
export function ogCardSvg(): string {
  const b = inkBox()
  const h = 210
  const w = (b.w / b.h) * h
  const x = (1200 - w) / 2
  const y = (630 - h) / 2
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <rect width="1200" height="630" fill="${GROUND}"/>
  <svg x="${x.toFixed(1)}" y="${y}" width="${w.toFixed(1)}" height="${h}" viewBox="${b.x} ${b.y} ${b.w} ${b.h}">
${rects(MARK, BONE)}
  </svg>
</svg>
`
}
