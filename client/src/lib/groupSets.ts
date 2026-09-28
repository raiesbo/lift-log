import type { WorkoutSet } from '../types/workout'
import { groupBy } from './groupBy'

export interface ExerciseGroup {
  exerciseTypeId: string
  sets: WorkoutSet[]
}

/** Groups in the order the exercises were first logged. */
export function groupSetsByExercise(sets: WorkoutSet[]): ExerciseGroup[] {
  return [...groupBy(sets, (workoutSet) => workoutSet.exerciseTypeId)].map(([exerciseTypeId, groupSets]) => ({
    exerciseTypeId,
    sets: groupSets,
  }))
}
