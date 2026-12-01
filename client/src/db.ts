import Dexie, { type EntityTable, type Table } from 'dexie'
import { ROUTINE_TEMPLATES } from './data/routineTemplates'
import { changeTracking, type OutboxRow } from './lib/changeTracking'
import { groupBy } from './lib/groupBy'
import type { CustomExercise, Routine, Workout, WorkoutSet } from './types/workout'

/**
 * Writes the routines the app ships with. **Exactly once per database** — `populate` on a fresh
 * install, the v5 upgrade on an existing one — so deleting a starter routine keeps it deleted.
 *
 * Skips ids already present, since a restored backup can contain them: a template's id *is* the
 * routine's primary key, which saves carrying a provenance field on every routine.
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
  customExercises!: EntityTable<CustomExercise, 'id'>
  outbox!: EntityTable<OutboxRow, 'key'>

  constructor() {
    super('lift-log')
    this.use(changeTracking)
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
        for (const group of groupBy(workouts, (workout) => workout.date).values()) {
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
    // Adds `[exerciseTypeId+createdAt]`, which is what lets `workoutStore.loadLastSession` walk
    // backwards from one exercise's newest set instead of reading every set it ever had. No
    // `.upgrade()`: Dexie builds a new index from the existing rows itself. Seeding is unaffected —
    // a fresh database is created at v6 and fires `populate`, and a v4 one still runs v5's upgrade
    // on the way past.
    this.version(6).stores({
      workouts: 'id, &date, routineId',
      sets: 'id, workoutId, exerciseTypeId, createdAt, [exerciseTypeId+createdAt]',
      routines: 'id',
    })

    // A new table and nothing else: no existing row changes meaning, so there is no `.upgrade()`.
    this.version(7).stores({
      workouts: 'id, &date, routineId',
      sets: 'id, workoutId, exerciseTypeId, createdAt, [exerciseTypeId+createdAt]',
      routines: 'id',
      customExercises: 'id',
    })

    // The outbox, and a workout's id becomes its date — see `getOrCreateWorkoutForDate`. Upgrades
    // are not change-tracked, so nothing here is queued; the first sign-in seeds what exists.
    this.version(8)
      .stores({
        workouts: 'id, &date, routineId',
        sets: 'id, workoutId, exerciseTypeId, createdAt, [exerciseTypeId+createdAt]',
        routines: 'id',
        customExercises: 'id',
        outbox: 'key',
      })
      .upgrade(async (tx) => {
        const workouts = tx.table<Workout, string>('workouts')
        const sets = tx.table<WorkoutSet, string>('sets')
        const legacy = (await workouts.toArray()).filter((workout) => workout.id !== workout.date)
        for (const workout of legacy) {
          await sets.where('workoutId').equals(workout.id).modify({ workoutId: workout.date })
          await workouts.delete(workout.id)
          await workouts.add({ ...workout, id: workout.date })
        }
      })

    this.on('populate', (tx) => seedStarterRoutines(tx.table<Routine, string>('routines')))
  }
}

export const db = new LiftLogDB()
