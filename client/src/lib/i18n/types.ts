import { en } from './messages/en'

export type Locale = 'en' | 'es'

/** A union plus a const array, like `WeightUnit`/`WEIGHT_UNITS` — `erasableSyntaxOnly` bans enums. */
export const LOCALES: Locale[] = ['en', 'es']

export function isLocale(value: unknown): value is Locale {
  return value === 'en' || value === 'es'
}

/** `t` falls back to `other` for any category a catalog lacks, so a third language adds entries. */
export interface PluralForms {
  one: string
  other: string
}

export type MessageKey = keyof typeof en

export type Messages = {
  [K in MessageKey]: (typeof en)[K] extends string ? string : PluralForms
}

export type TParams = Record<string, string | number>

export interface LocaleCatalog {
  messages: Messages
  /** Exercise names by catalog id, overriding the English name. English ships an empty map, so
   *  the 91 names are never duplicated. */
  exercises: Record<string, string>
}

export interface TFunction {
  (key: MessageKey, params?: TParams): string
}
