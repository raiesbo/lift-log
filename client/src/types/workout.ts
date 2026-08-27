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

/** An object rather than a bare string so targets (sets/reps/weight) can be added without a migration. */
export interface RoutineExercise {
  exerciseTypeId: string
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
