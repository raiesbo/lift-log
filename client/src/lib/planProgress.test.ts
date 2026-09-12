import { describe, expect, it } from 'vitest'
import { planDoneCount, planProgress } from './planProgress'
import type { RoutineExercise, WorkoutSet } from '../types/workout'

function set(exerciseTypeId: string, id: string): WorkoutSet {
  return { id, workoutId: 'w1', exerciseTypeId, weight: 100, reps: 5, createdAt: 1 }
}
const sets = (exerciseTypeId: string, count: number) =>
  Array.from({ length: count }, (_, i) => set(exerciseTypeId, `s${i}`))

const squat: RoutineExercise = {
  exerciseTypeId: 'squat',
  targets: [{ reps: 12, weight: 60 }, { reps: 10, weight: 70 }, { reps: 8, weight: 80 }],
}
const bench: RoutineExercise = { exerciseTypeId: 'bench-press' }
/** "Three sets of dips, numbers unspecified" — a real prescription. */
const dips: RoutineExercise = { exerciseTypeId: 'chest-dip', targets: [{}, {}, {}] }

describe('planProgress', () => {
  it('counts an untargeted exercise as done on its first set', () => {
    expect(planProgress([bench], [set('bench-press', 'a')])[0]).toEqual({
      exerciseTypeId: 'bench-press',
      logged: 1,
      targetSets: null,
      done: true,
      nextTarget: null,
    })
  })

  it('takes the prescribed set count from the targets array length', () => {
    expect(planProgress([squat], [])[0].targetSets).toBe(3)
    expect(planProgress([dips], [])[0].targetSets).toBe(3)
  })

  it('treats an empty targets array as no prescription at all', () => {
    const entry = planProgress([{ exerciseTypeId: 'squat', targets: [] }], [])[0]
    expect(entry).toMatchObject({ targetSets: null, nextTarget: null })
  })

  it('holds pending until the prescribed count is reached', () => {
    expect(planProgress([squat], sets('squat', 2))[0].done).toBe(false)
    expect(planProgress([squat], sets('squat', 3))[0].done).toBe(true)
  })

  it('never un-does an exercise for exceeding its target', () => {
    expect(planProgress([squat], sets('squat', 5))[0]).toMatchObject({ logged: 5, done: true })
  })

  describe('nextTarget — what the log form gets prefilled with', () => {
    it('walks the prescription one set at a time', () => {
      expect(planProgress([squat], sets('squat', 0))[0].nextTarget).toEqual({ reps: 12, weight: 60 })
      expect(planProgress([squat], sets('squat', 1))[0].nextTarget).toEqual({ reps: 10, weight: 70 })
      expect(planProgress([squat], sets('squat', 2))[0].nextTarget).toEqual({ reps: 8, weight: 80 })
    })

    it('holds the last target past the end of the prescription', () => {
      expect(planProgress([squat], sets('squat', 3))[0].nextTarget).toEqual({ reps: 8, weight: 80 })
      expect(planProgress([squat], sets('squat', 9))[0].nextTarget).toEqual({ reps: 8, weight: 80 })
    })

    it('is an empty target for a set-count-only prescription, not null', () => {
      expect(planProgress([dips], [])[0].nextTarget).toEqual({})
    })
  })

  it('ignores sets for exercises the routine does not list, and keeps routine order', () => {
    const progress = planProgress([squat, bench], [set('deadlift', 'a')])
    expect(progress.map((entry) => entry.exerciseTypeId)).toEqual(['squat', 'bench-press'])
    expect(progress[0]).toMatchObject({ logged: 0, done: false })
  })
})

describe('planDoneCount', () => {
  it('counts only the finished ones', () => {
    const logged = [...sets('squat', 3), set('bench-press', 'b')]
    expect(planDoneCount(planProgress([squat, bench, dips], logged))).toBe(2)
  })
})
