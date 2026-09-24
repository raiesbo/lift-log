import type { Workout, WorkoutSet } from '../types/workout'
import { parseISODate, toISODate } from './date'
import type { DailyActivity } from './dailyActivity'
import { bodyweightOn, type BodyweightEntry } from './bodyweight'
import { effectiveLoad } from './load'
import { estimatedOneRepMax } from './records'

export type Granularity = 'week' | 'month'

export interface TrendPoint {
  periodStart: string
  volume: number
  workoutCount: number
}

function periodStartFor(date: string, granularity: Granularity): string {
  const parsed = parseISODate(date)
  if (granularity === 'month') {
    return toISODate(new Date(parsed.getFullYear(), parsed.getMonth(), 1))
  }

  const sunday = new Date(parsed.getFullYear(), parsed.getMonth(), parsed.getDate() - parsed.getDay())
  return toISODate(sunday)
}

export function bucketActivityByPeriod(activities: DailyActivity[], granularity: Granularity): TrendPoint[] {
  const byPeriod = new Map<string, TrendPoint>()

  for (const activity of activities) {
    const periodStart = periodStartFor(activity.date, granularity)
    const point = byPeriod.get(periodStart) ?? { periodStart, volume: 0, workoutCount: 0 }
    point.volume += activity.volume
    point.workoutCount += 1
    byPeriod.set(periodStart, point)
  }

  return [...byPeriod.values()].sort((a, b) => a.periodStart.localeCompare(b.periodStart))
}

/**
 * What "getting stronger" looks like for an exercise. Bodyweight exercises progress in reps —
 * their load is a constant, so charting it draws a flat, meaningless line.
 */
export type ProgressMetric = 'weight' | 'reps'

export interface ProgressPoint {
  date: string
  value: number
  /** Best estimated one-rep max that day, weighted exercises only. Absent on a day of only high-rep sets. */
  e1rm?: number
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
    .map(([date, value]) => ({ date, value }))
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
