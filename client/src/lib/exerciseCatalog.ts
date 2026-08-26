import { EXERCISE_CATALOG } from '../data/exercises'
import type { ExerciseType, MuscleGroup } from '../types/workout'

const EXERCISES_BY_ID = new Map(EXERCISE_CATALOG.map((exercise) => [exercise.id, exercise]))

export function getExercise(id: string): ExerciseType | undefined {
  return EXERCISES_BY_ID.get(id)
}

/**
 * Bodyweight exercises carry no external load, so their weight is optional (a value means
 * added weight — a plate or vest). Keyed strictly off `equipment`, so pull-ups and dips —
 * tagged by apparatus — are deliberately not included.
 */
export function isBodyweightExercise(id: string): boolean {
  return getExercise(id)?.equipment === 'bodyweight'
}

export const MUSCLE_GROUP_LABELS: Record<MuscleGroup, string> = {
  chest: 'Chest',
  back: 'Back',
  legs: 'Legs',
  shoulders: 'Shoulders',
  arms: 'Arms',
  core: 'Core',
  'full-body': 'Full Body',
}

export function groupExercisesByMuscle() {
  const groups = new Map<MuscleGroup, typeof EXERCISE_CATALOG>()
  for (const exercise of EXERCISE_CATALOG) {
    const group = groups.get(exercise.muscleGroup) ?? []
    group.push(exercise)
    groups.set(exercise.muscleGroup, group)
  }
  return groups
}
