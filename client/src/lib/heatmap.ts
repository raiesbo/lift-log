import { addDays, toISODate } from './date'
import type { DailyActivity } from './dailyActivity'

export type HeatLevel = 0 | 1 | 2 | 3 | 4

/** How far back a day's volume is compared. Inside History's initial read, so paging the calendar
 *  back never shifts what "a usual day" is. */
export const HEAT_REFERENCE_DAYS = 182

/**
 * Below this many trained days there is no "usual day" to be lighter or heavier than: with two, one
 * of them is the heaviest by definition. Until then every trained day takes the one middle level, and
 * the calendar says when shading starts instead of showing a key that means nothing yet.
 */
export const HEAT_MIN_DAYS = 8

export function isHeatRanked(reference: number[]): boolean {
  return reference.length >= HEAT_MIN_DAYS
}

/**
 * The trained days a day is ranked against: the last `HEAT_REFERENCE_DAYS` up to today, sorted.
 *
 * **Ranked, not scaled.** Scaled to the month's heaviest day, a steady block put every square on the
 * top step — the colour said "trained" and nothing else, and a light month read as hot as a heavy
 * one. A rank against one fixed stretch of your own history is comparable across months.
 */
export function heatReference(activities: DailyActivity[], today: string): number[] {
  const from = addDays(today, -HEAT_REFERENCE_DAYS)
  return activities
    .filter((activity) => activity.date > from && activity.date <= today && activity.volume > 0)
    .map((activity) => activity.volume)
    .sort((a, b) => a - b)
}

/** How many of `sorted` pass `test`, which must hold for a prefix of it. */
function prefixLength(sorted: number[], test: (value: number) => boolean): number {
  let low = 0
  let high = sorted.length
  while (low < high) {
    const mid = (low + high) >> 1
    if (test(sorted[mid])) low = mid + 1
    else high = mid
  }
  return low
}

/**
 * Level 0 means "nothing logged that day" — a day with sets always lands on 1-4, even when its
 * volume is zero (bodyweight-only sessions with no bodyweight configured), so a logged workout
 * is never rendered as a rest day.
 *
 * The level is the day's quarter of `reference`, ties counted half below and half above, so a run
 * of identical days sits in the middle rather than all at the top or all at the bottom.
 */
export function levelForVolume(volume: number, reference: number[]): HeatLevel {
  if (volume <= 0) return 1
  if (!isHeatRanked(reference)) return 2
  const below = prefixLength(reference, (value) => value < volume)
  const atMost = prefixLength(reference, (value) => value <= volume)
  const rank = (below + atMost) / 2 / reference.length
  return Math.min(4, Math.max(1, Math.ceil(rank * 4))) as HeatLevel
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
