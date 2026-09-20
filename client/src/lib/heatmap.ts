import { toISODate } from './date'
import type { DailyActivity } from './dailyActivity'

export type HeatLevel = 0 | 1 | 2 | 3 | 4

/**
 * Level 0 means "nothing logged that day" — a day with sets always lands on 1-4, even when its
 * volume is zero (bodyweight-only sessions with no bodyweight configured), so a logged workout
 * is never rendered as a rest day.
 */
export function levelForVolume(volume: number, maxVolumeInRange: number): HeatLevel {
  if (maxVolumeInRange <= 0 || volume <= 0) return 1
  const level = Math.ceil((volume / maxVolumeInRange) * 4)
  return Math.min(4, Math.max(1, level)) as HeatLevel
}

export interface DayCell {
  date: string
  activity: DailyActivity | null
}

/** No `label`: naming the month is locale-dependent, and a pure grid builder is the wrong place
 *  to hold a translated string. `CalendarHeatmap` formats `year`/`month` at render. */
export interface MonthGrid {
  year: number
  month: number
  weeks: (DayCell | null)[][]
}

export function buildMonthGrid(activities: DailyActivity[], year: number, month: number): MonthGrid {
  const activityByDate = new Map(activities.map((activity) => [activity.date, activity]))
  const daysInMonth = new Date(year, month + 1, 0).getDate()
  // The grid runs Monday-first, so Sunday (getDay() === 0) is the last column, not the first.
  const firstWeekday = (new Date(year, month, 1).getDay() + 6) % 7

  const cells: (DayCell | null)[] = Array(firstWeekday).fill(null)
  for (let day = 1; day <= daysInMonth; day++) {
    const date = toISODate(new Date(year, month, day))
    cells.push({ date, activity: activityByDate.get(date) ?? null })
  }
  while (cells.length % 7 !== 0) cells.push(null)

  const weeks: (DayCell | null)[][] = []
  for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7))

  return { year, month, weeks }
}
