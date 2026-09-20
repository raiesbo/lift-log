import { isLocale, type Locale } from './types'

const FALLBACK: Locale = 'en'

/**
 * Which language to open in. Pure so it can be tested; the `localStorage` and `navigator` reads
 * that feed it stay in `localeStore`.
 *
 * `preferred` is the whole of `navigator.languages`, so a device set to Catalan first and Spanish
 * second opens in Spanish, and matching is on the primary subtag so every es-* region resolves to
 * the one Spanish catalog. Defensive about its input because it runs before the first render —
 * `navigator.languages` is absent on some embedded web views, and a throw here is a blank app.
 */
export function pickLocale(stored: string | null, preferred: readonly string[] | undefined): Locale {
  if (isLocale(stored)) return stored
  if (!Array.isArray(preferred)) return FALLBACK

  for (const tag of preferred) {
    if (typeof tag !== 'string') continue
    const primary = tag.toLowerCase().split('-')[0]
    if (isLocale(primary)) return primary
  }
  return FALLBACK
}
