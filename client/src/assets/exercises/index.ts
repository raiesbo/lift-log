/*
 * Compiled into the JS bundle rather than shipped as files in `public/` — don't move them.
 * `vite.config.ts` sets no `workbox.globPatterns`, so workbox's default `**\/*.{js,wasm,css,html}`
 * applies and anything in `public/` is silently left out of the precache, breaking offline.
 * Inline SVG is also the only form where `currentColor` and `var(--signal-line)` resolve.
 */
import { ARMS_ART } from './arms'
import { BACK_ART } from './back'
import { CHEST_ART } from './chest'
import { CORE_ART } from './core'
import { FULL_BODY_ART } from './fullBody'
import { LEGS_ART } from './legs'
import type { ExerciseArt } from './primitives'
import { SHOULDERS_ART } from './shoulders'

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
