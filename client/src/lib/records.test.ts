import { describe, expect, it } from 'vitest'
import type { Workout, WorkoutSet } from '../types/workout'
import {
  bestOf,
  estimatedOneRepMax,
  exerciseRecords,
  isEstimateOnly,
  isRepMaxOnly,
  markRecords,
  repMaxToBeat,
  sharedRepMaxReps,
  recordBoard,
  recordKinds,
  type PersonalBest,
} from './records'

let clock = 0

function set(id: string, weight: number, reps: number, exerciseTypeId = 'squat', workoutId = 'w1'): WorkoutSet {
  return { id, workoutId, exerciseTypeId, weight, reps, createdAt: ++clock }
}

describe('estimatedOneRepMax', () => {
  it('is the weight itself for a single', () => {
    expect(estimatedOneRepMax(140, 1)).toBe(140)
  })

  it('follows Epley for a multi-rep set', () => {
    expect(estimatedOneRepMax(100, 5)).toBeCloseTo(116.667, 3)
  })

  it('has no estimate past the rep ceiling or without a load', () => {
    expect(estimatedOneRepMax(60, 13)).toBeNull()
    expect(estimatedOneRepMax(0, 5)).toBeNull()
  })
})

describe('recordKinds', () => {
  const prior: PersonalBest = { weight: 100, e1rm: 110, reps: 3, repsAtHeaviest: 3, lightest: 60, repsAtLightest: 10, unloadedReps: 0, repMaxes: [100, 100, 100] }

  it('credits a heavier set with both records', () => {
    expect(recordKinds(set('a', 105, 3), prior)).toEqual(['weight', 'e1rm'])
  })

  it('credits more reps at the same weight through the estimate alone', () => {
    expect(recordKinds(set('a', 100, 5), prior)).toEqual(['e1rm'])
  })

  it('does not credit matching the best', () => {
    expect(recordKinds(set('a', 100, 3), prior)).toEqual([])
  })

  it('measures a bodyweight exercise in reps and in added load', () => {
    const pushUps: PersonalBest = { weight: 0, e1rm: 0, reps: 20, repsAtHeaviest: 20, lightest: 0, repsAtLightest: 20, unloadedReps: 20, repMaxes: [] }
    expect(recordKinds(set('a', 0, 21, 'push-up'), pushUps)).toEqual(['reps'])
    expect(recordKinds(set('a', 10, 12, 'push-up'), pushUps)).toEqual(['weight'])
    expect(recordKinds(set('a', 0, 20, 'push-up'), pushUps)).toEqual([])
  })

  it('compares bodyweight reps at the heaviest added load, and unloaded reps against unloaded sets', () => {
    const pushUps = bestOf([set('a', 0, 20, 'push-up'), set('b', 10, 8, 'push-up')])
    expect(recordKinds(set('c', 10, 10, 'push-up'), pushUps)).toEqual(['reps'])
    expect(recordKinds(set('c', 0, 21, 'push-up'), pushUps)).toEqual(['reps'])
    expect(recordKinds(set('c', 5, 15, 'push-up'), pushUps)).toEqual([])
    expect(recordKinds(set('c', 10, 8, 'push-up'), pushUps)).toEqual([])
  })

  it('credits an unloaded pull-up with more reps than any earlier unloaded set', () => {
    const pullUps = bestOf([set('a', 0, 8, 'pull-up'), set('b', 10, 5, 'pull-up')])
    expect(recordKinds(set('c', 0, 9, 'pull-up'), pullUps)).toEqual(['reps'])
    expect(recordKinds(set('c', 0, 8, 'pull-up'), pullUps)).toEqual([])
    expect(recordKinds(set('c', 12.5, 5, 'pull-up'), pullUps)).toEqual(['weight', 'e1rm'])
  })

  it('treats the first unloaded day of a loaded exercise as a baseline', () => {
    const weightedOnly = bestOf([set('a', 10, 5, 'pull-up')])
    expect(recordKinds(set('b', 0, 12, 'pull-up'), weightedOnly)).toEqual([])
  })

  it('credits less assistance, never more, on an assisted machine', () => {
    const assisted = bestOf([set('a', 40, 8, 'assisted-pull-up'), set('b', 30, 5, 'assisted-pull-up')])
    expect(recordKinds(set('c', 25, 3, 'assisted-pull-up'), assisted)).toEqual(['weight'])
    expect(recordKinds(set('c', 50, 12, 'assisted-pull-up'), assisted)).toEqual([])
    expect(recordKinds(set('c', 30, 5, 'assisted-pull-up'), assisted)).toEqual([])
  })

  it('compares assisted reps only against sets at the least assistance', () => {
    const assisted = bestOf([set('a', 50, 12, 'assisted-pull-up'), set('b', 30, 6, 'assisted-pull-up')])
    expect(assisted?.repsAtLightest).toBe(6)
    expect(recordKinds(set('c', 30, 8, 'assisted-pull-up'), assisted)).toEqual(['reps'])
  })

  it('has nothing to beat without history', () => {
    expect(recordKinds(set('a', 200, 1), null)).toEqual([])
  })
})

describe('rep maxes', () => {
  it('holds the heaviest weight for each rep count or more, up to the cap', () => {
    const best = bestOf([set('a', 100, 3), set('b', 80, 8), set('c', 60, 15)])
    expect(best?.repMaxes).toEqual([100, 100, 100, 80, 80, 80, 80, 80, 60, 60, 60, 60])
  })

  it('ignores a set with no weight', () => {
    expect(bestOf([set('a', 0, 10, 'pull-up')])?.repMaxes).toEqual([])
  })

  it('credits the heaviest set yet at its rep count when nothing stronger applies', () => {
    const best = bestOf([set('a', 100, 3), set('b', 80, 8)])
    expect(recordKinds(set('c', 82.5, 8), best)).toEqual(['repMax'])
    expect(recordKinds(set('c', 82.5, 6), best)).toEqual(['repMax'])
  })

  it('does not credit matching the rep max, or less weight for more reps than a heavier set', () => {
    const best = bestOf([set('a', 100, 3), set('b', 80, 8)])
    expect(recordKinds(set('c', 80, 8), best)).toEqual([])
    expect(recordKinds(set('c', 95, 3), best)).toEqual([])
    expect(recordKinds(set('c', 75, 7), best)).toEqual([])
  })

  it('stays off a set that already carries a weight or estimate record', () => {
    const best = bestOf([set('a', 100, 3), set('b', 80, 8)])
    expect(recordKinds(set('c', 105, 3), best)).toEqual(['weight', 'e1rm'])
    expect(recordKinds(set('c', 90, 8), best)).toEqual(['e1rm'])
  })

  it('treats a rep count no earlier day reached as a baseline', () => {
    const best = bestOf([set('a', 100, 3)])
    expect(recordKinds(set('b', 60, 10), best)).toEqual([])
  })

  it('has no rep max past the cap', () => {
    const best = bestOf([set('a', 100, 3), set('b', 50, 15)])
    expect(recordKinds(set('c', 52.5, 13), best)).toEqual([])
    expect(recordKinds(set('c', 52.5, 12), best)).toEqual(['repMax'])
  })

  it('is kept for loaded exercises only', () => {
    const pushUps = bestOf([set('a', 10, 8, 'push-up'), set('b', 20, 3, 'push-up')])
    expect(recordKinds(set('c', 15, 8, 'push-up'), pushUps)).toEqual([])
    const assisted = bestOf([set('a', 30, 8, 'assisted-pull-up'), set('b', 20, 3, 'assisted-pull-up')])
    expect(recordKinds(set('c', 25, 8, 'assisted-pull-up'), assisted)).toEqual([])
  })

  it('arms a rep count from earlier days only, but measures against the sets before it that day', () => {
    const prior = bestOf([set('a', 100, 3), set('b', 80, 8)])
    const marks = markRecords([set('c', 60, 10), set('d', 65, 10), set('e', 82.5, 8), set('f', 82.5, 8)], prior)
    expect(marks.get('c')).toBeUndefined()
    expect(marks.get('d')).toBeUndefined()
    expect(marks.get('e')).toEqual(['repMax'])
    expect(marks.get('f')).toBeUndefined()
  })
})

describe('markRecords', () => {
  it('marks nothing on the day that sets the baseline', () => {
    expect(markRecords([set('a', 60, 5), set('b', 80, 5), set('c', 100, 5)], null).size).toBe(0)
  })

  it('marks each set that passed everything before it, including earlier sets that day', () => {
    const prior = bestOf([set('old', 100, 5)])
    const marks = markRecords([set('a', 102.5, 5), set('b', 102.5, 5), set('c', 105, 5)], prior)

    expect([...marks.keys()]).toEqual(['a', 'c'])
  })

  it('keeps a whole first unloaded day as the baseline for a loaded exercise', () => {
    const prior = bestOf([set('p', 10, 5, 'pull-up')])
    const day = [set('a', 0, 8, 'pull-up'), set('b', 0, 10, 'pull-up')]
    expect(markRecords(day, prior).size).toBe(0)
  })

  it('marks more reps after the first set of a day that sets a new least assistance', () => {
    const prior = bestOf([set('p', 40, 8, 'assisted-dip')])
    const day = [set('a', 30, 5, 'assisted-dip'), set('b', 30, 7, 'assisted-dip')]
    const marks = markRecords(day, prior)
    expect(marks.get('a')).toEqual(['weight'])
    expect(marks.get('b')).toEqual(['reps'])
  })

  it('reads the day in the order it was lifted, whatever order it arrives in', () => {
    const prior = bestOf([set('old', 100, 5)])
    const first = set('a', 105, 5)
    const second = set('b', 105, 5)

    expect([...markRecords([second, first], prior).keys()]).toEqual(['a'])
  })
})

describe('exerciseRecords', () => {
  const workouts = new Map<string, Workout>([
    ['w1', { id: 'w1', date: '2026-03-02' }],
    ['w2', { id: 'w2', date: '2026-03-09' }],
  ])

  it('finds each best and the day that holds it', () => {
    const records = exerciseRecords(
      [set('a', 120, 1, 'squat', 'w1'), set('b', 110, 5, 'squat', 'w2'), set('c', 60, 15, 'squat', 'w2')],
      workouts,
    )

    expect(records.heaviest).toEqual({ date: '2026-03-02', weight: 120, reps: 1 })
    expect(records.e1rm?.date).toBe('2026-03-09')
    expect(records.e1rm?.value).toBeCloseTo(128.333, 3)
    expect(records.mostReps).toEqual({ date: '2026-03-09', weight: 60, reps: 15 })
  })

  it('keeps the earlier day on a tie', () => {
    const records = exerciseRecords([set('a', 100, 5, 'squat', 'w2'), set('b', 100, 5, 'squat', 'w1')], workouts)
    expect(records.heaviest?.date).toBe('2026-03-02')
  })
})

describe('isEstimateOnly', () => {
  it('is true only when the estimate is the whole of the record', () => {
    expect(isEstimateOnly(['e1rm'])).toBe(true)
    expect(isEstimateOnly(['weight', 'e1rm'])).toBe(false)
    expect(isEstimateOnly(['reps'])).toBe(false)
    expect(isEstimateOnly([])).toBe(false)
  })
})

describe('repMaxToBeat', () => {
  const prior = bestOf([set('a', 100, 3), set('b', 80, 8)])!

  it('is the bar at the typed rep count', () => {
    expect(repMaxToBeat(prior, prior, 8)).toBe(80)
    expect(repMaxToBeat(prior, prior, 5)).toBe(80)
  })

  it('folds in a set earlier today', () => {
    expect(repMaxToBeat(bestOf([set('c', 82.5, 8)], prior)!, prior, 8)).toBe(82.5)
  })

  it('is absent where beating it would be a weight record', () => {
    expect(repMaxToBeat(prior, prior, 3)).toBeNull()
  })

  it('is absent for a rep count only today reached, past the cap, or not a rep count', () => {
    const today = bestOf([set('c', 60, 10)], prior)!
    expect(repMaxToBeat(today, prior, 10)).toBeNull()
    expect(repMaxToBeat(prior, prior, 13)).toBeNull()
    expect(repMaxToBeat(prior, prior, 0)).toBeNull()
    expect(repMaxToBeat(prior, prior, Number.NaN)).toBeNull()
    expect(repMaxToBeat(prior, prior, 7.5)).toBeNull()
  })
})

describe('sharedRepMaxReps', () => {
  it('names the rep count only when every rep-max mark shares it', () => {
    const sets = [set('a', 82.5, 8), set('b', 85, 6), set('c', 85, 8)]
    expect(sharedRepMaxReps(sets, new Map([['a', ['repMax']], ['c', ['repMax']], ['b', ['e1rm']]]))).toBe(8)
    expect(sharedRepMaxReps(sets, new Map([['a', ['repMax']], ['b', ['repMax']]]))).toBeNull()
    expect(sharedRepMaxReps(sets, new Map([['b', ['e1rm']]]))).toBeNull()
  })
})

describe('isRepMaxOnly', () => {
  it('is true only when every mark is a rep max', () => {
    expect(isRepMaxOnly(['repMax'])).toBe(true)
    expect(isRepMaxOnly(['e1rm', 'repMax'])).toBe(false)
    expect(isRepMaxOnly([])).toBe(false)
  })
})

describe('recordBoard', () => {
  const workouts = new Map<string, Workout>([
    ['w1', { id: 'w1', date: '2026-03-02' }],
    ['w2', { id: 'w2', date: '2026-03-09' }],
    ['w3', { id: 'w3', date: '2026-03-16' }],
  ])

  it('ranks a weighted exercise by its heaviest set and a bodyweight one by its reps', () => {
    const board = recordBoard(
      [set('a', 120, 1, 'squat', 'w1'), set('b', 0, 12, 'push-up', 'w1'), set('c', 0, 15, 'push-up', 'w2')],
      workouts,
    )
    const byId = new Map(board.map((entry) => [entry.exerciseTypeId, entry]))

    expect(byId.get('squat')?.best).toEqual({ date: '2026-03-02', weight: 120, reps: 1 })
    expect(byId.get('push-up')?.best).toEqual({ date: '2026-03-09', weight: 0, reps: 15 })
    expect(byId.get('push-up')?.e1rm).toBeNull()
  })

  it('orders by the latest day either figure moved, the estimate included', () => {
    const board = recordBoard(
      [
        set('a', 140, 1, 'deadlift', 'w2'),
        set('b', 120, 1, 'squat', 'w1'),
        set('c', 110, 5, 'squat', 'w3'),
      ],
      workouts,
    )

    expect(board.map((entry) => entry.exerciseTypeId)).toEqual(['squat', 'deadlift'])
    expect(board[0].best.date).toBe('2026-03-02')
    expect(board[0].latest).toBe('2026-03-16')
  })

  it('ranks an assisted exercise by its least assistance, with no estimate', () => {
    const board = recordBoard(
      [set('a', 50, 12, 'assisted-dip', 'w1'), set('b', 30, 6, 'assisted-dip', 'w2'), set('c', 30, 8, 'assisted-dip', 'w3')],
      workouts,
    )

    expect(board[0].best).toEqual({ date: '2026-03-16', weight: 30, reps: 8 })
    expect(board[0].e1rm).toBeNull()
  })

  it('leaves out sets whose day no longer exists', () => {
    expect(recordBoard([set('a', 100, 5, 'squat', 'gone')], workouts)).toEqual([])
  })
})
