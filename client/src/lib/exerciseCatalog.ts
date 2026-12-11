import { EXERCISE_ART_IMAGES } from '../assets/exercises/art/index'
import { FALLBACK_ART, UNKNOWN_ART, type ExerciseArt } from '../assets/exercises/fallback'
import { EXERCISE_CATALOG } from '../data/exercises'
import type { CustomExercise, Equipment, ExerciseType, MuscleGroup } from '../types/workout'
import { groupBy } from './groupBy'
import type { LocaleCatalog, MessageKey } from './i18n'

const CATALOG_BY_ID = new Map(EXERCISE_CATALOG.map((exercise) => [exercise.id, exercise]))

/**
 * Prefixes every custom exercise id, so one can never collide with a catalog id — those are
 * human-readable words, and a later build adding `'landmine-press'` must not shadow a lifter's own.
 */
export const CUSTOM_EXERCISE_PREFIX = 'custom-'

/*
 * The lifter's own exercises, as a synchronous registry beside the static catalog. Every lookup in
 * this module — and the load math, the records and the volume split that call them — is synchronous
 * and pure, and asking each to await Dexie would ripple through half the app. So Dexie stays the
 * source of truth and this is its cache: `customExerciseStore` fills it before the first render and
 * rewrites it on every change. Nothing else may call `registerCustomExercises`.
 */
let customById = new Map<string, CustomExercise>()
let everyExercise: readonly ExerciseType[] = EXERCISE_CATALOG

export function registerCustomExercises(exercises: readonly CustomExercise[]): void {
  customById = new Map(exercises.map((exercise) => [exercise.id, exercise]))
  everyExercise = [...EXERCISE_CATALOG, ...exercises]
}

/** The catalog, then the lifter's own in the order they were added. */
export function allExercises(): readonly ExerciseType[] {
  return everyExercise
}

export function getExercise(id: string): ExerciseType | undefined {
  return CATALOG_BY_ID.get(id) ?? customById.get(id)
}

export function isCustomExercise(id: string): boolean {
  return customById.has(id)
}

export function isCatalogExercise(id: string): boolean {
  return CATALOG_BY_ID.has(id)
}

/**
 * The catalog entry *is* the English name; `catalog.exercises` is an override map, so an
 * untranslated id falls through to English rather than to a blank. Falls back rather than
 * throwing: a restored backup can carry ids this build has never heard of.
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
 * What a set's weight measures, which decides what counts as progress. `'external'` is load on
 * the bar or stack, and also the apparatus-tagged exercises — a logged pull-up weight may be added
 * load or total, but heavier is stronger either way. `'bodyweight'` is added load on top of the
 * body. `'assisted'` is the counterweight a machine takes off, so **less is stronger**, and a
 * record or a volume read the plain way would credit the lifter for needing more help.
 */
export type LoadModel = 'external' | 'bodyweight' | 'assisted'

export function loadModelOfEquipment(equipment: Equipment): LoadModel {
  if (equipment === 'bodyweight') return 'bodyweight'
  if (equipment === 'assisted-machine') return 'assisted'
  return 'external'
}

/** An id off the catalog reads as external, like everywhere else an exercise is unknown. */
export function loadModelOf(id: string): LoadModel {
  const equipment = getExercise(id)?.equipment
  return equipment ? loadModelOfEquipment(equipment) : 'external'
}

/** Always returns something: an unknown id falls back to a plain body, a known one to its muscle group. */
export function getExerciseArt(id: string): ExerciseArt {
  const muscleGroup = getExercise(id)?.muscleGroup
  return muscleGroup ? FALLBACK_ART[muscleGroup] : UNKNOWN_ART
}

/** SVG source to inline, or null when there is none. `getExerciseArt` is the floor under this. */
export function getExerciseArtImage(id: string): string | null {
  return EXERCISE_ART_IMAGES[id] ?? null
}

/* The labels are catalog keys (`equipment.<id>`, `muscle.<id>`); these arrays are the orders that
 * are data. `MUSCLE_GROUPS` sets the muscle split's row order. */

export const EQUIPMENT: Equipment[] = [
  'barbell',
  'dumbbell',
  'kettlebell',
  'machine',
  'assisted-machine',
  'smith-machine',
  'cable',
  'bodyweight',
  'pull-up-bar',
  'dip-station',
  'ab-wheel',
  'plyo-box',
  'sled',
  'resistance-band',
]

export const MUSCLE_GROUPS: MuscleGroup[] = ['chest', 'back', 'legs', 'shoulders', 'arms', 'core', 'full-body']

export function isMuscleGroup(value: unknown): value is MuscleGroup {
  return MUSCLE_GROUPS.includes(value as MuscleGroup)
}

export function isEquipment(value: unknown): value is Equipment {
  return EQUIPMENT.includes(value as Equipment)
}

/* No cast: the template literal is a union of literals, so adding equipment without its catalog
 * label is a build error. */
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

export function groupExercisesByMuscle(exercises: readonly ExerciseType[] = allExercises()) {
  return groupBy(exercises, (exercise) => exercise.muscleGroup)
}

/**
 * The favorited entries, in **catalog order** rather than the order they were starred — a shortcut
 * list that reshuffles itself is not a shortcut. Filtering the catalog also drops an id this build
 * has never heard of, which is why nothing validates the stored list.
 */
export function favoriteExercises(favorites: ReadonlySet<string>): ExerciseType[] {
  return allExercises().filter((exercise) => favorites.has(exercise.id))
}

/**
 * What an exercise picker opens on. Scanning the catalog rather than the stored set gives catalog
 * order and drops an unknown id, the same way `favoriteExercises` does.
 */
export function defaultExerciseId(favorites: ReadonlySet<string>): string {
  return allExercises().find((exercise) => favorites.has(exercise.id))?.id ?? EXERCISE_CATALOG[0].id
}
