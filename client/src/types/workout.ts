export type MuscleGroup = 'chest' | 'back' | 'legs' | 'shoulders' | 'arms' | 'core' | 'full-body'

export type Equipment =
  | 'barbell'
  | 'dumbbell'
  | 'kettlebell'
  | 'machine'
  | 'smith-machine'
  | 'cable'
  | 'bodyweight'
  | 'pull-up-bar'
  | 'dip-station'
  | 'ab-wheel'
  | 'plyo-box'

export interface ExerciseType {
  id: string
  name: string
  muscleGroup: MuscleGroup
  equipment: Equipment
}

/**
 * One prescribed set. Both fields are optional, so `{}` is a real value meaning "a set, numbers
 * unspecified" — which is what a routine saying only "three sets of squats" prescribes.
 */
export interface RoutineSetTarget {
  reps?: number
  /** Kilograms, like every stored weight. See `lib/units.ts`. */
  weight?: number
}

/**
 * An object rather than a bare string so targets could be added without a migration — which is
 * what `targets` is.
 *
 * **A list, not a sets/reps pair.** A single `targetReps` would assert every set is identical,
 * which rules out 5/5/3, a 12/10/8 pyramid, and ramping weight — most structured programming.
 * The array's *length* is the prescribed set count, so there is no separate `targetSets` to keep
 * in step with it.
 *
 * Targets are a **starting point, not a verdict.** They prefill the log form and count progress;
 * nothing anywhere marks a set as short of its target. That line is deliberate — scoring a
 * session against a prescription is the judging this product refuses.
 */
export interface RoutineExercise {
  exerciseTypeId: string
  targets?: RoutineSetTarget[]
}

export interface Routine {
  id: string
  name: string
  /** Array order is the exercise order. At most one entry per `exerciseTypeId` — see CLAUDE.md. */
  exercises: RoutineExercise[]
  createdAt: number
  updatedAt: number
}

export interface Workout {
  id: string
  date: string
  /** The routine this day was planned from. Kept once trained, as provenance. */
  routineId?: string
}

export interface WorkoutSet {
  id: string
  workoutId: string
  exerciseTypeId: string
  weight: number
  reps: number
  createdAt: number
}
