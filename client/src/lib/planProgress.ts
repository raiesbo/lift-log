import type { RoutineExercise, RoutineSetTarget, WorkoutSet } from '../types/workout'

export interface PlanExerciseProgress {
  exerciseTypeId: string
  /** Sets logged against this exercise today. */
  logged: number
  /** The prescribed set count — the targets array's length — or null when nothing is prescribed. */
  targetSets: number | null
  done: boolean
  /**
   * What to put in the log form when this row is tapped: the target for the set you are about to
   * do. Past the end of the prescription it holds the *last* target rather than nothing, so an
   * extra set beyond a finished prescription still arrives loaded like the one before it.
   */
  nextTarget: RoutineSetTarget | null
}

/**
 * How far through a planned day you are, per exercise.
 *
 * Without a target an exercise is done the moment it has a set — the original binary behaviour,
 * which is still what most routines get. With one it is done when the count is reached, and
 * **an exercise is never un-done by exceeding it**: a sixth set on a five-set prescription is a
 * good session, not an error.
 */
export function planProgress(exercises: RoutineExercise[], sets: WorkoutSet[]): PlanExerciseProgress[] {
  const counts = new Map<string, number>()
  for (const workoutSet of sets) {
    counts.set(workoutSet.exerciseTypeId, (counts.get(workoutSet.exerciseTypeId) ?? 0) + 1)
  }

  return exercises.map((entry) => {
    const logged = counts.get(entry.exerciseTypeId) ?? 0
    const targets = entry.targets
    const targetSets = targets?.length ? targets.length : null

    return {
      exerciseTypeId: entry.exerciseTypeId,
      logged,
      targetSets,
      done: targetSets === null ? logged > 0 : logged >= targetSets,
      nextTarget: targets?.length ? targets[Math.min(logged, targets.length - 1)] : null,
    }
  })
}

export function planDoneCount(progress: PlanExerciseProgress[]): number {
  return progress.filter((entry) => entry.done).length
}
