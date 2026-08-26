import { db } from '../db'
import type { Workout, WorkoutSet } from '../types/workout'
import { toISODate } from './date'

const FORMAT = 'lift-log-backup'
const VERSION = 1

/**
 * Settings that change how stored sets are interpreted. Bodyweight is part of the backup
 * because without it every bodyweight set silently reads as zero volume after a restore.
 * Optional so backups written before this field still parse.
 */
export interface BackupSettings {
  bodyweight: number | null
}

export interface Backup {
  format: typeof FORMAT
  version: number
  exportedAt: string
  workouts: Workout[]
  sets: WorkoutSet[]
  settings?: BackupSettings
}

export async function createBackup(settings: BackupSettings): Promise<Backup> {
  const [workouts, sets] = await Promise.all([db.workouts.toArray(), db.sets.toArray()])
  return { format: FORMAT, version: VERSION, exportedAt: new Date().toISOString(), workouts, sets, settings }
}

export function backupFilename(date = new Date()): string {
  return `lift-log-${toISODate(date)}.json`
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isWorkout(value: unknown): value is Workout {
  return isRecord(value) && typeof value.id === 'string' && typeof value.date === 'string'
}

function isWorkoutSet(value: unknown): value is WorkoutSet {
  return (
    isRecord(value) &&
    typeof value.id === 'string' &&
    typeof value.workoutId === 'string' &&
    typeof value.exerciseTypeId === 'string' &&
    typeof value.weight === 'number' &&
    typeof value.reps === 'number' &&
    typeof value.createdAt === 'number'
  )
}

/** Throws an Error with a user-presentable message if `raw` isn't a usable backup. */
export function parseBackup(raw: string): Backup {
  let parsed: unknown
  try {
    parsed = JSON.parse(raw)
  } catch {
    throw new Error("That file isn't valid JSON.")
  }

  if (!isRecord(parsed) || parsed.format !== FORMAT) {
    throw new Error("That doesn't look like a Lift Log backup.")
  }
  if (typeof parsed.version !== 'number' || parsed.version > VERSION) {
    throw new Error('That backup was made by a newer version of Lift Log.')
  }
  if (!Array.isArray(parsed.workouts) || !parsed.workouts.every(isWorkout)) {
    throw new Error('That backup has malformed workout records.')
  }
  if (!Array.isArray(parsed.sets) || !parsed.sets.every(isWorkoutSet)) {
    throw new Error('That backup has malformed set records.')
  }

  // `workouts.date` is a unique index, so duplicates would fail mid-restore.
  const dates = new Set(parsed.workouts.map((workout) => workout.date))
  if (dates.size !== parsed.workouts.length) {
    throw new Error('That backup has more than one workout on the same day.')
  }

  // Duplicate primary keys would make `bulkAdd` reject mid-restore, surfacing a raw Dexie
  // BulkError instead of one of these messages.
  const workoutIds = new Set(parsed.workouts.map((workout) => workout.id))
  if (workoutIds.size !== parsed.workouts.length) {
    throw new Error('That backup has more than one workout with the same id.')
  }
  const setIds = new Set(parsed.sets.map((workoutSet) => workoutSet.id))
  if (setIds.size !== parsed.sets.length) {
    throw new Error('That backup has more than one set with the same id.')
  }

  // Orphan sets would restore silently and then be invisible everywhere in the app.
  if (parsed.sets.some((workoutSet) => !workoutIds.has(workoutSet.workoutId))) {
    throw new Error('That backup has sets belonging to a workout it does not contain.')
  }

  return {
    format: FORMAT,
    version: parsed.version,
    exportedAt: typeof parsed.exportedAt === 'string' ? parsed.exportedAt : '',
    workouts: parsed.workouts,
    sets: parsed.sets,
    settings: parseSettings(parsed.settings),
  }
}

/** Returns `undefined` for backups written before settings were included, so a restore leaves them alone. */
function parseSettings(value: unknown): BackupSettings | undefined {
  if (!isRecord(value)) return undefined
  const { bodyweight } = value
  return {
    bodyweight: typeof bodyweight === 'number' && Number.isFinite(bodyweight) && bodyweight > 0 ? bodyweight : null,
  }
}

/** Replaces all stored data with the backup's contents. */
export async function restoreBackup(backup: Backup): Promise<void> {
  await db.transaction('rw', db.workouts, db.sets, async () => {
    await Promise.all([db.workouts.clear(), db.sets.clear()])
    await Promise.all([db.workouts.bulkAdd(backup.workouts), db.sets.bulkAdd(backup.sets)])
  })
}

export async function clearAllData(): Promise<void> {
  await db.transaction('rw', db.workouts, db.sets, async () => {
    await Promise.all([db.workouts.clear(), db.sets.clear()])
  })
}
