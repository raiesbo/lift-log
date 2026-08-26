import type { Workout, WorkoutSet } from '../types/workout'
import { effectiveLoad } from './load'

export interface DailyActivity {
  date: string
  workoutId: string
  volume: number
  setCount: number
}

export function computeDailyActivity(
  workouts: Workout[],
  sets: WorkoutSet[],
  bodyweight: number | null,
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
      return {
        date: workout.date,
        workoutId: workout.id,
        volume: workoutSets.reduce(
          (total, workoutSet) => total + effectiveLoad(workoutSet, bodyweight) * workoutSet.reps,
          0,
        ),
        setCount: workoutSets.length,
      }
    })
    .filter((activity) => activity.setCount > 0)
}
