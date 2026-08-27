import Dexie, { type EntityTable } from 'dexie'
import type { Routine, Workout, WorkoutSet } from './types/workout'

class LiftLogDB extends Dexie {
  workouts!: EntityTable<Workout, 'id'>
  sets!: EntityTable<WorkoutSet, 'id'>
  routines!: EntityTable<Routine, 'id'>

  constructor() {
    super('lift-log')
    this.version(1).stores({
      workouts: 'id, date',
      sets: 'id, workoutId, exerciseTypeId, createdAt',
    })
    this.version(2)
      .stores({
        workouts: 'id, date',
        sets: 'id, workoutId, exerciseTypeId, createdAt',
      })
      .upgrade(async (tx) => {
        const workouts = await tx.table<Workout>('workouts').toArray()
        const byDate = new Map<string, Workout[]>()
        for (const workout of workouts) {
          const group = byDate.get(workout.date) ?? []
          group.push(workout)
          byDate.set(workout.date, group)
        }

        for (const group of byDate.values()) {
          if (group.length <= 1) continue
          const [keep, ...duplicates] = group
          for (const duplicate of duplicates) {
            await tx.table<WorkoutSet>('sets').where('workoutId').equals(duplicate.id).modify({ workoutId: keep.id })
            await tx.table<Workout>('workouts').delete(duplicate.id)
          }
        }
      })
    this.version(3).stores({
      workouts: 'id, &date',
      sets: 'id, workoutId, exerciseTypeId, createdAt',
    })
    // No `.upgrade()`: `routineId` is optional, so existing rows are already valid v4 rows.
    // It's indexed for the delete-a-routine cascade; a plain index skips `undefined` keys, so
    // unplanned days stay out of it.
    this.version(4).stores({
      workouts: 'id, &date, routineId',
      sets: 'id, workoutId, exerciseTypeId, createdAt',
      routines: 'id',
    })
  }
}

export const db = new LiftLogDB()
