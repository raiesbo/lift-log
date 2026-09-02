import { describe, expect, it } from 'vitest'
import type { WorkoutSet } from '../types/workout'
import { groupSetsByExercise } from './groupSets'

function set(id: string, exerciseTypeId: string): WorkoutSet {
  return { id, workoutId: 'w1', exerciseTypeId, weight: 100, reps: 5, createdAt: 0 }
}

describe('groupSetsByExercise', () => {
  it('returns nothing for no sets', () => {
    expect(groupSetsByExercise([])).toEqual([])
  })

  it('groups interleaved sets while keeping first-appearance order', () => {
    const groups = groupSetsByExercise([
      set('a', 'squat'),
      set('b', 'bench-press'),
      set('c', 'squat'),
      set('d', 'bench-press'),
    ])

    expect(groups.map((group) => group.exerciseTypeId)).toEqual(['squat', 'bench-press'])
    expect(groups[0].sets.map((s) => s.id)).toEqual(['a', 'c'])
    expect(groups[1].sets.map((s) => s.id)).toEqual(['b', 'd'])
  })

  it('preserves set order within a group', () => {
    const groups = groupSetsByExercise([set('a', 'squat'), set('b', 'squat'), set('c', 'squat')])
    expect(groups).toHaveLength(1)
    expect(groups[0].sets.map((s) => s.id)).toEqual(['a', 'b', 'c'])
  })
})
