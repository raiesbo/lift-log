import type { WorkoutSet } from '../types/workout'
import { isBodyweightExercise } from './exerciseCatalog'
import { formatWeight, type WeightUnit } from './units'

/** Total load moved by a set, in kg. Bodyweight sets add the user's bodyweight (0 if unset). */
export function effectiveLoad(workoutSet: WorkoutSet, bodyweight: number | null): number {
  if (!isBodyweightExercise(workoutSet.exerciseTypeId)) return workoutSet.weight
  return (bodyweight ?? 0) + workoutSet.weight
}

/**
 * Display form: '80kg' | '225lb' | 'BW' | 'BW+10kg'. Deliberately independent of the bodyweight
 * *setting*, so a set reads correctly whether or not one has been configured — but not of the
 * unit, which is what the reader is looking at. `weight` is always kilograms; see `lib/units.ts`.
 *
 * The bodyweight mark is a parameter rather than a message key: this composes a figure nine call
 * sites print inline, so returning something for them to assemble would push formatting into nine
 * components. Spanish passes 'PC' — two characters, like 'BW', so no row reflows.
 */
export function formatLoad(
  exerciseTypeId: string,
  weight: number,
  unit: WeightUnit,
  bodyweightTerm = 'BW',
): string {
  if (!isBodyweightExercise(exerciseTypeId)) return formatWeight(weight, unit)
  return weight > 0 ? `${bodyweightTerm}+${formatWeight(weight, unit)}` : bodyweightTerm
}
