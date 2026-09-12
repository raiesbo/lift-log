import { describe, expect, it } from 'vitest'
import type { DailyActivity } from './dailyActivity'
import { buildMonthGrid, levelForVolume } from './heatmap'

function activity(date: string, volume: number): DailyActivity {
  return { date, workoutId: `w-${date}`, volume, setCount: 1, volumeByMuscle: { chest: volume } }
}

describe('levelForVolume', () => {
  it('never returns 0 for a logged day, so a workout is not rendered as rest', () => {
    expect(levelForVolume(0, 1000)).toBe(1)
    expect(levelForVolume(0, 0)).toBe(1)
  })

  it('scales into the 1-4 band', () => {
    expect(levelForVolume(1000, 1000)).toBe(4)
    expect(levelForVolume(750, 1000)).toBe(3)
    expect(levelForVolume(500, 1000)).toBe(2)
    expect(levelForVolume(1, 1000)).toBe(1)
  })

  it('clamps a volume above the range maximum', () => {
    expect(levelForVolume(5000, 1000)).toBe(4)
  })
})

describe('buildMonthGrid', () => {
  it('pads to whole weeks and offsets by the first weekday', () => {
    // June 2026 starts on a Monday and has 30 days: no leading pad, 5 weeks.
    const grid = buildMonthGrid([], 2026, 5)

    expect(grid.weeks.every((week) => week.length === 7)).toBe(true)
    expect(grid.weeks[0][0]?.date).toBe('2026-06-01')
    expect(grid.weeks.flat().filter((cell) => cell !== null)).toHaveLength(30)
  })

  it('leads with nulls when the month does not start on a Monday', () => {
    // April 2026 starts on a Wednesday.
    const grid = buildMonthGrid([], 2026, 3)

    expect(grid.weeks[0].slice(0, 2)).toEqual([null, null])
    expect(grid.weeks[0][2]?.date).toBe('2026-04-01')
  })

  it('puts a Sunday in the last column', () => {
    // March 2026 starts on a Sunday: six leading nulls, not none.
    const grid = buildMonthGrid([], 2026, 2)

    expect(grid.weeks[0].slice(0, 6)).toEqual([null, null, null, null, null, null])
    expect(grid.weeks[0][6]?.date).toBe('2026-03-01')
  })

  it('attaches activity to its day and leaves the rest null', () => {
    const grid = buildMonthGrid([activity('2026-03-02', 1200)], 2026, 2)
    const cells = grid.weeks.flat().filter((cell) => cell !== null)

    expect(cells.find((cell) => cell.date === '2026-03-02')?.activity?.volume).toBe(1200)
    expect(cells.find((cell) => cell.date === '2026-03-03')?.activity).toBeNull()
  })

  it('reports the year and month it was asked for', () => {
    const grid = buildMonthGrid([], 2026, 2)
    expect(grid.year).toBe(2026)
    expect(grid.month).toBe(2)
    expect(grid.label.length).toBeGreaterThan(0)
  })
})
