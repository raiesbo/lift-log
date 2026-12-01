import type { DBCore, DBCoreMutateRequest, DBCoreTable, DBCoreTransaction, Middleware, Transaction } from 'dexie'

export const OUTBOX_TABLE = 'outbox'

/** The Dexie tables whose rows sync, and the entry kind each travels as. */
export const TRACKED_TABLES = {
  workouts: 'workout',
  sets: 'set',
  routines: 'routine',
  customExercises: 'customExercise',
} as const

export type TrackedTable = keyof typeof TRACKED_TABLES
export type TableKind = (typeof TRACKED_TABLES)[TrackedTable]
/** `bodyweight` and `pref` live in `localStorage`, and their stores report changes by hand. */
export type LocalKind = 'bodyweight' | 'pref'
export type EntryKind = TableKind | LocalKind

/**
 * One record that changed since it was last pushed. **It holds no data**: the push reads the record
 * as it is at that moment, and a record that is gone by then is sent as a deletion. That is what
 * lets a row coalesce any number of edits into one, and what makes a delete need no tombstone table
 * on the device.
 */
export interface OutboxRow {
  key: string
  kind: EntryKind
  id: string
  /** When the change was made on this device; the server keeps the newest. 0 marks a record that predates tracking. */
  changedAt: number
}

export function outboxKey(kind: EntryKind, id: string): string {
  return `${kind}:${id}`
}

let lastStamp = 0

/**
 * Strictly increasing within this tab. A push acknowledges a row only if its stamp is unchanged, so
 * an edit landing in the same millisecond as the read must still read as newer.
 */
export function changeStamp(): number {
  lastStamp = Math.max(Date.now(), lastStamp + 1)
  return lastStamp
}

export function outboxRow(kind: EntryKind, id: string, changedAt = changeStamp()): OutboxRow {
  return { key: outboxKey(kind, id), kind, id, changedAt }
}

type Listener = () => void
const listeners = new Set<Listener>()

/** Called after every recorded local change. Returns the unsubscribe. */
export function onLocalChange(listener: Listener): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function notifyLocalChange(): void {
  for (const listener of listeners) listener()
}

type FlaggedTransaction = DBCoreTransaction & { mode?: IDBTransactionMode; untracked?: boolean }

/**
 * Marks the transaction `tx` as applying changes that came *from* the server, so writing them does
 * not queue them to be sent straight back.
 */
export function untrack(tx: Transaction): void {
  ;(tx.idbtrans as unknown as FlaggedTransaction).untracked = true
}

/**
 * Tables where *adding* a row says nothing worth winning a conflict. A day is created on every
 * launch (`loadToday`) and before every first set, bare: an id that is its date and no plan. Sent
 * at full strength, a device that had not yet pulled would erase the routine another device had
 * planned for that day. Stamped 0 instead, it loses to any real version — and it never lowers the
 * stamp of a change already queued, so a plan removed and a set then logged still sends the removal.
 */
const WEAK_ADDS = new Set<TrackedTable>(['workouts'])

function isTracked(table: string): table is TrackedTable {
  return Object.hasOwn(TRACKED_TABLES, table)
}

function writtenKeys(table: DBCoreTable, req: Exclude<DBCoreMutateRequest, { type: 'deleteRange' }>): unknown[] {
  if (req.type === 'delete') return req.keys
  const extract = table.schema.primaryKey.extractKey
  const keys = req.keys ?? (extract ? req.values.map((value) => extract(value)) : [])
  return req.type === 'put' && req.updates ? [...keys, ...req.updates.keys] : keys
}

/**
 * Records every write to a synced table in the outbox, in the same transaction as the write.
 *
 * A middleware rather than calls at each write site because there are dozens of those across five
 * stores, and the one that gets missed is a change that silently never leaves the device.
 * Upgrades are skipped: a seed or a migration is not a change the lifter made, and treating the
 * starter routines as fresh edits would let a new install overwrite the ones edited elsewhere.
 */
export const changeTracking: Middleware<DBCore> = {
  stack: 'dbcore',
  name: 'changeTracking',
  create: (down) => ({
    ...down,
    transaction: (stores, mode, options) => {
      const needsOutbox = mode === 'readwrite' && stores.some(isTracked) && !stores.includes(OUTBOX_TABLE)
      return down.transaction(needsOutbox ? [...stores, OUTBOX_TABLE] : stores, mode, options)
    },
    table: (name) => {
      const table = down.table(name)
      if (!isTracked(name)) return table
      const kind = TRACKED_TABLES[name]

      return {
        ...table,
        mutate: async (req) => {
          const trans = req.trans as FlaggedTransaction
          if (trans.mode === 'versionchange' || trans.untracked) return table.mutate(req)

          // Only Dexie's own promises may be awaited before `table.mutate`: a native one drops the
          // transaction zone the middlewares below this one read.
          const keys =
            req.type === 'deleteRange'
              ? (
                  await table.query({
                    trans: req.trans,
                    query: { index: table.schema.primaryKey, range: req.range },
                    values: false,
                  })
                ).result
              : writtenKeys(table, req)
          const response = await table.mutate(req)
          if (keys.length === 0) return response

          const outbox = down.table(OUTBOX_TABLE)
          let rows = keys.map((key) => outboxRow(kind, String(key), req.type === 'add' && WEAK_ADDS.has(name) ? 0 : undefined))
          if (req.type === 'add' && WEAK_ADDS.has(name)) {
            const queued = await outbox.getMany({ trans: req.trans, keys: rows.map((row) => row.key) })
            rows = rows.filter((_, index) => queued[index] === undefined)
          }
          if (rows.length > 0) {
            await outbox.mutate({ type: 'put', trans: req.trans, values: rows })
            notifyLocalChange()
          }
          return response
        },
      }
    },
  }),
}
