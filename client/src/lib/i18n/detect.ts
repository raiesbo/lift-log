import { isLocale, type Locale } from './types'

const FALLBACK: Locale = 'en'

/**
 * Which language to open in. Pure so it can be tested; the `localStorage` and `navigator` reads
 * that feed it stay in `localeStore`, which is untestable in a node environment for the same
 * reason `themeStore` is.
 *
 * `preferred` is `navigator.languages` — the whole ordered list, not `navigator.language`. A
 * device set to Catalan first and Spanish second should open in Spanish rather than in English,
 * and only the list carries that.
 *
 * Matching is on the primary subtag, so `es-419`, `es-MX` and `es-AR` all resolve to `es`. There
 * is one Spanish here; regional splits would be a second catalog, not a second match rule.
 */
export function pickLocale(stored: string | null, preferred: readonly string[]): Locale {
  if (isLocale(stored)) return stored

  for (const tag of preferred) {
    const primary = tag.toLowerCase().split('-')[0]
    if (isLocale(primary)) return primary
  }
  return FALLBACK
}
