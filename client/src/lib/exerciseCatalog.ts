import { EXERCISE_ART_IMAGES } from '../assets/exercises/art/index'
import { FALLBACK_ART, UNKNOWN_ART, type ExerciseArt } from '../assets/exercises/fallback'
import { EXERCISE_CATALOG } from '../data/exercises'
import type { Equipment, ExerciseType, MuscleGroup } from '../types/workout'

const EXERCISES_BY_ID = new Map(EXERCISE_CATALOG.map((exercise) => [exercise.id, exercise]))

export function getExercise(id: string): ExerciseType | undefined {
  return EXERCISES_BY_ID.get(id)
}

/** Falls back rather than throwing: a restored backup can carry ids this build has never heard of. */
export function exerciseName(id: string): string {
  return getExercise(id)?.name ?? 'Unknown exercise'
}

/**
 * Bodyweight exercises carry no external load, so their weight is optional (a value means
 * added weight — a plate or vest). Keyed strictly off `equipment`, so pull-ups and dips —
 * tagged by apparatus — are deliberately not included.
 */
export function isBodyweightExercise(id: string): boolean {
  return getExercise(id)?.equipment === 'bodyweight'
}

/**
 * Always returns something: an id with no illustration falls back to its muscle group's
 * silhouette, and one the catalog has never heard of to a plain body — reachable because
 * `lib/backup.ts` doesn't validate `exerciseTypeId` against the catalog.
 */
export function getExerciseArt(id: string): ExerciseArt {
  const muscleGroup = getExercise(id)?.muscleGroup
  return muscleGroup ? FALLBACK_ART[muscleGroup] : UNKNOWN_ART
}

/**
 * The drawing for an id, as SVG source to inline, or null when there is none. Every catalog id
 * has one; `getExerciseArt` is the floor under this, for the ids that don't.
 */
export function getExerciseArtImage(id: string): string | null {
  return EXERCISE_ART_IMAGES[id] ?? null
}

export const EQUIPMENT_LABELS: Record<Equipment, string> = {
  barbell: 'Barbell',
  dumbbell: 'Dumbbell',
  kettlebell: 'Kettlebell',
  machine: 'Machine',
  'smith-machine': 'Smith machine',
  cable: 'Cable',
  bodyweight: 'Bodyweight',
  'pull-up-bar': 'Pull-up bar',
  'dip-station': 'Dip station',
  'ab-wheel': 'Ab wheel',
  'plyo-box': 'Plyo box',
}

export function equipmentLabel(id: string): string | null {
  const equipment = getExercise(id)?.equipment
  return equipment ? EQUIPMENT_LABELS[equipment] : null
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
