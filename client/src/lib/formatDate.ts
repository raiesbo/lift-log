import { parseISODate } from './date'
import type { Locale } from './i18n'

/*
 * Every date the user reads, and the only module that turns one into words.
 *
 * The locale is explicit rather than `undefined`. `undefined` means "whatever the browser is set
 * to", so a Spanish UI on an English phone would print English weekdays.
 */

type Preset = 'workout' | 'short' | 'plan' | 'month' | 'timestamp'

const OPTIONS: Record<Preset, Intl.DateTimeFormatOptions> = {
  workout: { weekday: 'long', month: 'short', day: 'numeric', year: 'numeric' },
  short: { month: 'short', day: 'numeric' },
  plan: { weekday: 'short', month: 'short', day: 'numeric' },
  month: { month: 'long', year: 'numeric' },
  timestamp: { dateStyle: 'medium', timeStyle: 'short' },
}

/* The calendar formats up to 42 cells per grid plus an `aria-label` each, on every re-render,
 * and `toLocaleDateString` builds a new `Intl.DateTimeFormat` every call. */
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

/** A stored instant, for the sync panel. Here rather than beside its one caller because a second
 *  date formatter elsewhere is how the first one came to be passing `undefined` unnoticed. */
export function formatTimestamp(value: string | number | Date, locale: Locale): string {
  return formatter(locale, 'timestamp').format(new Date(value))
}

/**
 * Monday first, because `buildMonthGrid` lays the grid out that way. Derived rather than
 * translated: `es` yields L M X J V S D, where the X for miércoles is what keeps it apart from
 * martes — a hand-written list would have to get that right per language.
 */
export function weekdayInitials(locale: Locale): string[] {
  const narrow = new Intl.DateTimeFormat(locale, { weekday: 'narrow' })
  // 2024-01-01 is a Monday.
  return Array.from({ length: 7 }, (_, i) => narrow.format(new Date(2024, 0, 1 + i)))
}
