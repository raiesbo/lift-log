import { create } from 'zustand'
import { exerciseName } from '../lib/exerciseCatalog'
import { EN_CATALOG, loadCatalog, makeT, pickLocale } from '../lib/i18n'
import type { Locale, LocaleCatalog, TFunction } from '../lib/i18n'

const STORAGE_KEY = 'lift-log:locale'

/**
 * The document's own language marks, rewritten by hand for the same reason `themeStore` rewrites
 * the two `theme-color` metas: `index.html` can only carry one value, and it is the pre-JS floor
 * rather than the answer. `lang` is not cosmetic — it is what a screen reader picks pronunciation
 * from, so a Spanish UI under `lang="en"` is read aloud in an English accent.
 */
function applyDocument(locale: Locale, catalog: LocaleCatalog): void {
  document.documentElement.lang = locale
  document.querySelector('meta[name="description"]')?.setAttribute('content', catalog.messages['app.description'])
}

interface LocaleState {
  locale: Locale
  /**
   * Held in state rather than derived per render, and that is the whole reactivity design.
   *
   * The settings drawer opens *over* a live page without unmounting it, so a language change has
   * to reach the page underneath. Every component that reads `t` through `useT()` is subscribed
   * to this field, so it re-renders by construction — no dependency to remember (the rule
   * `History.tsx` follows for bodyweight), no `key` remount (the `<BodyweightSetting key={unit}>`
   * trick), and no effect for the React Compiler to refuse.
   *
   * **Don't "simplify" this into a function derived from `locale`.** Its identity would then
   * change on every render, invalidating every React Compiler memo that closes over it. It
   * changes on exactly one event, which is what makes it safe to pass anywhere.
   */
  t: TFunction
  /** `exerciseName` bound to the active catalog, held in state for the same stable-identity
   *  reason `t` is. Components render names through this rather than reading `exercise.name`. */
  exerciseName: (id: string) => string
  setLocale: (locale: Locale) => Promise<void>
}

function bind(locale: Locale, catalog: LocaleCatalog) {
  return {
    locale,
    t: makeT(locale, catalog),
    exerciseName: (id: string) => exerciseName(id, catalog),
  }
}

export const useLocaleStore = create<LocaleState>((set) => ({
  ...bind('en', EN_CATALOG),

  /** The user's explicit choice, so this is the one path that writes to storage. */
  setLocale: async (requested) => {
    // `loaded` is what was actually resolved: a catalog that would not load falls back, and the
    // store has to follow it rather than claim a language it cannot render.
    const { locale, catalog } = await loadCatalog(requested)
    localStorage.setItem(STORAGE_KEY, locale)
    applyDocument(locale, catalog)
    set(bind(locale, catalog))
  },
}))

/**
 * Called once from `main.tsx` **before** the first render, so a Spanish device never paints an
 * English frame — the same reason the theme is applied there rather than in an effect.
 *
 * It deliberately does **not** persist what it detects. A stored locale means "the user picked
 * this"; writing the detected one here would freeze a browser-language guess into a preference,
 * and a user who later switched their phone to another language would be stuck with the guess.
 */
export async function initLocale(): Promise<void> {
  const preferred = pickLocale(localStorage.getItem(STORAGE_KEY), navigator.languages ?? [navigator.language])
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

/** The name to show for an exercise, in the language being read. */
export function useExerciseName(): (id: string) => string {
  return useLocaleStore((state) => state.exerciseName)
}
