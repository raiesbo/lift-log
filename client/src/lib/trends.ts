import type { Workout, WorkoutSet } from '../types/workout'
import { addDays, parseISODate } from './date'
import type { DailyActivity } from './dailyActivity'
import { bodyweightOn, type BodyweightEntry } from './bodyweight'
import { loadModelOf } from './exerciseCatalog'
import { effectiveLoad } from './load'
import { estimatedOneRepMax } from './records'

/** The weeks the weekly chart covers, this one included. Inside History's initial six-month read, so the
 *  chart never depends on how far back the calendar has been paged. */
export const WEEKLY_TREND_WEEKS = 12

export interface TrendPoint {
  periodStart: string
  volume: number
  workoutCount: number
  /** The week `today` falls in, still being trained — its total is a floor, not a result. */
  current: boolean
}

/** Monday, like the calendar's rows, so a bar and a row of squares are the same seven days. */
export function weekStartFor(date: string): string {
  const parsed = parseISODate(date)
  return addDays(date, -((parsed.getDay() + 6) % 7))
}

/** Never fewer: one bar is not a trend, and a month is the least there is to read it against. */
export const WEEKLY_TREND_MIN_WEEKS = 4

/**
 * How many weeks the weekly chart shows: back to the week of the first logged day, between the
 * minimum and the full window. Weeks before a log began are not weeks skipped, and drawn as zeros
 * they told a lifter in their first week that they had missed eleven. `null` means the first day is
 * not known to be recent — older history exists — so the window is full.
 */
export function weeklyTrendWeeks(firstLogged: string | null, today: string): number {
  if (!firstLogged) return WEEKLY_TREND_WEEKS
  const days = (parseISODate(weekStartFor(today)).getTime() - parseISODate(weekStartFor(firstLogged)).getTime()) / 86_400_000
  const weeks = Math.round(days / 7) + 1
  return Math.min(WEEKLY_TREND_WEEKS, Math.max(WEEKLY_TREND_MIN_WEEKS, weeks))
}

/** The first day of the weekly window: the Monday `weeks - 1` weeks before this one. Shared with the
 *  progress chart's range, so the two charts stacked on History cover the same days. */
export function weeklyWindowStart(today: string, weeks = WEEKLY_TREND_WEEKS): string {
  return addDays(weekStartFor(today), -7 * (weeks - 1))
}

/**
 * The last `weeks` weeks up to `today`, **every one of them present**. A week with no training is a
 * zero, not a missing point: skipping it would draw a two-week break as an unbroken run, and a
 * frequency that could never read zero.
 */
export function weeklyTrend(activities: DailyActivity[], today: string, weeks = WEEKLY_TREND_WEEKS): TrendPoint[] {
  const currentWeek = weekStartFor(today)
  const points: TrendPoint[] = []
  const byWeek = new Map<string, TrendPoint>()

  for (let index = weeks - 1; index >= 0; index--) {
    const periodStart = addDays(currentWeek, -7 * index)
    const point = { periodStart, volume: 0, workoutCount: 0, current: index === 0 }
    points.push(point)
    byWeek.set(periodStart, point)
  }

  for (const activity of activities) {
    if (activity.date > today) continue
    const point = byWeek.get(weekStartFor(activity.date))
    if (!point) continue
    point.volume += activity.volume
    point.workoutCount += 1
  }

  return points
}

/**
 * What "getting stronger" looks like for an exercise. Bodyweight exercises progress in reps —
 * their load is a constant, so charting it draws a flat, meaningless line.
 */
export type ProgressMetric = 'weight' | 'reps'

/**
 * Reps for a bodyweight or assisted exercise, and for a loaded one never logged with any weight —
 * a lifter's unloaded pull-ups would otherwise chart as a flat line at 0. `sets` is the exercise's history.
 */
export function progressMetricFor(exerciseTypeId: string, sets: readonly Pick<WorkoutSet, 'weight'>[]): ProgressMetric {
  if (loadModelOf(exerciseTypeId) !== 'external') return 'reps'
  return sets.length > 0 && sets.every((workoutSet) => workoutSet.weight === 0) ? 'reps' : 'weight'
}

export interface ProgressPoint {
  date: string
  value: number
  /** Best estimated one-rep max that day, weighted exercises only. Absent on a day of only high-rep sets. */
  e1rm?: number
  /**
   * A weight-chart day of only unloaded sets (pull-ups with nothing added). It was trained, so it
   * counts as a session in the window, but a 0kg point would draw a lift nobody did, so it is not plotted.
   */
  unloaded?: true
}

/** Best set per day, by `metric`. `sets` is expected to be a single exercise's history. */
export function progressSeries(
  sets: WorkoutSet[],
  workoutsById: Map<string, Workout>,
  metric: ProgressMetric,
  bodyweightLog: readonly BodyweightEntry[],
): ProgressPoint[] {
  const maxByDate = new Map<string, number>()

  for (const workoutSet of sets) {
    const workout = workoutsById.get(workoutSet.workoutId)
    if (!workout) continue
    const value =
      metric === 'reps' ? workoutSet.reps : effectiveLoad(workoutSet, bodyweightOn(bodyweightLog, workout.date))
    maxByDate.set(workout.date, Math.max(maxByDate.get(workout.date) ?? 0, value))
  }

  return [...maxByDate.entries()]
    .map(([date, value]): ProgressPoint => (metric === 'weight' && value <= 0 ? { date, value, unloaded: true } : { date, value }))
    .sort((a, b) => a.date.localeCompare(b.date))
}

/** Best estimated one-rep max per day. Days with no set in the estimate's rep range are absent. */
export function oneRepMaxSeries(sets: WorkoutSet[], workoutsById: Map<string, Workout>): Map<string, number> {
  const maxByDate = new Map<string, number>()

  for (const workoutSet of sets) {
    const workout = workoutsById.get(workoutSet.workoutId)
    const estimate = estimatedOneRepMax(workoutSet.weight, workoutSet.reps)
    if (!workout || estimate === null) continue
    maxByDate.set(workout.date, Math.max(maxByDate.get(workout.date) ?? 0, estimate))
  }

  return maxByDate
}
