import type { WorkoutSet } from '../types/workout'

export interface ExerciseGroup {
  exerciseTypeId: string
  sets: WorkoutSet[]
}

export function groupSetsByExercise(sets: WorkoutSet[]): ExerciseGroup[] {
  const order: string[] = []
  const byExercise = new Map<string, WorkoutSet[]>()

  for (const workoutSet of sets) {
    let group = byExercise.get(workoutSet.exerciseTypeId)
    if (!group) {
      group = []
      byExercise.set(workoutSet.exerciseTypeId, group)
      order.push(workoutSet.exerciseTypeId)
    }
    group.push(workoutSet)
  }

  return order.map((exerciseTypeId) => ({ exerciseTypeId, sets: byExercise.get(exerciseTypeId)! }))
}
