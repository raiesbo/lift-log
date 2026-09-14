import type { WorkoutSet } from '../types/workout'

export interface ExerciseGroup {
  exerciseTypeId: string
  sets: WorkoutSet[]
}

/** Groups in the order the exercises were first logged, which a `Map` gives us for free. */
export function groupSetsByExercise(sets: WorkoutSet[]): ExerciseGroup[] {
  const byExercise = new Map<string, WorkoutSet[]>()

  for (const workoutSet of sets) {
    const group = byExercise.get(workoutSet.exerciseTypeId)
    if (group) group.push(workoutSet)
    else byExercise.set(workoutSet.exerciseTypeId, [workoutSet])
  }

  return [...byExercise].map(([exerciseTypeId, groupSets]) => ({ exerciseTypeId, sets: groupSets }))
}
