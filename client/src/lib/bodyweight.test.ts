import { describe, expect, it } from 'vitest'
import { bodyweightOn, latestBodyweight, parseBodyweightLog, withEntry, withoutEntry } from './bodyweight'

const log = [
  { date: '2026-03-01', weight: 82 },
  { date: '2026-04-01', weight: 80 },
  { date: '2026-05-01', weight: 78.5 },
]

describe('bodyweightOn', () => {
  it('reads the latest weigh-in on or before the day', () => {
    expect(bodyweightOn(log, '2026-04-01')).toBe(80)
    expect(bodyweightOn(log, '2026-04-20')).toBe(80)
    expect(bodyweightOn(log, '2026-06-01')).toBe(78.5)
  })

  it('reads the first weigh-in for a day before it, as the single setting did', () => {
    expect(bodyweightOn(log, '2025-01-01')).toBe(82)
  })

  it('has nothing to read from an empty log', () => {
    expect(bodyweightOn([], '2026-04-01')).toBeNull()
  })
})

describe('withEntry / withoutEntry', () => {
  it('keeps the log sorted and one entry per day', () => {
    const next = withEntry(log, { date: '2026-03-15', weight: 81 })
    expect(next.map((entry) => entry.date)).toEqual(['2026-03-01', '2026-03-15', '2026-04-01', '2026-05-01'])
    expect(withEntry(next, { date: '2026-03-15', weight: 81.5 }).filter((e) => e.date === '2026-03-15')).toEqual([
      { date: '2026-03-15', weight: 81.5 },
    ])
  })

  it('removes a day and moves the latest back', () => {
    const next = withoutEntry(log, '2026-05-01')
    expect(latestBodyweight(next)).toBe(80)
  })
})

describe('parseBodyweightLog', () => {
  it('drops unusable entries, sorts, and keeps the last of a repeated day', () => {
    expect(
      parseBodyweightLog([
        { date: '2026-04-01', weight: 80 },
        { date: '2026-02-30', weight: 80 },
        { date: '2026-03-01', weight: 0 },
        { date: '2026-03-01', weight: '82' },
        { date: '2026-01-01', weight: 84 },
        { date: '2026-04-01', weight: 79 },
      ]),
    ).toEqual([
      { date: '2026-01-01', weight: 84 },
      { date: '2026-04-01', weight: 79 },
    ])
  })

  it('is null for something that is not a list', () => {
    expect(parseBodyweightLog(undefined)).toBeNull()
    expect(parseBodyweightLog({})).toBeNull()
  })
})
