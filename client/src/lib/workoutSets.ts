import { db } from '../db'
import type { WorkoutSet } from '../types/workout'
import type { SetValues } from './setInput'
import { getOrCreateWorkoutForDate } from './workoutDay'

/**
 * Writes to the `sets` table, shared by the two stores that own them — `workoutStore` for
 * today and `historyStore` for any other day. Here rather than in either store for the same
 * reason `workoutDay.ts` is: both need them, and one importing the other would be a cycle.
 */

/** One transaction, so a concurrent prune can't delete the workout and orphan the set. */
export async function addWorkoutSet(date: string, exerciseTypeId: string, values: SetValues): Promise<WorkoutSet> {
  return db.transaction('rw', db.workouts, db.sets, async () => {
    const workout = await getOrCreateWorkoutForDate(date)
    const entry: WorkoutSet = {
      id: crypto.randomUUID(),
      workoutId: workout.id,
      exerciseTypeId,
      weight: values.weight,
      reps: values.reps,
      createdAt: Date.now(),
    }

    await db.sets.add(entry)
    return entry
  })
}

/**
 * Corrects a logged set's numbers. `createdAt` is deliberately left alone: it is the order the
 * sets were performed in, which every list sorts by, and fixing a typo must not move the set
 * to the bottom of the session.
 *
 * Resolves with `undefined` when the row is gone — two tabs, or a restore that landed while
 * the editor was open — so the caller can drop the change rather than resurrect it.
 */
export async function updateWorkoutSet(id: string, values: SetValues): Promise<WorkoutSet | undefined> {
  return db.transaction('rw', db.sets, async () => {
    const current = await db.sets.get(id)
    if (!current) return undefined

    const updated: WorkoutSet = { ...current, weight: values.weight, reps: values.reps }
    await db.sets.put(updated)
    return updated
  })
}

/** Leaves the day's `Workout` row alone: whether an emptied day is pruned is the caller's to decide. */
export async function deleteWorkoutSet(id: string): Promise<void> {
  await db.sets.delete(id)
}
