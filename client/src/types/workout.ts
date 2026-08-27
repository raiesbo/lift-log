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

export interface Workout {
  id: string
  date: string
}

export interface WorkoutSet {
  id: string
  workoutId: string
  exerciseTypeId: string
  weight: number
  reps: number
  createdAt: number
}
