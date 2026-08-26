import type { Workout, WorkoutSet } from '../types/workout'
import { parseISODate, toISODate } from './date'
import type { DailyActivity } from './dailyActivity'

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

export interface MaxWeightPoint {
  date: string
  maxWeight: number
}

export function maxWeightSeries(sets: WorkoutSet[], workoutsById: Map<string, Workout>): MaxWeightPoint[] {
  const maxByDate = new Map<string, number>()

  for (const workoutSet of sets) {
    const workout = workoutsById.get(workoutSet.workoutId)
    if (!workout) continue
    maxByDate.set(workout.date, Math.max(maxByDate.get(workout.date) ?? 0, workoutSet.weight))
  }

  return [...maxByDate.entries()]
    .map(([date, maxWeight]) => ({ date, maxWeight }))
    .sort((a, b) => a.date.localeCompare(b.date))
}
