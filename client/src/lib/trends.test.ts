import { describe, expect, it } from 'vitest'
import type { Workout, WorkoutSet } from '../types/workout'
import type { DailyActivity } from './dailyActivity'
import {
  oneRepMaxSeries,
  progressMetricFor,
  progressSeries,
  weekStartFor,
  weeklyTrend,
  weeklyTrendWeeks,
} from './trends'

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

describe('progressSeries on a mixed loaded and unloaded history', () => {
  it('marks a day of only unloaded sets on the weight chart rather than plotting it at 0', () => {
    const workouts = new Map([
      ['w1', workout('w1', '2026-03-02')],
      ['w2', workout('w2', '2026-03-09')],
    ])
    const sets = [set('a', 'w1', 'pull-up', 0, 10), set('b', 'w2', 'pull-up', 10, 5), set('c', 'w2', 'pull-up', 0, 12)]

    expect(progressSeries(sets, workouts, 'weight', [])).toEqual([
      { date: '2026-03-02', value: 0, unloaded: true },
      { date: '2026-03-09', value: 10 },
    ])
    expect(progressSeries(sets, workouts, 'reps', [])).toEqual([
      { date: '2026-03-02', value: 10 },
      { date: '2026-03-09', value: 12 },
    ])
  })
})

describe('progressMetricFor', () => {
  it('charts reps for bodyweight and assisted exercises', () => {
    expect(progressMetricFor('push-up', [{ weight: 10 }])).toBe('reps')
    expect(progressMetricFor('assisted-pull-up', [{ weight: 30 }])).toBe('reps')
  })

  it('charts reps for a loaded exercise only while nothing has been logged with weight', () => {
    expect(progressMetricFor('pull-up', [{ weight: 0 }, { weight: 0 }])).toBe('reps')
    expect(progressMetricFor('pull-up', [{ weight: 0 }, { weight: 10 }])).toBe('weight')
    expect(progressMetricFor('squat', [])).toBe('weight')
  })
})

describe('weekStartFor', () => {
  it('starts the week on Monday, like the calendar', () => {
    // 2026-03-02 is a Monday, 2026-03-08 a Sunday.
    expect(weekStartFor('2026-03-02')).toBe('2026-03-02')
    expect(weekStartFor('2026-03-08')).toBe('2026-03-02')
    expect(weekStartFor('2026-03-09')).toBe('2026-03-09')
  })
})

describe('weeklyTrendWeeks', () => {
  it('starts at the week of the first logged day', () => {
    // 2026-09-25 is a Friday; 2026-08-03 is a Monday eight weeks before its week.
    expect(weeklyTrendWeeks('2026-08-05', '2026-09-25')).toBe(8)
  })

  it('shows at least four weeks in a first week', () => {
    expect(weeklyTrendWeeks('2026-09-24', '2026-09-25')).toBe(4)
  })

  it('caps at the full window, and uses it when older history exists', () => {
    expect(weeklyTrendWeeks('2025-01-01', '2026-09-25')).toBe(12)
    expect(weeklyTrendWeeks(null, '2026-09-25')).toBe(12)
  })
})

describe('weeklyTrend', () => {
  it('covers every week up to today, the untrained ones as zeros', () => {
    const points = weeklyTrend([activity('2026-03-03', 100), activity('2026-03-19', 40)], '2026-03-19', 3)

    expect(points).toEqual([
      { periodStart: '2026-03-02', volume: 100, workoutCount: 1, current: false },
      { periodStart: '2026-03-09', volume: 0, workoutCount: 0, current: false },
      { periodStart: '2026-03-16', volume: 40, workoutCount: 1, current: true },
    ])
  })

  it('sums the days of a week and ignores days outside the window', () => {
    const points = weeklyTrend(
      [activity('2026-02-20', 999), activity('2026-03-16', 50), activity('2026-03-22', 70), activity('2026-03-23', 5)],
      '2026-03-22',
      1,
    )

    expect(points).toEqual([{ periodStart: '2026-03-16', volume: 120, workoutCount: 2, current: true }])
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
