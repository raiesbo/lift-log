import { describe, expect, it } from 'vitest'
import {
  formatMonthLabel,
  formatPlanDate,
  formatShortDate,
  formatTimestamp,
  formatWorkoutDate,
  weekdayInitials,
} from './formatDate'

/*
 * This module had no test while it passed `undefined` as the locale: there was nothing to assert
 * that didn't depend on the machine running it. An explicit locale is what makes it testable, so
 * these cases are the point of the change rather than an afterthought.
 */

describe('the runtime has the data these tests need', () => {
  it('ships full ICU', () => {
    // A small-icu build formats every locale as English, which would turn every case below into
    // a baffling diff rather than into this sentence.
    expect(formatMonthLabel(2026, 2, 'es')).not.toBe(formatMonthLabel(2026, 2, 'en'))
  })
})

describe('formatting follows the locale it is given, not the machine', () => {
  it('names months in each language', () => {
    expect(formatMonthLabel(2026, 2, 'en')).toBe('March 2026')
    // Spanish lowercases month names and joins with "de". Pinned because it reads like a bug.
    expect(formatMonthLabel(2026, 2, 'es')).toBe('marzo de 2026')
  })

  it('names a full workout day in each language', () => {
    expect(formatWorkoutDate('2026-03-15', 'en')).toBe('Sunday, Mar 15, 2026')
    expect(formatWorkoutDate('2026-03-15', 'es')).toBe('domingo, 15 de mar de 2026')
  })

  it('formats the short and plan presets in each language', () => {
    expect(formatShortDate('2026-03-15', 'en')).toBe('Mar 15')
    expect(formatShortDate('2026-03-15', 'es')).toBe('15 mar')
    expect(formatPlanDate('2026-03-15', 'en')).toBe('Sun, Mar 15')
    expect(formatPlanDate('2026-03-15', 'es')).toBe('dom, 15 mar')
  })

  it('formats a stored instant in each language', () => {
    const at = new Date(2026, 2, 15, 9, 30)
    expect(formatTimestamp(at, 'en')).not.toBe(formatTimestamp(at, 'es'))
    expect(formatTimestamp(at, 'en')).toContain('2026')
  })

  it('reads a date string as a local calendar day, not as UTC', () => {
    // parseISODate builds a local date; a `new Date('2026-03-15')` here would shift a timezone
    // west of UTC back to the 14th.
    expect(formatShortDate('2026-03-15', 'en')).toBe('Mar 15')
    expect(formatShortDate('2026-01-01', 'en')).toBe('Jan 1')
  })
})

describe('weekdayInitials', () => {
  it('reproduces the hardcoded English row it replaced', () => {
    expect(weekdayInitials('en')).toEqual(['M', 'T', 'W', 'T', 'F', 'S', 'S'])
  })

  it('starts on Monday, which is the order buildMonthGrid lays out', () => {
    expect(weekdayInitials('es')).toEqual(['L', 'M', 'X', 'J', 'V', 'S', 'D'])
  })

  it('gives seven labels in every locale', () => {
    expect(weekdayInitials('en')).toHaveLength(7)
    expect(weekdayInitials('es')).toHaveLength(7)
  })
})
