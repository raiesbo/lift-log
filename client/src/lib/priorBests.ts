import { readExerciseHistory } from './exerciseHistory'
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
      const { sets, workoutsById } = await readExerciseHistory(exerciseTypeId)
      const earlier = sets.filter((workoutSet) => {
        const day = workoutsById.get(workoutSet.workoutId)?.date
        return day !== undefined && day < date
      })
      bests.set(exerciseTypeId, bestOf(earlier))
    }),
  )

  return bests
}
