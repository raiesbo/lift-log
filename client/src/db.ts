import Dexie, { type EntityTable, type Table } from 'dexie'
import { ROUTINE_TEMPLATES } from './data/routineTemplates'
import type { Routine, Workout, WorkoutSet } from './types/workout'

/**
 * Writes the routines the app ships with. Run exactly once per database — from `populate` on a
 * fresh install and from the v5 upgrade on an existing one — so deleting one makes it stay
 * deleted. A seeded row is an ordinary routine from then on: renameable, editable, deletable.
 *
 * Skips ids already present so a restored backup can't collide with a later seed: a template's id
 * *is* the routine's primary key, which is what makes "already has this one" a key lookup and
 * saves carrying a provenance field on every routine.
 */
async function seedStarterRoutines(routines: Table<Routine, string>): Promise<void> {
  const existing = new Set(await routines.toCollection().primaryKeys())
  const now = Date.now()

  await routines.bulkAdd(
    ROUTINE_TEMPLATES.filter((template) => !existing.has(template.id)).map((template) => ({
      id: template.id,
      name: template.name,
      exercises: template.exerciseTypeIds.map((exerciseTypeId) => ({ exerciseTypeId })),
      createdAt: now,
      updatedAt: now,
    })),
  )
}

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
    // Same schema as v4 — the bump exists only to run the seed once for databases that already
    // exist. `populate` covers the fresh ones; it doesn't fire for an upgrade, and an upgrade
    // doesn't run for a database created at v5, so between them each install seeds exactly once.
    this.version(5)
      .stores({
        workouts: 'id, &date, routineId',
        sets: 'id, workoutId, exerciseTypeId, createdAt',
        routines: 'id',
      })
      .upgrade((tx) => seedStarterRoutines(tx.table<Routine, string>('routines')))

    this.on('populate', (tx) => seedStarterRoutines(tx.table<Routine, string>('routines')))
  }
}

export const db = new LiftLogDB()
