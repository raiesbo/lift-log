import { create } from 'zustand'
import { exerciseName } from '../lib/exerciseCatalog'
import { EN_CATALOG, loadCatalog, makeT, pickLocale } from '../lib/i18n'
import type { Locale, LocaleCatalog, TFunction } from '../lib/i18n'
import { readPref, writePref } from '../lib/prefs'

const STORAGE_KEY = 'lift-log:locale'

/** `lang` is what a screen reader takes pronunciation from, so a Spanish UI under `lang="en"` is
 *  read aloud in an English accent. Rewritten by hand for the reason `themeStore` rewrites the
 *  two `theme-color` metas: `index.html` carries one value and it is only the pre-JS floor. */
function applyDocument(locale: Locale, catalog: LocaleCatalog): void {
  document.documentElement.lang = locale
  document.querySelector('meta[name="description"]')?.setAttribute('content', catalog.messages['app.description'])
}

interface LocaleState {
  locale: Locale
  /**
   * Held in state rather than derived per render, and that is the whole reactivity design: the
   * settings drawer opens over a live page without unmounting it, so every component reading
   * `useT()` is subscribed and re-renders by construction — no dependency to remember, no `key`
   * remount, no effect for the React Compiler to refuse.
   *
   * **Don't derive this from `locale`.** Its identity would change every render and invalidate
   * every React Compiler memo that closes over it.
   */
  t: TFunction
  exerciseName: (id: string) => string
  setLocale: (locale: Locale) => Promise<void>
  /**
   * A new `exerciseName` over the same catalog, for when the lifter's own exercises change. The
   * function reads the registry at call time, so it would already return the new name — but only
   * a new identity re-renders, and re-memoises, the components that printed the old one.
   */
  rebindExerciseNames: () => void
}

function bind(locale: Locale, catalog: LocaleCatalog) {
  boundCatalog = catalog
  return {
    locale,
    t: makeT(locale, catalog),
    exerciseName: (id: string) => exerciseName(id, catalog),
  }
}

let boundCatalog: LocaleCatalog = EN_CATALOG

export const useLocaleStore = create<LocaleState>((set) => ({
  ...bind('en', EN_CATALOG),

  rebindExerciseNames: () => {
    const catalog = boundCatalog
    set({ exerciseName: (id: string) => exerciseName(id, catalog) })
  },

  /** The user's explicit choice, so this is the one path that writes to storage. */
  setLocale: async (requested) => {
    const { locale, catalog } = await loadCatalog(requested)
    writePref(STORAGE_KEY, locale)
    applyDocument(locale, catalog)
    set(bind(locale, catalog))
  },
}))

/**
 * Called once from `main.tsx` before the first render, so a Spanish device never paints an
 * English frame.
 *
 * It deliberately does **not** persist what it detects: a stored locale means "the user picked
 * this", and freezing a browser-language guess would strand anyone who later changed their phone.
 */
export async function initLocale(): Promise<void> {
  const preferred = pickLocale(readPref(STORAGE_KEY), navigator.languages ?? [navigator.language])
  const { locale, catalog } = await loadCatalog(preferred)
  applyDocument(locale, catalog)
  useLocaleStore.setState(bind(locale, catalog))
}

export function useT(): TFunction {
  return useLocaleStore((state) => state.t)
}

export function useLocale(): Locale {
  return useLocaleStore((state) => state.locale)
}

export function useExerciseName(): (id: string) => string {
  return useLocaleStore((state) => state.exerciseName)
}
