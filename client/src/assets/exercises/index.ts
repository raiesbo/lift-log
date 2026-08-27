import { ARMS_ART } from './arms'
import { BACK_ART } from './back'
import { CHEST_ART } from './chest'
import { CORE_ART } from './core'
import { FULL_BODY_ART } from './fullBody'
import { LEGS_ART } from './legs'
import type { ExerciseArt } from './primitives'
import { SHOULDERS_ART } from './shoulders'

/*
 * The art is compiled into the JS bundle rather than shipped as files in `public/` on purpose.
 * Two reasons, both load-bearing:
 *
 * 1. Offline. `vite.config.ts` sets no `workbox.globPatterns`, so workbox's default
 *    `**\/*.{js,wasm,css,html}` applies — files in `public/` would silently not be precached, the
 *    same way `favicon.ico` currently isn't. Art inside the bundle is precached for free, with no
 *    change to the PWA config that `client/CLAUDE.md` calls load-bearing.
 * 2. Theming. An SVG loaded through `<img src>` is an isolated document: `currentColor` and
 *    `var(--accent)` don't resolve, so it couldn't follow the light/dark toggle.
 */
export const EXERCISE_ART: Record<string, ExerciseArt> = {
  ...CHEST_ART,
  ...BACK_ART,
  ...LEGS_ART,
  ...SHOULDERS_ART,
  ...ARMS_ART,
  ...CORE_ART,
  ...FULL_BODY_ART,
}

export type { ExerciseArt }
