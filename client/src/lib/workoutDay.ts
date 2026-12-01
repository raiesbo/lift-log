import { db } from '../db'
import type { Workout } from '../types/workout'
import { toISODate } from './date'

/**
 * The only place that creates, finds or retires the `Workout` row for a calendar day. `workouts.date`
 * is a unique index, so a second creation path throws a ConstraintError rather than duplicating.
 * In `lib/` because both `workoutStore` and `planStore` need it, and `planStore` calls back into
 * `workoutStore` — the reverse import would be a cycle.
 */

export function todayISO(): string {
  return toISODate(new Date())
}

export async function getOrCreateWorkoutForDate(date: string): Promise<Workout> {
  return db.transaction('rw', db.workouts, async () => {
    const existing = await db.workouts.where('date').equals(date).first()
    if (existing) return existing

    // The id *is* the date: two devices that start the same day offline then write the same
    // record, which sync merges, instead of two that collide on the unique `date` index.
    const workout: Workout = { id: date, date }
    await db.workouts.add(workout)
    return workout
  })
}

export async function findWorkoutByDate(date: string): Promise<Workout | undefined> {
  return db.workouts.where('date').equals(date).first()
}

/**
 * Returns `undefined` when the routine no longer exists rather than writing the id anyway:
 * `backup.ts` refuses a workout pointing at a routine the file doesn't contain, so a dangling
 * `routineId` would make every later export unusable with no way to fix it from the UI.
 */
export async function assignRoutineToDate(date: string, routineId: string): Promise<Workout | undefined> {
  return db.transaction('rw', db.workouts, db.routines, async () => {
    if (!(await db.routines.get(routineId))) return undefined

    const workout = await getOrCreateWorkoutForDate(date)
    const updated: Workout = { ...workout, routineId }
    await db.workouts.put(updated)
    return updated
  })
}

export async function releaseWorkoutDay(date: string): Promise<void> {
  await db.transaction('rw', db.workouts, db.sets, async () => {
    const workout = await db.workouts.where('date').equals(date).first()
    if (workout) await releaseWorkout(workout)
  })
}

/** Takes the plan off a day: a day with no sets was only the plan and goes, a trained one keeps its sets. */
export async function releaseWorkout(workout: Workout): Promise<void> {
  await db.transaction('rw', db.workouts, db.sets, async () => {
    const setCount = await db.sets.where('workoutId').equals(workout.id).count()
    if (setCount === 0) {
      await db.workouts.delete(workout.id)
      return
    }

    const stripped = { ...workout }
    delete stripped.routineId
    await db.workouts.put(stripped)
  })
}

/**
 * Drops the row for one past day once its last set is gone. `prunePastEmptyWorkouts` below is a
 * launch-time sweep; this is the one path that strands an empty past row *while the app is
 * running*, so it cleans up after itself rather than leaving History's paging to lie until the
 * next start. A past empty row is dropped whatever its `routineId` — a plan you skipped is
 * exactly what the sweep collects too.
 */
export async function pruneWorkoutDayIfEmpty(date: string): Promise<void> {
  if (date >= todayISO()) return

  await db.transaction('rw', db.workouts, db.sets, async () => {
    const workout = await db.workouts.where('date').equals(date).first()
    if (!workout) return

    const setCount = await db.sets.where('workoutId').equals(workout.id).count()
    if (setCount === 0) await db.workouts.delete(workout.id)
  })
}

/**
 * Drops past workouts with no sets — skipped plans, and days you opened the app without logging.
 * Not housekeeping: `historyStore.hasWorkoutsBefore` counts workout rows rather than sets to decide
 * whether to offer another month of paging, so an empty row makes History page back into nothing.
 */
export async function prunePastEmptyWorkouts(): Promise<void> {
  await db.transaction('rw', db.workouts, db.sets, async () => {
    const ids = await db.workouts.where('date').below(todayISO()).primaryKeys()
    if (ids.length === 0) return

    const used = new Set(await db.sets.where('workoutId').anyOf(ids).keys())
    const orphans = ids.filter((id) => !used.has(id))
    if (orphans.length > 0) await db.workouts.bulkDelete(orphans)
  })
}
