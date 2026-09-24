import { describe, expect, it } from 'vitest'
import type { Workout, WorkoutSet } from '../types/workout'
import type { DailyActivity } from './dailyActivity'
import { bucketActivityByPeriod, oneRepMaxSeries, progressSeries } from './trends'

function workout(id: string, date: string): Workout {
  return { id, date }
}

function set(id: string, workoutId: string, exerciseTypeId: string, weight: number, reps: number): WorkoutSet {
  return { id, workoutId, exerciseTypeId, weight, reps, createdAt: 0 }
}

function activity(date: string, volume: number): DailyActivity {
  return { date, workoutId: `w-${date}`, volume, setCount: 1, volumeByMuscle: { chest: volume } }
}

describe('progressSeries', () => {
  const workouts = new Map([
    ['w1', workout('w1', '2026-03-02')],
    ['w2', workout('w2', '2026-03-09')],
  ])

  it('takes the best set per day by weight', () => {
    const sets = [
      set('a', 'w1', 'squat', 100, 5),
      set('b', 'w1', 'squat', 120, 3),
      set('c', 'w2', 'squat', 110, 5),
    ]

    expect(progressSeries(sets, workouts, 'weight', [])).toEqual([
      { date: '2026-03-02', value: 120 },
      { date: '2026-03-09', value: 110 },
    ])
  })

  it('takes the best set per day by reps', () => {
    const sets = [set('a', 'w1', 'push-up', 0, 12), set('b', 'w1', 'push-up', 0, 20)]

    expect(progressSeries(sets, workouts, 'reps', [])).toEqual([{ date: '2026-03-02', value: 20 }])
  })

  it('folds bodyweight into the weight metric', () => {
    const sets = [set('a', 'w1', 'push-up', 10, 5)]

    expect(progressSeries(sets, workouts, 'weight', [{ date: '2026-03-02', weight: 80 }])).toEqual([{ date: '2026-03-02', value: 90 }])
  })

  it('folds in the bodyweight logged for each day, not the latest', () => {
    const sets = [set('a', 'w1', 'push-up', 0, 5), set('b', 'w2', 'push-up', 0, 5)]
    const log = [
      { date: '2026-03-01', weight: 80 },
      { date: '2026-03-05', weight: 78 },
    ]

    expect(progressSeries(sets, workouts, 'weight', log).map((point) => point.value)).toEqual([80, 78])
  })

  it('skips a set whose workout is missing rather than throwing', () => {
    const sets = [set('a', 'w1', 'squat', 100, 5), set('b', 'gone', 'squat', 200, 5)]

    expect(progressSeries(sets, workouts, 'weight', [])).toEqual([{ date: '2026-03-02', value: 100 }])
  })

  it('sorts by date regardless of set order', () => {
    const sets = [set('a', 'w2', 'squat', 110, 5), set('b', 'w1', 'squat', 100, 5)]

    expect(progressSeries(sets, workouts, 'weight', []).map((point) => point.date)).toEqual([
      '2026-03-02',
      '2026-03-09',
    ])
  })

  it('returns nothing for no sets', () => {
    expect(progressSeries([], workouts, 'weight', [])).toEqual([])
  })
})

describe('bucketActivityByPeriod', () => {
  it('buckets by the Sunday that starts the week', () => {
    // 2026-03-02 is a Monday, 2026-03-07 a Saturday: same week, starting Sunday 2026-03-01.
    const points = bucketActivityByPeriod([activity('2026-03-02', 100), activity('2026-03-07', 50)], 'week')

    expect(points).toEqual([{ periodStart: '2026-03-01', volume: 150, workoutCount: 2 }])
  })

  it('splits days that fall in different weeks', () => {
    const points = bucketActivityByPeriod([activity('2026-03-07', 50), activity('2026-03-08', 70)], 'week')

    expect(points.map((point) => point.periodStart)).toEqual(['2026-03-01', '2026-03-08'])
  })

  it('buckets by the first of the month', () => {
    const points = bucketActivityByPeriod(
      [activity('2026-03-02', 100), activity('2026-03-30', 50), activity('2026-04-01', 25)],
      'month',
    )

    expect(points).toEqual([
      { periodStart: '2026-03-01', volume: 150, workoutCount: 2 },
      { periodStart: '2026-04-01', volume: 25, workoutCount: 1 },
    ])
  })

  it('sorts periods chronologically regardless of input order', () => {
    const points = bucketActivityByPeriod([activity('2026-04-01', 25), activity('2026-03-02', 100)], 'month')

    expect(points.map((point) => point.periodStart)).toEqual(['2026-03-01', '2026-04-01'])
  })
})

describe('oneRepMaxSeries', () => {
  const workouts = new Map([
    ['w1', { id: 'w1', date: '2026-03-02' }],
    ['w2', { id: 'w2', date: '2026-03-09' }],
  ])

  it('takes the best estimate per day and skips days with none in range', () => {
    const sets = [
      set('a', 'w1', 'squat', 100, 5),
      set('b', 'w1', 'squat', 120, 1),
      set('c', 'w2', 'squat', 50, 20),
    ]

    expect([...oneRepMaxSeries(sets, workouts).entries()]).toEqual([['2026-03-02', 120]])
  })
})
