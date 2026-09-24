import type { MuscleGroup, Workout, WorkoutSet } from '../types/workout'
import { bodyweightOn, type BodyweightEntry } from './bodyweight'
import { getExercise } from './exerciseCatalog'
import { effectiveLoad } from './load'

/**
 * A day's volume split by the muscle group each exercise is catalogued under.
 *
 * Partial because attribution can fail: an `exerciseTypeId` this build's catalog has never heard
 * of has no group, and that is reachable — `lib/backup.ts` doesn't validate ids against the
 * catalog, so a restored log can carry them. Such a set still counts in `volume`, so the split's
 * total is allowed to fall short of the day's; inventing an "other" bucket would put a number on
 * the chart that names nothing.
 */
export type MuscleVolume = Partial<Record<MuscleGroup, number>>

export interface DailyActivity {
  date: string
  workoutId: string
  volume: number
  setCount: number
  volumeByMuscle: MuscleVolume
}

export function computeDailyActivity(
  workouts: Workout[],
  sets: WorkoutSet[],
  bodyweightLog: readonly BodyweightEntry[],
): DailyActivity[] {
  const setsByWorkout = new Map<string, WorkoutSet[]>()
  for (const workoutSet of sets) {
    const group = setsByWorkout.get(workoutSet.workoutId) ?? []
    group.push(workoutSet)
    setsByWorkout.set(workoutSet.workoutId, group)
  }

  return workouts
    .map((workout) => {
      const workoutSets = setsByWorkout.get(workout.id) ?? []
      // Per day, not per set: a session was lifted at one bodyweight.
      const bodyweight = bodyweightOn(bodyweightLog, workout.date)
      const volumeByMuscle: MuscleVolume = {}
      let volume = 0

      for (const workoutSet of workoutSets) {
        const setVolume = effectiveLoad(workoutSet, bodyweight) * workoutSet.reps
        volume += setVolume

        const muscleGroup = getExercise(workoutSet.exerciseTypeId)?.muscleGroup
        // Recorded even when the set adds nothing — a bodyweight set with no bodyweight
        // configured is worth zero and was still training that group. Dropping the key would
        // erase the group from the split instead of showing it at zero.
        if (muscleGroup) volumeByMuscle[muscleGroup] = (volumeByMuscle[muscleGroup] ?? 0) + setVolume
      }

      return { date: workout.date, workoutId: workout.id, volume, setCount: workoutSets.length, volumeByMuscle }
    })
    .filter((activity) => activity.setCount > 0)
}
