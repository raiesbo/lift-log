import { EXERCISE_CATALOG } from '../data/exercises'
import type { MuscleGroup } from '../types/workout'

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
