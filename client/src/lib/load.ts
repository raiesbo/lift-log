import type { WorkoutSet } from '../types/workout'
import { isBodyweightExercise, loadModelOf } from './exerciseCatalog'
import { formatWeight, type WeightUnit } from './units'

/**
 * Total load moved by a set, in kg. Bodyweight sets add the user's bodyweight; assisted sets are
 * the bodyweight less the help. Either reads as 0 bodyweight when none is set, so an assisted set
 * then moves nothing rather than crediting the counterweight as load.
 */
export function effectiveLoad(workoutSet: WorkoutSet, bodyweight: number | null): number {
  switch (loadModelOf(workoutSet.exerciseTypeId)) {
    case 'bodyweight':
      return (bodyweight ?? 0) + workoutSet.weight
    case 'assisted':
      return Math.max(0, (bodyweight ?? 0) - workoutSet.weight)
    case 'external':
      return workoutSet.weight
  }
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
