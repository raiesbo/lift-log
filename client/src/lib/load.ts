import type { WorkoutSet } from '../types/workout'
import { isBodyweightExercise } from './exerciseCatalog'

/** Total load moved by a set, in kg. Bodyweight sets add the user's bodyweight (0 if unset). */
export function effectiveLoad(workoutSet: WorkoutSet, bodyweight: number | null): number {
  if (!isBodyweightExercise(workoutSet.exerciseTypeId)) return workoutSet.weight
  return (bodyweight ?? 0) + workoutSet.weight
}

/**
 * Display form: '80kg' | 'BW' | 'BW+10kg'. Deliberately independent of the bodyweight
 * setting, so a set reads correctly whether or not one has been configured.
 */
export function formatLoad(exerciseTypeId: string, weight: number): string {
  if (!isBodyweightExercise(exerciseTypeId)) return `${weight}kg`
  return weight > 0 ? `BW+${weight}kg` : 'BW'
}
