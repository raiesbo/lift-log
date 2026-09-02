import { describe, expect, it } from 'vitest'
import { addDays, addMonths, parseISODate, toISODate } from './date'

describe('parseISODate / toISODate', () => {
  it('round-trips a date string', () => {
    expect(toISODate(parseISODate('2026-03-07'))).toBe('2026-03-07')
  })

  it('parses in local time, not UTC', () => {
    const parsed = parseISODate('2026-03-07')
    expect(parsed.getFullYear()).toBe(2026)
    expect(parsed.getMonth()).toBe(2)
    expect(parsed.getDate()).toBe(7)
  })

  it('zero-pads month and day', () => {
    expect(toISODate(new Date(2026, 0, 5))).toBe('2026-01-05')
  })
})

describe('addDays', () => {
  it('crosses a month boundary', () => {
    expect(addDays('2026-01-31', 1)).toBe('2026-02-01')
  })

  it('crosses a year boundary', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01')
  })

  it('goes backwards', () => {
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28')
  })

  it('lands on Feb 29 in a leap year', () => {
    expect(addDays('2028-02-28', 1)).toBe('2028-02-29')
  })
})

describe('addMonths', () => {
  it('keeps the day of month when the target month is long enough', () => {
    expect(addMonths('2026-01-15', 1)).toBe('2026-02-15')
  })

  it('clamps to the last day of a shorter month rather than overflowing', () => {
    expect(addMonths('2026-01-31', 1)).toBe('2026-02-28')
    expect(addMonths('2028-01-31', 1)).toBe('2028-02-29')
  })

  it('crosses a year boundary in both directions', () => {
    expect(addMonths('2026-12-15', 1)).toBe('2027-01-15')
    expect(addMonths('2026-01-15', -1)).toBe('2025-12-15')
  })
})
