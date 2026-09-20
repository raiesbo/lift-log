import { en } from './messages/en'
import type { Locale, LocaleCatalog } from './types'

export { makeT, splitLink } from './t'
export { pickLocale } from './detect'
export { LOCALES, isLocale } from './types'
export type { Locale, LocaleCatalog, MessageKey, Messages, TFunction, TParams } from './types'

/** English is the fallback and the source of truth, so it is imported statically and rides in
 *  the entry chunk. Its `exercises` map is empty by design — see `LocaleCatalog`. */
export const EN_CATALOG: LocaleCatalog = { messages: en, exercises: {} }

/**
 * Catalogs are `.ts` modules, and that is a PWA decision rather than a style one. A `.json`
 * emitted into `dist/` is not matched by `workbox.globPatterns`, so it would be left out of the
 * precache silently and Spanish would break offline — which is the one thing this app promises.
 * A module compiles to `assets/*.js`, which `check:pwa` asserts is precached in both directions.
 * (Same trap as dropping an `.svg` in `public/`; see client/CLAUDE.md, "Exercise art".)
 *
 * Non-English resolves to its own chunk, awaited before the first paint so a Spanish user never
 * sees an English frame. **It falls back rather than rejecting**: on a first-ever launch the
 * service worker has not precached anything yet, and blocking the first paint on a network fetch
 * in a basement is the failure this app exists to not have.
 *
 * It returns the locale it actually loaded, which is the half that is easy to get wrong. Reporting
 * the *requested* locale alongside a fallback catalog would leave the app formatting dates and
 * selecting plurals in Spanish while every string on screen was English — a mix that is worse than
 * either language on its own, and one nothing downstream could detect.
 */
export async function loadCatalog(locale: Locale): Promise<{ locale: Locale; catalog: LocaleCatalog }> {
  if (locale === 'en') return { locale, catalog: EN_CATALOG }
  try {
    const { es } = await import('./messages/es')
    return { locale, catalog: es }
  } catch {
    return { locale: 'en', catalog: EN_CATALOG }
  }
}
