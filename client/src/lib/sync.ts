import { db } from '../db'
import { ROUTINE_TEMPLATES } from '../data/routineTemplates'
import type { CustomExercise, Routine, Workout, WorkoutSet } from '../types/workout'
import { isCustomExercise, isRoutine, isWorkout, isWorkoutSet } from './backup'
import {
  notifyLocalChange,
  outboxKey,
  outboxRow,
  TRACKED_TABLES,
  untrack,
  type EntryKind,
  type LocalKind,
  type OutboxRow,
  type TableKind,
  type TrackedTable,
} from './changeTracking'
import { isValidISODate } from './date'

/**
 * One record on the wire, in either direction. The server reads the envelope — it keeps the
 * newest `updatedAt` per `kind:id` and stamps its own cursor — and treats `data` as opaque, so a
 * client schema change never needs a server deploy. A deletion is an entry with `deleted` set and
 * no data, kept on the server so devices that have not synced yet still learn of it.
 */
export interface SyncEntry {
  kind: EntryKind
  id: string
  updatedAt: number
  deleted: boolean
  data?: unknown
}

/** A `localStorage`-backed kind, bound by the store that owns it: `lib/` knows nothing about stores. */
export interface LocalBinding {
  /** What a first sync offers the account — explicit choices only, never an untouched default. */
  ids(): string[]
  /** `undefined` when absent, which pushes as a deletion. */
  read(id: string): unknown
  /** The data narrowed to what this build can use, or `undefined` to ignore the entry. */
  parse(id: string, data: unknown): unknown
  /** Writes remote changes without tracking them. `data` is `undefined` for a deletion. */
  apply(changes: { id: string; data: unknown }[]): void
}

export type LocalBindings = Record<LocalKind, LocalBinding>

const TABLE_OF: Record<TableKind, TrackedTable> = {
  workout: 'workouts',
  set: 'sets',
  routine: 'routines',
  customExercise: 'customExercises',
}

const TABLE_KINDS = Object.values(TRACKED_TABLES)
const LOCAL_KINDS: readonly LocalKind[] = ['bodyweight', 'pref']

function isTableKind(kind: string): kind is TableKind {
  return (TABLE_KINDS as readonly string[]).includes(kind)
}

function isLocalKind(kind: string): kind is LocalKind {
  return (LOCAL_KINDS as readonly string[]).includes(kind)
}

/**
 * Which records this build's validators accept. **Bump it whenever `IS_VALID` starts accepting a
 * record an older build refused** — a new `Equipment` value, say. The older build dropped that
 * record without a word and saved its cursor past it, so nothing would ever pull it again; a device
 * whose cursor was pulled under a lower number pulls everything once instead (`syncStore`).
 *
 * 1: custom exercises on `assisted-machine`.
 */
export const RECORD_SCHEMA = 1

const IS_VALID: Record<TableKind, (id: string, data: unknown) => boolean> = {
  // A remote workout keyed by anything but its date would collide with this device's row for that
  // day on the unique `date` index and abort the whole batch.
  workout: (id, data) => isWorkout(data) && data.id === id && data.date === id && isValidISODate(id),
  set: (id, data) => isWorkoutSet(data) && data.id === id,
  routine: (id, data) => isRoutine(data) && data.id === id,
  customExercise: (id, data) => isCustomExercise(data) && data.id === id,
}

function syncTables() {
  return [db.workouts, db.sets, db.routines, db.customExercises]
}

/**
 * For the stores that keep their data in `localStorage`. Never rejects: a refused write is a change
 * that waits for the next one. A caller about to reload the page awaits it, or the reload can abort it.
 */
export function trackLocalChange(kind: LocalKind, id: string): Promise<void> {
  return db.outbox.put(outboxRow(kind, id)).then(notifyLocalChange, () => {})
}

/** Up to `limit` queued changes, each carrying the record as it is now. */
export async function collectChanges(
  bindings: LocalBindings,
  limit: number,
): Promise<{ entries: SyncEntry[]; rows: OutboxRow[] }> {
  return db.transaction('r', [...syncTables(), db.outbox], async () => {
    const rows = await db.outbox.limit(limit).toArray()
    const entries = await Promise.all(
      rows.map(async (row): Promise<SyncEntry> => {
        const data = isTableKind(row.kind)
          ? await db.table(TABLE_OF[row.kind]).get(row.id)
          : bindings[row.kind].read(row.id)
        return data === undefined
          ? { kind: row.kind, id: row.id, updatedAt: row.changedAt, deleted: true }
          : { kind: row.kind, id: row.id, updatedAt: row.changedAt, deleted: false, data }
      }),
    )
    return { entries, rows }
  })
}

/** Clears what the server now holds. A row edited again while the push was in flight stays queued. */
export async function acknowledge(rows: OutboxRow[]): Promise<void> {
  if (rows.length === 0) return
  await db.transaction('rw', db.outbox, async () => {
    const current = await db.outbox.bulkGet(rows.map((row) => row.key))
    const sent = rows.filter((row, index) => current[index]?.changedAt === row.changedAt)
    await db.outbox.bulkDelete(sent.map((row) => row.key))
  })
}

function isPristineStarter(routine: Routine, starterIds: Set<string>): boolean {
  return starterIds.has(routine.id) && routine.createdAt === routine.updatedAt
}

/**
 * Queues every record that predates change tracking, stamped 0 so the server keeps whatever it
 * already holds: a device joining an account contributes what is new and adopts what is shared.
 *
 * An untouched starter routine is left out. Every install seeds the same six, and offering this
 * device's copy would bring back one that another device deleted before tracking could record it.
 */
export async function seedOutbox(bindings: LocalBindings): Promise<void> {
  const starterIds = new Set(ROUTINE_TEMPLATES.map((template) => template.id))

  await db.transaction('rw', [...syncTables(), db.outbox], async () => {
    const [workoutIds, setIds, routines, customIds, queued] = await Promise.all([
      db.workouts.toCollection().primaryKeys(),
      db.sets.toCollection().primaryKeys(),
      db.routines.toArray(),
      db.customExercises.toCollection().primaryKeys(),
      db.outbox.toCollection().primaryKeys(),
    ])
    const alreadyQueued = new Set(queued)
    const candidates: OutboxRow[] = [
      ...workoutIds.map((id) => outboxRow('workout', id, 0)),
      ...setIds.map((id) => outboxRow('set', id, 0)),
      ...routines.filter((routine) => !isPristineStarter(routine, starterIds)).map((routine) => outboxRow('routine', routine.id, 0)),
      ...customIds.map((id) => outboxRow('customExercise', id, 0)),
      ...LOCAL_KINDS.flatMap((kind) => bindings[kind].ids().map((id) => outboxRow(kind, id, 0))),
    ]
    await db.outbox.bulkPut(candidates.filter((row) => !alreadyQueued.has(row.key)))
  })
}

/** The newest entry per record, so a page boundary that returned one twice can't apply the older. */
export function newestPerRecord(entries: SyncEntry[]): SyncEntry[] {
  const newest = new Map<string, SyncEntry>()
  for (const entry of entries) {
    const key = outboxKey(entry.kind, entry.id)
    const seen = newest.get(key)
    if (!seen || seen.updatedAt <= entry.updatedAt) newest.set(key, entry)
  }
  return [...newest.values()]
}

function canonical(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(canonical)
  if (value === null || typeof value !== 'object') return value
  return Object.fromEntries(
    Object.entries(value)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([key, item]) => [key, canonical(item)]),
  )
}

/**
 * Whether two entries say the same thing. Key order is ignored, because a document store does not
 * keep it — comparing serialized text would call every round-tripped record different.
 */
export function sameEntry(a: SyncEntry, b: SyncEntry): boolean {
  return (
    a.updatedAt === b.updatedAt &&
    a.deleted === b.deleted &&
    JSON.stringify(canonical(a.data)) === JSON.stringify(canonical(b.data))
  )
}

/** Ids among `ids` that live rows on this device still point at. */
async function stillReferenced(kind: TableKind, ids: string[]): Promise<Set<string>> {
  switch (kind) {
    case 'workout':
      return new Set((await db.sets.where('workoutId').anyOf(ids).toArray()).map((row) => row.workoutId))
    case 'routine':
      return new Set((await db.workouts.where('routineId').anyOf(ids).toArray()).map((row) => row.routineId as string))
    case 'customExercise':
      return new Set((await db.sets.where('exerciseTypeId').anyOf(ids).toArray()).map((row) => row.exerciseTypeId))
    case 'set':
      return new Set()
  }
}

type Rows = { workout: Workout; set: WorkoutSet; routine: Routine; customExercise: CustomExercise }

/**
 * Writes what the server sent, in one transaction, and reports whether anything changed.
 *
 * A record with a newer change queued on this device keeps it; the push after this one sends it.
 * The rest of this function holds the line `parseBackup` enforces — no set without its day, no day
 * pointing at a missing routine — because two devices can each make a valid change that together
 * are not: one deletes a day's last set and with it the day, the other logs a set on that day.
 * **A deletion that would strand live rows is refused and the record is queued to go back up**, so
 * the account converges on keeping it rather than on losing the rows that need it.
 */
export async function applyRemote(entries: SyncEntry[], bindings: LocalBindings): Promise<boolean> {
  if (entries.length === 0) return false

  let changed = false
  let requeued = false
  const localChanges = new Map<LocalKind, { id: string; data: unknown }[]>()

  await db.transaction('rw', [...syncTables(), db.outbox], async (tx) => {
    untrack(tx)

    const candidates = newestPerRecord(entries).filter((entry) => isTableKind(entry.kind) || isLocalKind(entry.kind))
    const queued = await db.outbox.bulkGet(candidates.map((entry) => outboxKey(entry.kind, entry.id)))
    const incoming: SyncEntry[] = []
    const superseded: string[] = []
    candidates.forEach((entry, index) => {
      const local = queued[index]
      if (local && local.changedAt >= entry.updatedAt) return
      incoming.push(entry)
      if (local) superseded.push(local.key)
    })
    // A queued change the server already holds something newer than has nothing left to say.
    await db.outbox.bulkDelete(superseded)

    const requeue: OutboxRow[] = []
    const puts: { [K in TableKind]: Rows[K][] } = { workout: [], set: [], routine: [], customExercise: [] }
    const deletions: Record<TableKind, string[]> = { workout: [], set: [], routine: [], customExercise: [] }

    for (const entry of incoming) {
      if (isLocalKind(entry.kind)) {
        const data = entry.deleted ? undefined : bindings[entry.kind].parse(entry.id, entry.data)
        if (!entry.deleted && data === undefined) continue
        localChanges.set(entry.kind, [...(localChanges.get(entry.kind) ?? []), { id: entry.id, data }])
      } else if (isTableKind(entry.kind)) {
        if (entry.deleted) deletions[entry.kind].push(entry.id)
        else if (IS_VALID[entry.kind](entry.id, entry.data)) (puts[entry.kind] as unknown[]).push(entry.data)
      }
    }

    // Parents before children, so nothing is written pointing at a row that is not there yet.
    for (const kind of ['customExercise', 'routine', 'workout', 'set'] as const) {
      if (puts[kind].length === 0) continue
      await db.table(TABLE_OF[kind]).bulkPut(puts[kind])
      changed = true
    }

    // Children before parents, so a day whose sets were all deleted in this batch is free to go.
    for (const kind of ['set', 'workout', 'routine', 'customExercise'] as const) {
      const ids = deletions[kind]
      if (ids.length === 0) continue
      const kept = await stillReferenced(kind, ids)
      await db.table(TABLE_OF[kind]).bulkDelete(ids.filter((id) => !kept.has(id)))
      for (const id of kept) requeue.push(outboxRow(kind, id))
      changed = true
    }

    // A set can arrive for a day this device never had. The day's id is its date, so it can be rebuilt.
    const dayIds = [...new Set(puts.set.map((row) => row.workoutId))]
    const days = await db.workouts.bulkGet(dayIds)
    const missingDays = dayIds.filter((id, index) => !days[index] && isValidISODate(id))
    await db.workouts.bulkAdd(missingDays.map((id) => ({ id, date: id })))
    for (const id of missingDays) requeue.push(outboxRow('workout', id, 0))

    // A plan from a routine this device doesn't have: the day stays here, unplanned, so an export
    // still passes `parseBackup`. **Only here** — the routine may be one this build refused as
    // invalid, or one with a local change queued, so pushing the stripped day would erase a plan
    // that is fine on every other device.
    const routineIds = [...new Set(puts.workout.flatMap((row) => (row.routineId ? [row.routineId] : [])))]
    const routines = await db.routines.bulkGet(routineIds)
    const missingRoutines = new Set(routineIds.filter((_, index) => !routines[index]))
    for (const workout of puts.workout) {
      if (!workout.routineId || !missingRoutines.has(workout.routineId)) continue
      const stripped = { ...workout }
      delete stripped.routineId
      await db.workouts.put(stripped)
    }

    await db.outbox.bulkPut(requeue)
    requeued = requeue.length > 0
  })

  for (const [kind, changes] of localChanges) {
    bindings[kind].apply(changes)
    changed = true
  }
  if (requeued) notifyLocalChange()
  return changed
}
