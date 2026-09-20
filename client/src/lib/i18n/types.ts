import { en } from './messages/en'

export type Locale = 'en' | 'es'

/** A string union plus a const array, like `WeightUnit`/`WEIGHT_UNITS` — `erasableSyntaxOnly`
 *  bans `enum`, and the array is what the settings toggle maps over. */
export const LOCALES: Locale[] = ['en', 'es']

export function isLocale(value: unknown): value is Locale {
  return value === 'en' || value === 'es'
}

/** The two plural categories `en` and `es` need. `t` falls back to `other` for any category a
 *  catalog does not carry, so a third language adds entries rather than changing this type. */
export interface PluralForms {
  one: string
  other: string
}

export type MessageKey = keyof typeof en

/** Every message, with `en`'s literal types widened — a plural in `en` must stay a plural. */
export type Messages = {
  [K in MessageKey]: (typeof en)[K] extends string ? string : PluralForms
}

export type TParams = Record<string, string | number>

export interface LocaleCatalog {
  messages: Messages
  /**
   * Exercise names by catalog id, overriding `EXERCISE_CATALOG`'s English `name`. English ships
   * an empty map — the catalog entry *is* the English name, so the 83 names are never duplicated.
   */
  exercises: Record<string, string>
}

export interface TFunction {
  (key: MessageKey, params?: TParams): string
}
