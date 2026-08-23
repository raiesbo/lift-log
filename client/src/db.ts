import Dexie, { type EntityTable } from 'dexie'
import type { Workout, WorkoutSet } from './types/workout'

class LiftLogDB extends Dexie {
  workouts!: EntityTable<Workout, 'id'>
  sets!: EntityTable<WorkoutSet, 'id'>

  constructor() {
    super('lift-log')
    this.version(1).stores({
      workouts: 'id, date',
      sets: 'id, workoutId, exerciseTypeId, createdAt',
    })
    this.version(2).stores({
      workouts: 'id, &date',
      sets: 'id, workoutId, exerciseTypeId, createdAt',
    })
  }
}

export const db = new LiftLogDB()
