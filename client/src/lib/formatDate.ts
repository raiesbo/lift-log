import { parseISODate } from './date'
import type { Locale } from './i18n'

/*
 * Every date the user reads, and the only module that turns one into words.
 *
 * The locale is an explicit parameter rather than `undefined`. `undefined` means "whatever the
 * browser is set to", which was right while the app was English-only and is wrong the moment the
 * user can choose: a Spanish UI on an English phone would have printed English weekdays, and the
 * setting would have looked broken in the one place it had no effect.
 */

type Preset = 'workout' | 'short' | 'plan' | 'month' | 'timestamp'

const OPTIONS: Record<Preset, Intl.DateTimeFormatOptions> = {
  workout: { weekday: 'long', month: 'short', day: 'numeric', year: 'numeric' },
  short: { month: 'short', day: 'numeric' },
  plan: { weekday: 'short', month: 'short', day: 'numeric' },
  month: { month: 'long', year: 'numeric' },
  timestamp: { dateStyle: 'medium', timeStyle: 'short' },
}

/*
 * Constructing an `Intl.DateTimeFormat` is the expensive half of formatting a date, and the
 * calendar formats one per cell — up to 42 per month grid, plus one per `aria-label`, and again
 * on every re-render. `toLocaleDateString` builds a new one every call.
 */
const cache = new Map<string, Intl.DateTimeFormat>()

function formatter(locale: Locale, preset: Preset): Intl.DateTimeFormat {
  const key = `${locale}|${preset}`
  let found = cache.get(key)
  if (found === undefined) {
    found = new Intl.DateTimeFormat(locale, OPTIONS[preset])
    cache.set(key, found)
  }
  return found
}

export function formatWorkoutDate(date: string, locale: Locale): string {
  return formatter(locale, 'workout').format(parseISODate(date))
}

export function formatShortDate(date: string, locale: Locale): string {
  return formatter(locale, 'short').format(parseISODate(date))
}

export function formatPlanDate(date: string, locale: Locale): string {
  return formatter(locale, 'plan').format(parseISODate(date))
}

export function formatMonthLabel(year: number, month: number, locale: Locale): string {
  return formatter(locale, 'month').format(new Date(year, month, 1))
}

/**
 * A stored instant, for the sync panel's "last backed up" line. It lives here rather than beside
 * its one caller because a second date formatter somewhere else is how the first one came to be
 * calling `undefined` unnoticed.
 */
export function formatTimestamp(value: string | number | Date, locale: Locale): string {
  return formatter(locale, 'timestamp').format(new Date(value))
}

/**
 * The seven column heads of the calendar, Monday first — `buildMonthGrid` builds the grid that
 * way, so this order is load-bearing rather than a preference.
 *
 * Derived rather than translated: `en` yields exactly the M T W T F S S this replaced, and `es`
 * yields L M X J V S D, where the X for miercoles is the convention that keeps it apart from
 * martes. A hand-written list would have to get that right per language.
 */
export function weekdayInitials(locale: Locale): string[] {
  const narrow = new Intl.DateTimeFormat(locale, { weekday: 'narrow' })
  // 2024-01-01 is a Monday.
  return Array.from({ length: 7 }, (_, i) => narrow.format(new Date(2024, 0, 1 + i)))
}
