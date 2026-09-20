import { en } from './messages/en'
import type { Locale, LocaleCatalog } from './types'

export { makeT, splitLink } from './t'
export { pickLocale } from './detect'
export { LOCALES, isLocale } from './types'
export type { Locale, LocaleCatalog, MessageKey, Messages, TFunction, TParams } from './types'

export const EN_CATALOG: LocaleCatalog = { messages: en, exercises: {} }

/**
 * **Catalogs are `.ts` modules, and that is a PWA decision.** A `.json` emitted into `dist/` is
 * not matched by `workbox.globPatterns`, so it would be left out of the precache silently and
 * Spanish would break offline — the same trap as dropping an `.svg` in `public/`.
 *
 * It returns the locale it actually loaded. Reporting the *requested* one alongside a fallback
 * catalog would leave dates and plurals Spanish while every string on screen was English.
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
