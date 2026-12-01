import 'fake-indexeddb/auto'
import Dexie from 'dexie'
import { beforeEach, describe, expect, it } from 'vitest'
import { db } from '../db'
import type { Routine, Workout, WorkoutSet } from '../types/workout'
import { restoreBackup } from './backup'
import { untrack, type OutboxRow } from './changeTracking'
import { acknowledge, applyRemote, collectChanges, seedOutbox, type LocalBindings, type SyncEntry } from './sync'
import { addWorkoutSet } from './workoutSets'
import { assignRoutineToDate, getOrCreateWorkoutForDate } from './workoutDay'

function memoryBindings(initial: Record<string, unknown> = {}) {
  const prefs = new Map(Object.entries(initial))
  const applied: { id: string; data: unknown }[] = []
  const bindings: LocalBindings = {
    bodyweight: { ids: () => [], read: () => undefined, parse: (_, data) => data, apply: () => {} },
    pref: {
      ids: () => [...prefs.keys()],
      read: (id) => prefs.get(id),
      parse: (_, data) => (typeof data === 'string' ? data : undefined),
      apply: (changes) => {
        applied.push(...changes)
        for (const { id, data } of changes) prefs.set(id, data)
      },
    },
  }
  return { bindings, applied }
}

async function outbox(): Promise<Record<string, number>> {
  return Object.fromEntries((await db.outbox.toArray()).map((row) => [row.key, row.changedAt]))
}

function set(id: string, workoutId: string, reps = 5): WorkoutSet {
  return { id, workoutId, exerciseTypeId: 'squat', weight: 100, reps, createdAt: 1 }
}

function routine(id: string): Routine {
  return { id, name: id, exercises: [], createdAt: 1, updatedAt: 2 }
}

function put(kind: SyncEntry['kind'], id: string, data: unknown, updatedAt = Date.now() + 1000): SyncEntry {
  return { kind, id, updatedAt, deleted: false, data }
}

function deletion(kind: SyncEntry['kind'], id: string, updatedAt = Date.now() + 1000): SyncEntry {
  return { kind, id, updatedAt, deleted: true }
}

beforeEach(async () => {
  await db.delete()
  await db.open()
})

describe('change tracking', () => {
  it('does not queue the starter routines a fresh database is seeded with', async () => {
    expect(await db.routines.count()).toBeGreaterThan(0)
    expect(await db.outbox.count()).toBe(0)
  })

  it('queues a logged set at full strength and the day it created at none', async () => {
    const logged = await addWorkoutSet('2026-11-30', 'squat', { weight: 100, reps: 5 })

    const queued = await outbox()
    expect(queued[`set:${logged.id}`]).toBeGreaterThan(0)
    expect(queued['workout:2026-11-30']).toBe(0)
  })

  it('keys a day by its date, so two devices creating it write the same record', async () => {
    expect((await getOrCreateWorkoutForDate('2026-11-30')).id).toBe('2026-11-30')
  })

  it('never lowers a queued change when a day is created again', async () => {
    await assignRoutineToDate('2026-12-02', 'full-body')
    await db.workouts.delete('2026-12-02')
    const removedAt = (await outbox())['workout:2026-12-02']

    await getOrCreateWorkoutForDate('2026-12-02')

    expect(removedAt).toBeGreaterThan(0)
    expect((await outbox())['workout:2026-12-02']).toBe(removedAt)
  })

  it('queues every row a clear removes', async () => {
    await db.transaction('rw', db.workouts, db.sets, async () => {
      await db.workouts.add({ id: '2026-11-29', date: '2026-11-29' })
      await db.sets.bulkAdd([set('a', '2026-11-29'), set('b', '2026-11-29')])
    })
    await db.outbox.clear()

    await db.sets.clear()

    expect(Object.keys(await outbox()).sort()).toEqual(['set:a', 'set:b'])
  })

  it('queues the rows a modify touches', async () => {
    await db.sets.bulkAdd([set('a', '2026-11-29'), set('b', '2026-11-28')])
    await db.outbox.clear()

    await db.sets.where('workoutId').equals('2026-11-29').modify({ reps: 6 })

    expect(Object.keys(await outbox())).toEqual(['set:a'])
  })

  it('writes nothing to the outbox from a transaction marked as applying remote changes', async () => {
    await db.transaction('rw', db.sets, async (tx) => {
      untrack(tx)
      await db.sets.add(set('a', '2026-11-29'))
    })

    expect(await db.outbox.count()).toBe(0)
  })
})

describe('version 8', () => {
  it('re-keys a day by its date and moves its sets with it', async () => {
    db.close()
    await Dexie.delete('lift-log')
    const legacy = new Dexie('lift-log')
    legacy.version(7).stores({
      workouts: 'id, &date, routineId',
      sets: 'id, workoutId, exerciseTypeId, createdAt, [exerciseTypeId+createdAt]',
      routines: 'id',
      customExercises: 'id',
    })
    await legacy.open()
    await legacy.table('workouts').add({ id: 'uuid-1', date: '2026-11-01', routineId: 'push' })
    await legacy.table('sets').add(set('a', 'uuid-1'))
    legacy.close()

    await db.open()

    expect(await db.workouts.toArray()).toEqual([{ id: '2026-11-01', date: '2026-11-01', routineId: 'push' }])
    expect((await db.sets.get('a'))?.workoutId).toBe('2026-11-01')
    expect(await db.outbox.count()).toBe(0)
  })
})

describe('collectChanges and acknowledge', () => {
  it('sends a live record with its data and a gone one as a deletion', async () => {
    const { bindings } = memoryBindings({ unit: 'lb' })
    await db.sets.add(set('a', '2026-11-29'))
    await db.sets.add(set('b', '2026-11-29'))
    await db.sets.delete('b')
    await db.outbox.put({ key: 'pref:unit', kind: 'pref', id: 'unit', changedAt: 5 })

    const { entries } = await collectChanges(bindings, 10)
    const byKey = Object.fromEntries(entries.map((entry) => [`${entry.kind}:${entry.id}`, entry]))

    expect(byKey['set:a']).toMatchObject({ deleted: false, data: set('a', '2026-11-29') })
    expect(byKey['set:b']).toMatchObject({ deleted: true })
    expect(byKey['set:b']).not.toHaveProperty('data')
    expect(byKey['pref:unit']).toMatchObject({ deleted: false, data: 'lb', updatedAt: 5 })
  })

  it('keeps a change made while the push was in flight', async () => {
    const { bindings } = memoryBindings()
    await db.sets.add(set('a', '2026-11-29'))
    await db.sets.add(set('b', '2026-11-29'))
    const { rows } = await collectChanges(bindings, 10)

    await db.sets.update('a', { reps: 8 })
    await acknowledge(rows)

    expect(Object.keys(await outbox())).toEqual(['set:a'])
  })
})

describe('applyRemote', () => {
  it('writes what arrives without queueing it to go back', async () => {
    const { bindings } = memoryBindings()
    const changed = await applyRemote(
      [put('workout', '2026-11-29', { id: '2026-11-29', date: '2026-11-29' }), put('set', 'a', set('a', '2026-11-29'))],
      bindings,
    )

    expect(changed).toBe(true)
    expect(await db.sets.get('a')).toEqual(set('a', '2026-11-29'))
    expect(await db.outbox.count()).toBe(0)
  })

  it('keeps a newer local change and lets a newer remote one replace an older local one', async () => {
    const { bindings } = memoryBindings()
    await db.sets.bulkAdd([set('mine', '2026-11-29', 5), set('theirs', '2026-11-29', 5)])
    const queued = await outbox()

    await applyRemote(
      [
        put('set', 'mine', set('mine', '2026-11-29', 9), queued['set:mine'] - 1),
        put('set', 'theirs', set('theirs', '2026-11-29', 9), queued['set:theirs'] + 1),
      ],
      bindings,
    )

    expect((await db.sets.get('mine'))?.reps).toBe(5)
    expect((await db.sets.get('theirs'))?.reps).toBe(9)
    const after = await outbox()
    expect(after).toHaveProperty(['set:mine'])
    expect(after).not.toHaveProperty(['set:theirs'])
  })

  it('refuses to delete a day that still has sets here, and sends the day back up', async () => {
    const { bindings } = memoryBindings()
    await db.transaction('rw', db.workouts, db.sets, async (tx) => {
      untrack(tx)
      await db.workouts.add({ id: '2026-11-29', date: '2026-11-29' })
      await db.sets.bulkAdd([set('theirs', '2026-11-29'), set('mine', '2026-11-29')])
    })

    await applyRemote([deletion('set', 'theirs'), deletion('workout', '2026-11-29')], bindings)

    expect(await db.sets.get('theirs')).toBeUndefined()
    expect(await db.workouts.get('2026-11-29')).toBeDefined()
    expect((await outbox())['workout:2026-11-29']).toBeGreaterThan(0)
  })

  it('lets a day go once the same batch has removed its last set', async () => {
    const { bindings } = memoryBindings()
    await db.transaction('rw', db.workouts, db.sets, async (tx) => {
      untrack(tx)
      await db.workouts.add({ id: '2026-11-29', date: '2026-11-29' })
      await db.sets.add(set('a', '2026-11-29'))
    })

    await applyRemote([deletion('workout', '2026-11-29'), deletion('set', 'a')], bindings)

    expect(await db.workouts.count()).toBe(0)
    expect(await db.outbox.count()).toBe(0)
  })

  it('rebuilds a day this device never had for a set that arrives without it', async () => {
    const { bindings } = memoryBindings()

    await applyRemote([put('set', 'a', set('a', '2026-11-20'))], bindings)

    expect(await db.workouts.get('2026-11-20')).toEqual({ id: '2026-11-20', date: '2026-11-20' })
    expect((await outbox())['workout:2026-11-20']).toBe(0)
  })

  it('drops a plan from a routine this device lacks, here only — never pushing the loss', async () => {
    const { bindings } = memoryBindings()

    await applyRemote(
      [
        put('routine', 'r1', { ...routine('r1'), exercises: 'from a newer build' }),
        put('workout', '2026-12-05', { id: '2026-12-05', date: '2026-12-05', routineId: 'r1' }),
      ],
      bindings,
    )

    expect(await db.workouts.get('2026-12-05')).toEqual({ id: '2026-12-05', date: '2026-12-05' })
    expect(await db.outbox.count()).toBe(0)
  })

  it('refuses to delete a routine a day here is still planned from', async () => {
    const { bindings } = memoryBindings()
    await db.transaction('rw', db.workouts, db.routines, async (tx) => {
      untrack(tx)
      await db.routines.add(routine('r1'))
      await db.workouts.add({ id: '2026-12-05', date: '2026-12-05', routineId: 'r1' })
    })

    await applyRemote([deletion('routine', 'r1')], bindings)

    expect(await db.routines.get('r1')).toBeDefined()
    expect(await outbox()).toHaveProperty(['routine:r1'])
  })

  it('skips a malformed record and a workout not keyed by its date', async () => {
    const { bindings } = memoryBindings()

    const changed = await applyRemote(
      [
        put('set', 'a', { id: 'a', reps: 'many' }),
        put('workout', 'uuid', { id: 'uuid', date: '2026-11-29' } satisfies Workout),
        put('nonsense' as SyncEntry['kind'], 'x', {}),
      ],
      bindings,
    )

    expect(changed).toBe(false)
    expect(await db.sets.count()).toBe(0)
    expect(await db.workouts.count()).toBe(0)
  })

  it('hands local-storage kinds to their binding, and only data it can read', async () => {
    const { bindings, applied } = memoryBindings({ unit: 'kg' })

    await applyRemote([put('pref', 'unit', 'lb'), put('pref', 'other', 42)], bindings)

    expect(applied).toEqual([{ id: 'unit', data: 'lb' }])
  })

  it('applies only the newest of two entries for one record', async () => {
    const { bindings } = memoryBindings()

    await applyRemote(
      [put('set', 'a', set('a', '2026-11-29', 9), 20), put('set', 'a', set('a', '2026-11-29', 3), 10)],
      bindings,
    )

    expect((await db.sets.get('a'))?.reps).toBe(9)
  })
})

describe('restoreBackup', () => {
  it('queues restored days at full strength, so a restored plan wins everywhere', async () => {
    await restoreBackup({
      format: 'lift-log-backup',
      version: 2,
      exportedAt: '',
      workouts: [{ id: 'uuid-1', date: '2026-12-05', routineId: 'r1' }],
      sets: [],
      routines: [routine('r1')],
      customExercises: [],
    })

    expect(await db.workouts.get('2026-12-05')).toEqual({ id: '2026-12-05', date: '2026-12-05', routineId: 'r1' })
    expect((await outbox())['workout:2026-12-05']).toBeGreaterThan(0)
  })
})

describe('seedOutbox', () => {
  it('offers what predates tracking at stamp 0, except untouched starter routines', async () => {
    const { bindings } = memoryBindings({ unit: 'lb' })
    await db.transaction('rw', db.workouts, db.sets, db.routines, async (tx) => {
      untrack(tx)
      await db.workouts.add({ id: '2026-11-29', date: '2026-11-29' })
      await db.sets.add(set('a', '2026-11-29'))
      await db.routines.add(routine('mine'))
    })

    await seedOutbox(bindings)

    expect(await outbox()).toEqual({
      'workout:2026-11-29': 0,
      'set:a': 0,
      'routine:mine': 0,
      'pref:unit': 0,
    })
  })

  it('leaves a change already queued at its own stamp', async () => {
    const { bindings } = memoryBindings()
    await db.sets.add(set('a', '2026-11-29'))
    const before: OutboxRow | undefined = await db.outbox.get('set:a')

    await seedOutbox(bindings)

    expect((await db.outbox.get('set:a'))?.changedAt).toBe(before?.changedAt)
  })
})
