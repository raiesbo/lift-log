import { db } from '../db'
import type { Workout, WorkoutSet } from '../types/workout'

export interface ExerciseHistory {
  sets: WorkoutSet[]
  /** The workouts those sets belong to, which is what dates them. */
  workoutsById: Map<string, Workout>
}

/** Every set one exercise has ever had. Grows with the log, so read it for the exercises on screen, not per set. */
export async function readExerciseHistory(exerciseTypeId: string): Promise<ExerciseHistory> {
  const sets = await db.sets.where('exerciseTypeId').equals(exerciseTypeId).toArray()
  const workouts = await db.workouts.bulkGet([...new Set(sets.map((workoutSet) => workoutSet.workoutId))])
  return {
    sets,
    workoutsById: new Map(
      workouts.filter((workout): workout is Workout => !!workout).map((workout) => [workout.id, workout]),
    ),
  }
}
