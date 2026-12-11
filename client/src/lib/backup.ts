import { db } from '../db'
import { parseBodyweightLog, type BodyweightEntry } from './bodyweight'
import { CUSTOM_EXERCISE_PREFIX, isEquipment, isMuscleGroup } from './exerciseCatalog'
import type { CustomExercise, Routine, Workout, WorkoutSet } from '../types/workout'
import type { MessageKey } from './i18n'
import { toISODate } from './date'
import { isWeightUnit, type WeightUnit } from './units'

const FORMAT = 'lift-log-backup'
// 2 since routines arrived: a v1 build's `isWorkout` would accept a workout carrying `routineId`
// and write it into a database with no `routines` table, so the gate has to refuse it.
//
// 3 when the file carries custom exercises, and *only* then. A v2 build would restore the sets that
// reference them, drop the exercises themselves, and on its next export lose them for good — the
// "reads the data wrongly" a bump exists for. A file without any is still written as 2, so a device
// on an older build keeps accepting every backup that it can read correctly.
//
// 4 when one of those uses `assisted-machine` equipment. A v3 build refuses that file either way —
// its `isEquipment` does not know the value — but as 4 it says the file is from a newer version
// rather than that it is broken.
const BASE_VERSION = 2
const CUSTOM_EXERCISES_VERSION = 3
const ASSISTED_EQUIPMENT_VERSION = 4
// The newest this build can read.
const READABLE_VERSION = ASSISTED_EQUIPMENT_VERSION

/** The oldest format that can carry these custom exercises, so older builds keep reading what they can. */
export function backupVersion(customExercises: readonly CustomExercise[]): number {
  if (customExercises.some((exercise) => exercise.equipment === 'assisted-machine')) return ASSISTED_EQUIPMENT_VERSION
  return customExercises.length > 0 ? CUSTOM_EXERCISES_VERSION : BASE_VERSION
}

/**
 * Settings that change how stored sets are interpreted or read. Bodyweight is part of the backup
 * because without it every bodyweight set silently reads as zero volume after a restore; the
 * unit rides along so a restore doesn't hand a pounds lifter a log in kilograms.
 *
 * Optional, and each field optional within it, so backups written before either existed still
 * parse. **This does not need a format-version bump**: weights are stored in kilograms whatever
 * the unit says, so an older build reading a newer file ignores the field and is still correct.
 * A bump is for changes that would make an older build read the data *wrongly*.
 */
export interface BackupSettings {
  /** The latest weigh-in. Redundant beside `bodyweightLog`, and kept for the builds that predate it. */
  bodyweight: number | null
  /**
   * Every weigh-in. Optional for the same reason as the rest of this object, and **still no
   * version bump**: an older build reads `bodyweight` alone, which is the single value it has
   * always applied to all of history — less precise than the log, never wrong in kind.
   */
  bodyweightLog?: BodyweightEntry[]
  unit?: WeightUnit
}

export interface Backup {
  format: typeof FORMAT
  version: number
  exportedAt: string
  workouts: Workout[]
  sets: WorkoutSet[]
  /** Non-optional unlike `settings`: a restore replaces everything, so an absent field means none existed. */
  routines: Routine[]
  /** Non-optional like `routines`, and for the same reason. Absent from a file written before them. */
  customExercises: CustomExercise[]
  settings?: BackupSettings
  /**
   * Favorited catalog ids. Top-level rather than inside `BackupSettings`, whose discriminator is
   * *settings that change how stored sets are interpreted* — a favorite changes neither what a
   * stored number means nor what volume a set computed to, it is authored data of its own.
   *
   * Optional like `settings` and unlike `routines`: absent means the file predates the feature and a
   * restore must leave the device's own list alone, where an empty array is a real "none" that
   * clears it. **The format version stays 2** — an older build ignores the key and is still correct
   * in everything it does read, which is the bar `BackupSettings` above sets for a bump.
   */
  favorites?: string[]
}

export async function createBackup(settings: BackupSettings, favorites: string[]): Promise<Backup> {
  // One read transaction, so a write landing between the reads can't produce a snapshot that
  // `parseBackup` then refuses — a set without its workout, a workout without its routine.
  const [workouts, sets, routines, customExercises] = await db.transaction(
    'r',
    [db.workouts, db.sets, db.routines, db.customExercises],
    () => Promise.all([db.workouts.toArray(), db.sets.toArray(), db.routines.toArray(), db.customExercises.toArray()]),
  )
  return {
    format: FORMAT,
    version: backupVersion(customExercises),
    exportedAt: new Date().toISOString(),
    workouts,
    sets,
    routines,
    customExercises,
    settings,
    favorites,
  }
}

export function backupFilename(date = new Date()): string {
  return `lift-log-${toISODate(date)}.json`
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

export function isWorkout(value: unknown): value is Workout {
  return (
    isRecord(value) &&
    typeof value.id === 'string' &&
    typeof value.date === 'string' &&
    (value.routineId === undefined || typeof value.routineId === 'string')
  )
}

/** `{}` is valid: a prescribed set with no numbers on it. Both fields are independently optional. */
function isRoutineSetTarget(value: unknown): boolean {
  if (!isRecord(value)) return false

  const { reps, weight } = value
  if (reps !== undefined && !(Number.isInteger(reps) && (reps as number) > 0)) return false
  // Zero is a real target for a bodyweight exercise, so this floor is 0 and not 1.
  return weight === undefined || (typeof weight === 'number' && Number.isFinite(weight) && weight >= 0)
}

/**
 * A routine's targets are optional. They *are* validated where present — unlike `exerciseTypeId` —
 * because a bad number here reaches the log form as a prefill and the progress count as a
 * divisor, where `NaN` or a negative would surface as nonsense rather than as a missing drawing.
 */
function isRoutineExercise(value: unknown): value is { exerciseTypeId: string } {
  if (!isRecord(value) || typeof value.exerciseTypeId !== 'string') return false

  const { targets } = value
  return targets === undefined || (Array.isArray(targets) && targets.every(isRoutineSetTarget))
}

/**
 * Deliberately checks neither `exerciseTypeId` against the catalog nor duplicates within a routine:
 * the catalog changes between builds and neither would break a restore or hide data.
 */
export function isRoutine(value: unknown): value is Routine {
  return (
    isRecord(value) &&
    typeof value.id === 'string' &&
    typeof value.name === 'string' &&
    typeof value.createdAt === 'number' &&
    typeof value.updatedAt === 'number' &&
    Array.isArray(value.exercises) &&
    value.exercises.every(isRoutineExercise)
  )
}

export function isWorkoutSet(value: unknown): value is WorkoutSet {
  return (
    isRecord(value) &&
    typeof value.id === 'string' &&
    typeof value.workoutId === 'string' &&
    typeof value.exerciseTypeId === 'string' &&
    typeof value.weight === 'number' &&
    Number.isFinite(value.weight) &&
    value.weight >= 0 &&
    Number.isInteger(value.reps) &&
    (value.reps as number) > 0 &&
    typeof value.createdAt === 'number'
  )
}

export function isCustomExercise(value: unknown): value is CustomExercise {
  return (
    isRecord(value) &&
    typeof value.id === 'string' &&
    value.id.startsWith(CUSTOM_EXERCISE_PREFIX) &&
    typeof value.name === 'string' &&
    value.name.trim() !== '' &&
    isMuscleGroup(value.muscleGroup) &&
    isEquipment(value.equipment) &&
    typeof value.createdAt === 'number'
  )
}

/** `messageKey` is what the user is shown; extending `Error` keeps it printable by anything that
 *  catches broadly. */
export class BackupError extends Error {
  readonly messageKey: MessageKey

  constructor(message: string, messageKey: MessageKey) {
    super(message)
    this.name = 'BackupError'
    this.messageKey = messageKey
  }
}

/** The set of `items`' keys, or a `BackupError` when two share one. */
function uniqueKeys<T>(items: T[], keyOf: (item: T) => string, message: string, messageKey: MessageKey): Set<string> {
  const keys = new Set(items.map(keyOf))
  if (keys.size !== items.length) throw new BackupError(message, messageKey)
  return keys
}

/**
 * Throws a `BackupError` naming what is wrong with `raw`, or returns it parsed. `message` is
 * English, for a stack trace; `messageKey` is what the Data section renders.
 */
export function parseBackup(raw: string): Backup {
  let parsed: unknown
  try {
    parsed = JSON.parse(raw)
  } catch {
    throw new BackupError("That file isn't valid JSON.", 'backup.notJson')
  }

  if (!isRecord(parsed) || parsed.format !== FORMAT) {
    throw new BackupError("That doesn't look like a Lift Log backup.", 'backup.notABackup')
  }
  if (typeof parsed.version !== 'number' || parsed.version > READABLE_VERSION) {
    throw new BackupError('That backup was made by a newer version of Lift Log.', 'backup.newerVersion')
  }
  if (!Array.isArray(parsed.workouts) || !parsed.workouts.every(isWorkout)) {
    throw new BackupError('That backup has malformed workout records.', 'backup.badWorkouts')
  }
  if (!Array.isArray(parsed.sets) || !parsed.sets.every(isWorkoutSet)) {
    throw new BackupError('That backup has malformed set records.', 'backup.badSets')
  }
  // Absent, not just empty — pre-routine backups have no such field.
  const routines = parsed.routines === undefined ? [] : parsed.routines
  if (!Array.isArray(routines) || !routines.every(isRoutine)) {
    throw new BackupError('That backup has malformed routine records.', 'backup.badRoutines')
  }

  // Absent, not just empty — a file written before them. The prefix check is what keeps a restored
  // entry from shadowing a catalog exercise, since lookups consult the catalog first.
  const customExercises = parsed.customExercises === undefined ? [] : parsed.customExercises
  if (!Array.isArray(customExercises) || !customExercises.every(isCustomExercise)) {
    throw new BackupError('That backup has malformed custom exercises.', 'backup.badCustomExercises')
  }
  uniqueKeys(
    customExercises,
    (exercise) => exercise.id,
    'That backup has more than one custom exercise with the same id.',
    'backup.duplicateCustomExerciseId',
  )

  // Absent leaves the device's own list alone, so it can't be defaulted to `[]` here.
  const { favorites } = parsed
  if (favorites !== undefined && !(Array.isArray(favorites) && favorites.every((id) => typeof id === 'string'))) {
    throw new BackupError('That backup has a malformed favorites list.', 'backup.badFavorites')
  }

  // `workouts.date` is a unique index, so duplicates would fail mid-restore.
  uniqueKeys(
    parsed.workouts,
    (workout) => workout.date,
    'That backup has more than one workout on the same day.',
    'backup.duplicateDate',
  )

  // Duplicate primary keys would make `bulkAdd` reject mid-restore, surfacing a raw Dexie
  // BulkError instead of one of these messages.
  const workoutIds = uniqueKeys(
    parsed.workouts,
    (workout) => workout.id,
    'That backup has more than one workout with the same id.',
    'backup.duplicateWorkoutId',
  )
  uniqueKeys(
    parsed.sets,
    (workoutSet) => workoutSet.id,
    'That backup has more than one set with the same id.',
    'backup.duplicateSetId',
  )
  const routineIds = uniqueKeys(
    routines,
    (routine) => routine.id,
    'That backup has more than one routine with the same id.',
    'backup.duplicateRoutineId',
  )

  // Orphan sets would restore silently and then be invisible everywhere in the app.
  if (parsed.sets.some((workoutSet) => !workoutIds.has(workoutSet.workoutId))) {
    throw new BackupError('That backup has sets belonging to a workout it does not contain.', 'backup.orphanedSets')
  }

  // Safe to be this strict because `planStore.deleteRoutine` strips the id from every workout.
  if (parsed.workouts.some((workout) => workout.routineId !== undefined && !routineIds.has(workout.routineId))) {
    throw new BackupError('That backup has workouts pointing at a routine it does not contain.', 'backup.orphanedRoutineRef')
  }

  return {
    format: FORMAT,
    version: parsed.version,
    exportedAt: typeof parsed.exportedAt === 'string' ? parsed.exportedAt : '',
    workouts: parsed.workouts,
    sets: parsed.sets,
    routines,
    customExercises,
    settings: parseSettings(parsed.settings),
    // Ids are deliberately unchecked against the catalog, like `exerciseTypeId`: one this build has
    // never heard of simply doesn't render, and dropping it would lose a favorite on a round trip
    // through an older build.
    ...(favorites !== undefined ? { favorites: favorites as string[] } : {}),
  }
}

/** Returns `undefined` for backups written before settings were included, so a restore leaves them alone. */
function parseSettings(value: unknown): BackupSettings | undefined {
  if (!isRecord(value)) return undefined
  const { bodyweight, unit } = value
  const bodyweightLog = parseBodyweightLog(value.bodyweightLog)
  return {
    bodyweight: typeof bodyweight === 'number' && Number.isFinite(bodyweight) && bodyweight > 0 ? bodyweight : null,
    ...(bodyweightLog ? { bodyweightLog } : {}),
    // Absent rather than defaulted: a file with no unit must leave the device's own setting be.
    ...(isWeightUnit(unit) ? { unit } : {}),
  }
}

/**
 * Files written before workouts were keyed by date carry random ids. `parseBackup` has already
 * refused orphans and repeated dates, so every set finds its day.
 */
export function keyWorkoutsByDate(backup: Pick<Backup, 'workouts' | 'sets'>): Pick<Backup, 'workouts' | 'sets'> {
  const dateOf = new Map(backup.workouts.map((workout) => [workout.id, workout.date]))
  return {
    workouts: backup.workouts.map((workout) => ({ ...workout, id: workout.date })),
    sets: backup.sets.map((workoutSet) => ({ ...workoutSet, workoutId: dateOf.get(workoutSet.workoutId) ?? workoutSet.workoutId })),
  }
}

/** Replaces all stored data with the backup's contents. Signed in, that replacement syncs to every device. */
export async function restoreBackup(backup: Backup): Promise<void> {
  const { workouts, sets } = keyWorkoutsByDate(backup)
  await db.transaction('rw', [db.workouts, db.sets, db.routines, db.customExercises], async () => {
    await Promise.all([db.workouts.clear(), db.sets.clear(), db.routines.clear(), db.customExercises.clear()])
    await Promise.all([
      // `bulkPut`, not `bulkAdd`: change tracking treats adding a workout as a weak, stamp-0 change
      // meant for the bare day `loadToday` creates, and a restored plan has to win everywhere.
      db.workouts.bulkPut(workouts),
      db.sets.bulkAdd(sets),
      db.routines.bulkAdd(backup.routines),
      db.customExercises.bulkAdd(backup.customExercises),
    ])
  })
}

/**
 * Clears the log, not the device: favorites, bodyweight and the unit are preferences and survive.
 * The lifter's own exercises go with the log — they exist to be logged against.
 */
export async function clearAllData(): Promise<void> {
  await db.transaction('rw', [db.workouts, db.sets, db.routines, db.customExercises], async () => {
    await Promise.all([db.workouts.clear(), db.sets.clear(), db.routines.clear(), db.customExercises.clear()])
  })
}
