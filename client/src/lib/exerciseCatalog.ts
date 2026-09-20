import { EXERCISE_ART_IMAGES } from '../assets/exercises/art/index'
import { FALLBACK_ART, UNKNOWN_ART, type ExerciseArt } from '../assets/exercises/fallback'
import { EXERCISE_CATALOG } from '../data/exercises'
import type { Equipment, ExerciseType, MuscleGroup } from '../types/workout'
import type { LocaleCatalog, MessageKey } from './i18n'

const EXERCISES_BY_ID = new Map(EXERCISE_CATALOG.map((exercise) => [exercise.id, exercise]))

export function getExercise(id: string): ExerciseType | undefined {
  return EXERCISES_BY_ID.get(id)
}

/**
 * The name to show for an exercise, in the language being read.
 *
 * The **catalog entry is the English name** — `catalog.exercises` is an override map, empty for
 * English, so the 83 names ship once rather than twice. An id the active catalog has not
 * translated falls through to the English name, which is a far better screen than a blank or a
 * key: a Spanish user meeting an exercise added in a later build sees it in English rather than
 * losing the row.
 *
 * Still falls back rather than throwing, for the original reason: a restored backup can carry ids
 * this build has never heard of, because `lib/backup.ts` deliberately does not validate them.
 */
export function exerciseName(id: string, catalog: LocaleCatalog): string {
  const override = catalog.exercises[id]
  if (override !== undefined) return override
  return getExercise(id)?.name ?? catalog.messages['exercise.unknown']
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

/*
 * `EQUIPMENT_LABELS` and `MUSCLE_GROUP_LABELS` used to be spelled out here. They are catalog keys
 * now — `equipment.<id>` and `muscle.<id>` — because they are words on screen rather than data,
 * and a `Record<Equipment, string>` has nowhere to put a second language. The **orders** below
 * are the data that survives: `MUSCLE_GROUPS` was previously read off the label record's key
 * order, which made a display concern load-bearing for the muscle split's row order.
 */

export const EQUIPMENT: Equipment[] = [
  'barbell',
  'dumbbell',
  'kettlebell',
  'machine',
  'smith-machine',
  'cable',
  'bodyweight',
  'pull-up-bar',
  'dip-station',
  'ab-wheel',
  'plyo-box',
]

export const MUSCLE_GROUPS: MuscleGroup[] = ['chest', 'back', 'legs', 'shoulders', 'arms', 'core', 'full-body']

/* No cast: `equipment.${Equipment}` is a union of literal types, so these compile only while
 * every id has a matching catalog key. Adding equipment without its label is a build error. */
export function equipmentKey(equipment: Equipment): MessageKey {
  return `equipment.${equipment}`
}

export function muscleKey(muscleGroup: MuscleGroup): MessageKey {
  return `muscle.${muscleGroup}`
}

/** The equipment an exercise uses, as a message key, or null for an id off the catalog. */
export function equipmentKeyFor(id: string): MessageKey | null {
  const equipment = getExercise(id)?.equipment
  return equipment ? equipmentKey(equipment) : null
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
