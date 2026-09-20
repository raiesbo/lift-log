import { describe, expect, it } from 'vitest'
import type { MuscleGroup, Workout, WorkoutSet } from '../types/workout'
import { computeDailyActivity } from './dailyActivity'
import { MUSCLE_GROUPS } from './exerciseCatalog'
import { MUSCLE_VOLUME_WINDOWS, muscleVolumeBreakdown, windowStart } from './muscleVolume'

function workout(id: string, date: string): Workout {
  return { id, date }
}

function set(id: string, workoutId: string, exerciseTypeId: string, weight: number, reps: number): WorkoutSet {
  return { id, workoutId, exerciseTypeId, weight, reps, createdAt: 0 }
}

describe('computeDailyActivity muscle attribution', () => {
  it('splits a day by the catalog muscle group and still totals the same volume', () => {
    const [activity] = computeDailyActivity(
      [workout('w1', '2026-03-02')],
      [set('s1', 'w1', 'bench-press', 100, 5), set('s2', 'w1', 'squat', 120, 5), set('s3', 'w1', 'incline-bench-press', 80, 5)],
      null,
    )

    expect(activity.volumeByMuscle).toEqual({ chest: 900, legs: 600 })
    expect(activity.volume).toBe(1500)
  })

  it('leaves a set whose exercise the catalog does not know out of the split, not out of the total', () => {
    const [activity] = computeDailyActivity(
      [workout('w1', '2026-03-02')],
      [set('s1', 'w1', 'bench-press', 100, 5), set('s2', 'w1', 'exercise-from-a-newer-build', 60, 10)],
      null,
    )

    expect(activity.volumeByMuscle).toEqual({ chest: 500 })
    expect(activity.volume).toBe(1100)
  })

  it('keeps a group trained at zero volume, so an unweighted bodyweight day is not erased', () => {
    const [activity] = computeDailyActivity([workout('w1', '2026-03-02')], [set('s1', 'w1', 'push-up', 0, 20)], null)

    expect(activity.volumeByMuscle).toEqual({ chest: 0 })
  })

  it('folds bodyweight into the attributed volume', () => {
    const [activity] = computeDailyActivity([workout('w1', '2026-03-02')], [set('s1', 'w1', 'push-up', 0, 20)], 80)

    expect(activity.volumeByMuscle).toEqual({ chest: 1600 })
  })
})

describe('windowStart', () => {
  it('counts today as one of the window days', () => {
    expect(windowStart({ id: '4w', days: 7 }, '2026-03-08')).toBe('2026-03-02')
  })

  it('keeps every shipped window inside the six months history loads up front', () => {
    for (const option of MUSCLE_VOLUME_WINDOWS) expect(option.days).toBeLessThanOrEqual(182)
  })
})

describe('muscleVolumeBreakdown', () => {
  const activities = computeDailyActivity(
    [workout('w1', '2026-03-02'), workout('w2', '2026-03-09'), workout('w3', '2026-01-05')],
    [
      set('s1', 'w1', 'bench-press', 100, 5),
      set('s2', 'w2', 'squat', 100, 10),
      set('s3', 'w2', 'deadlift', 100, 5),
      set('s4', 'w3', 'bench-press', 100, 50),
    ],
    null,
  )

  function trained(activities: Parameters<typeof muscleVolumeBreakdown>[0], since: string) {
    return muscleVolumeBreakdown(activities, since).filter((slice) => slice.trained)
  }

  it('ranks trained groups heaviest first and shares them against the window total', () => {
    const slices = trained(activities, '2026-03-01')

    expect(slices.map((slice) => [slice.muscleGroup, slice.volume])).toEqual([
      ['legs', 1000],
      ['back', 500],
      ['chest', 500],
    ])
    expect(slices.map((slice) => slice.share)).toEqual([0.5, 0.25, 0.25])
  })

  it('returns every muscle group, so a group you never trained is still a row', () => {
    const slices = muscleVolumeBreakdown(activities, '2026-03-01')

    expect(slices).toHaveLength(MUSCLE_GROUPS.length)
    expect(slices.find((slice) => slice.muscleGroup === 'core')).toMatchObject({
      volume: 0,
      share: 0,
      trained: false,
    })
  })

  it('sorts untrained groups below a group trained for no load, since the zeros mean opposite things', () => {
    const bodyweightOnly = computeDailyActivity([workout('w1', '2026-03-02')], [set('s1', 'w1', 'push-up', 0, 20)], null)
    const slices = muscleVolumeBreakdown(bodyweightOnly, '2026-03-01')

    expect(slices[0]).toMatchObject({ muscleGroup: 'chest', volume: 0, trained: true })
    expect(slices.slice(1).every((slice) => !slice.trained)).toBe(true)
  })

  it('excludes days before the window, so the window is what changes the answer', () => {
    const wide = muscleVolumeBreakdown(activities, '2026-01-01')
    const narrow = muscleVolumeBreakdown(activities, '2026-03-01')

    expect(wide.find((slice) => slice.muscleGroup === 'chest')?.volume).toBe(5500)
    expect(narrow.find((slice) => slice.muscleGroup === 'chest')?.volume).toBe(500)
  })

  it('orders the trained groups by volume, heaviest first', () => {
    expect(trained(activities, '2026-03-01').map((slice) => slice.muscleGroup)).toEqual(['legs', 'back', 'chest'])
  })

  it('breaks a volume tie with the supplied labels, so ties read alphabetically in the language on screen', () => {
    // Legs and shoulders on identical volume. "Legs" sorts before "Shoulders", while "Piernas"
    // sorts after "Hombros" — so the two languages genuinely disagree, and only the labeller the
    // caller supplies can settle it in the one being read.
    const tied = computeDailyActivity(
      [workout('w1', '2026-03-02')],
      [set('s1', 'w1', 'squat', 50, 10), set('s2', 'w1', 'overhead-press', 50, 10)],
      null,
    )

    const labeller = (labels: Record<string, string>) => (group: MuscleGroup) => labels[group] ?? group
    const english = muscleVolumeBreakdown(tied, '2026-03-01', labeller({ legs: 'Legs', shoulders: 'Shoulders' }))
    const spanish = muscleVolumeBreakdown(tied, '2026-03-01', labeller({ legs: 'Piernas', shoulders: 'Hombros' }))

    expect(english.slice(0, 2).map((slice) => slice.muscleGroup)).toEqual(['legs', 'shoulders'])
    expect(spanish.slice(0, 2).map((slice) => slice.muscleGroup)).toEqual(['shoulders', 'legs'])
  })

  it('marks nothing as trained when the window holds no sets', () => {
    expect(muscleVolumeBreakdown(activities, '2026-06-01').some((slice) => slice.trained)).toBe(false)
  })

  it('reports zero shares rather than NaN when the window carried no load', () => {
    const bodyweightOnly = computeDailyActivity([workout('w1', '2026-03-02')], [set('s1', 'w1', 'push-up', 0, 20)], null)
    const [slice] = muscleVolumeBreakdown(bodyweightOnly, '2026-03-01')

    expect(slice).toMatchObject({ muscleGroup: 'chest', volume: 0, share: 0 })
  })
})
