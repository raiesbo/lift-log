import { db } from '../db'
import type { Workout } from '../types/workout'
import { bestOf, type PersonalBest } from './records'

/**
 * The best each exercise reached on any day before `date` — what a set on `date` has to beat to be
 * a record. `null` for an exercise never trained before then. Shared by `workoutStore` (today) and
 * `historyStore` (a past day) for the reason `workoutSets.ts` is.
 *
 * Reads each exercise's whole history, which is why callers ask only for the exercises on screen
 * and hold the answer for the day rather than re-reading per set: an earlier day cannot change
 * while this one is being logged.
 */
export async function readPriorBests(
  exerciseTypeIds: string[],
  date: string,
): Promise<Map<string, PersonalBest | null>> {
  const bests = new Map<string, PersonalBest | null>()

  await Promise.all(
    [...new Set(exerciseTypeIds)].map(async (exerciseTypeId) => {
      const sets = await db.sets.where('exerciseTypeId').equals(exerciseTypeId).toArray()
      const workoutIds = [...new Set(sets.map((workoutSet) => workoutSet.workoutId))]
      const workouts = await db.workouts.bulkGet(workoutIds)
      const earlier = new Set(
        workouts
          .filter((workout): workout is Workout => !!workout && workout.date < date)
          .map((workout) => workout.id),
      )
      bests.set(exerciseTypeId, bestOf(sets.filter((workoutSet) => earlier.has(workoutSet.workoutId))))
    }),
  )

  return bests
}
