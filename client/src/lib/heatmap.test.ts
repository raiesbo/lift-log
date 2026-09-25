import { describe, expect, it } from 'vitest'
import type { DailyActivity } from './dailyActivity'
import { buildMonthGrid, heatReference, levelForVolume } from './heatmap'

function activity(date: string, volume: number): DailyActivity {
  return { date, workoutId: `w-${date}`, volume, setCount: 1, volumeByMuscle: { chest: volume } }
}

describe('heatReference', () => {
  it('keeps trained days from the last six months, sorted', () => {
    const activities = [activity('2026-09-20', 300), activity('2026-09-01', 100), activity('2026-01-01', 999), activity('2026-09-10', 0)]
    expect(heatReference(activities, '2026-09-24')).toEqual([100, 300])
  })
})

describe('levelForVolume', () => {
  it('never returns 0 for a logged day, so a workout is not rendered as rest', () => {
    expect(levelForVolume(0, [100, 200])).toBe(1)
  })

  it('holds every trained day at the middle level until there are enough to rank', () => {
    expect(levelForVolume(500, [])).toBe(2)
    expect(levelForVolume(900, [100, 200, 300, 400, 500, 600, 700])).toBe(2)
  })

  it('places a day in its quarter of the reference', () => {
    const reference = [100, 200, 300, 400, 500, 600, 700, 800]
    expect(levelForVolume(50, reference)).toBe(1)
    expect(levelForVolume(350, reference)).toBe(2)
    expect(levelForVolume(650, reference)).toBe(3)
    expect(levelForVolume(900, reference)).toBe(4)
  })

  it('puts a run of identical days in the middle, not at the top', () => {
    expect(levelForVolume(500, Array(8).fill(500))).toBe(2)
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
  })
})
