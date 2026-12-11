import { create } from 'zustand'
import * as api from '../lib/api'
import { ApiError } from '../lib/api'
import { onLocalChange } from '../lib/changeTracking'
import type { MessageKey, TParams } from '../lib/i18n'
import { readPref, writePref } from '../lib/prefs'
import {
  RECORD_SCHEMA,
  acknowledge,
  applyRemote,
  collectChanges,
  newestPerRecord,
  sameEntry,
  seedOutbox,
  type SyncEntry,
} from '../lib/sync'
import { localBindings, refreshAfterRemoteChanges } from './syncAdapters'

const STORAGE_KEY = 'lift-log:auth'
/** Entries per request. Comfortably inside a Firestore batch, and a few tens of KB on the wire. */
const PUSH_LIMIT = 200
/** A backstop against a server that keeps saying `more`, not a size anyone should reach. */
const MAX_ROUNDS = 50
/** Long enough that a set and its correction go up together, short enough to beat putting the phone away. */
const LOCAL_CHANGE_DELAY_MS = 5_000

interface StoredSession {
  token: string
  email: string
  /** Null until the first sync with this account completes, which is what makes the next one a first sync. */
  cursor: string | null
  /** The `RECORD_SCHEMA` the cursor was pulled under; 0 for a session saved before there was one. */
  pulledWith: number
  lastSyncedAt: string | null
}

function readSession(): StoredSession | null {
  const raw = readPref(STORAGE_KEY)
  if (raw === null) return null

  try {
    const parsed: unknown = JSON.parse(raw)
    if (parsed !== null && typeof parsed === 'object' && 'token' in parsed && 'email' in parsed) {
      const { token, email, cursor, pulledWith, lastSyncedAt } = parsed as Record<string, unknown>
      if (typeof token === 'string' && typeof email === 'string') {
        return {
          token,
          email,
          cursor: typeof cursor === 'string' ? cursor : null,
          pulledWith: typeof pulledWith === 'number' ? pulledWith : 0,
          lastSyncedAt: typeof lastSyncedAt === 'string' ? lastSyncedAt : null,
        }
      }
    }
  } catch {
    // A corrupt entry is indistinguishable from no session, and clearing it is the fix either way.
  }

  writePref(STORAGE_KEY, null)
  return null
}

/** Either a key the app can render in any language, or the server's own English sentence shown as
 *  it arrived — translating those needs a stable code in the API response. */
export type SyncMessage = {
  kind: 'error' | 'done'
  messageKey: MessageKey | null
  params?: TParams
  /** Only when `messageKey` is null. */
  text?: string
}

interface SyncState {
  session: StoredSession | null
  busy: boolean
  syncing: boolean
  message: SyncMessage | null

  signInWithGoogle: (credential: string) => Promise<void>
  /** Stops syncing. This device's log and its queued changes stay, ready for the next sign-in. */
  signOut: () => void
  /** The button. Background syncs are silent; this one reports how it went. */
  syncNow: () => Promise<void>
  deleteAccount: () => Promise<void>
  clearMessage: () => void
}

/** Thrown when the session a sync started under is gone, so nothing more is written for it. */
class SessionChanged extends Error {}

function recordKey(entry: SyncEntry): string {
  return `${entry.kind}:${entry.id}`
}

/**
 * Pushes the outbox and pulls everything newer than `cursor` (everything, when `pullAll`), then
 * applies what came down in one transaction. Pulled pages are held until the last one so a set is
 * never written before the day or the custom exercise it needs, which may be on a later page.
 *
 * `isCurrent` is asked before anything is acknowledged or written: a sign-out, or a sign-in as
 * someone else, while a request was out must not land one account's records on a device that the
 * next account's first sync would then upload.
 */
async function synchronize(
  token: string,
  cursor: string | null,
  isCurrent: () => boolean,
  pullAll: boolean,
): Promise<{ cursor: string | null; changed: boolean }> {
  if (cursor === null) await seedOutbox(localBindings)

  const pulled: SyncEntry[] = []
  const pushed = new Map<string, SyncEntry>()
  // A re-pull is not a first sync: what this device has was already offered, so nothing is seeded.
  let next = pullAll ? null : cursor

  for (let round = 0; round < MAX_ROUNDS; round++) {
    const { entries, rows } = await collectChanges(localBindings, PUSH_LIMIT)
    const response = await api.sync(token, { cursor: next, changes: entries })
    if (!isCurrent()) throw new SessionChanged()
    await acknowledge(rows)
    for (const entry of entries) pushed.set(recordKey(entry), entry)
    pulled.push(...response.changes)
    next = response.cursor
    if (!response.more && rows.length < PUSH_LIMIT) break
  }

  /*
   * Newest first, *then* drop echoes: filtered the other way round, an older entry from another
   * device pulled in an early round survives once the echo of this device's newer push is removed.
   * Older than what was pushed can only be stale — the server keeps ours or something newer. An
   * echo is only an entry identical to the push: on a tie the server keeps what it had, and that
   * can differ, most often for two devices' stamp-0 records with the same id.
   */
  const news = newestPerRecord(pulled).filter((entry) => {
    const mine = pushed.get(recordKey(entry))
    return !mine || (entry.updatedAt >= mine.updatedAt && !sameEntry(entry, mine))
  })
  if (!isCurrent()) throw new SessionChanged()
  return { cursor: next, changed: await applyRemote(news, localBindings) }
}

/** Set by the store as it is created; `startSync`'s triggers reach the single-flight runner through it. */
let syncTrigger: (manual: boolean) => Promise<void> = () => Promise.resolve()

export const useSyncStore = create<SyncState>((set, get) => {
  function persist(session: StoredSession | null) {
    writePref(STORAGE_KEY, session === null ? null : JSON.stringify(session))
    set({ session })
  }

  let inFlight: Promise<void> | null = null
  let again: { manual: boolean } | null = null

  /** One sync at a time. A request for another while one runs becomes one more round after it. */
  function runSync(manual: boolean): Promise<void> {
    if (get().session === null) return Promise.resolve()
    if (inFlight) {
      again = { manual: manual || (again?.manual ?? false) }
      return inFlight
    }
    inFlight = (async () => {
      let round: { manual: boolean } | null = { manual }
      while (round !== null && get().session !== null) {
        again = null
        await syncOnce(round.manual)
        round = again
      }
    })().finally(() => {
      inFlight = null
    })
    return inFlight
  }

  async function syncOnce(manual: boolean): Promise<void> {
    const session = get().session
    if (session === null) return

    set({ syncing: true, ...(manual ? { message: null } : {}) })
    try {
      const isCurrent = () => get().session?.token === session.token
      const pullAll = session.pulledWith < RECORD_SCHEMA
      const { cursor, changed } = await synchronize(session.token, session.cursor, isCurrent, pullAll)
      if (!isCurrent()) return
      persist({ ...session, cursor, pulledWith: RECORD_SCHEMA, lastSyncedAt: new Date().toISOString() })
      if (changed) await refreshAfterRemoteChanges()
      if (manual) set({ message: { kind: 'done', messageKey: 'sync.upToDate' } })
    } catch (error) {
      // Whatever the session that started this sync ran into, it is no longer this device's to report.
      if (error instanceof SessionChanged || get().session?.token !== session.token) return
      if (error instanceof ApiError && (error.isUnauthorized || error.isForbidden)) {
        // Expired, deleted, or taken off the allowlist. None of those is fixed by retrying.
        persist(null)
        set({ message: { kind: 'error', messageKey: error.isForbidden ? 'sync.accessRevoked' : 'sync.sessionExpired' } })
      } else if (manual) {
        set({ message: messageFor(error) })
      }
      // Otherwise silent: offline is this app's normal state, and the next trigger tries again.
    } finally {
      set({ syncing: false })
    }
  }

  syncTrigger = runSync

  return {
    session: api.syncConfigured() ? readSession() : null,
    busy: false,
    syncing: false,
    message: null,

    signInWithGoogle: async (credential) => {
      set({ busy: true, message: null })
      try {
        const { token, user } = await api.signInWithGoogle(credential)
        persist({ token, email: user.email, cursor: null, pulledWith: RECORD_SCHEMA, lastSyncedAt: null })
        set({ busy: false })
        await runSync(true)
      } catch (error) {
        set({
          busy: false,
          message:
            error instanceof ApiError && error.isForbidden
              ? { kind: 'error', messageKey: 'sync.noAccess' }
              : messageFor(error),
        })
      }
    },

    signOut: () => {
      persist(null)
      set({ message: null })
    },

    syncNow: () => runSync(true),

    deleteAccount: async () => {
      const { session } = get()
      if (session === null) return

      set({ busy: true, message: null })
      try {
        await api.deleteAccount(session.token)
        persist(null)
        set({ message: { kind: 'done', messageKey: 'sync.accountDeleted' } })
      } catch (error) {
        if (error instanceof ApiError && (error.isUnauthorized || error.isForbidden)) {
          persist(null)
          set({ message: { kind: 'error', messageKey: 'sync.sessionExpired' } })
        } else {
          set({ message: messageFor(error) })
        }
      } finally {
        set({ busy: false })
      }
    },

    clearMessage: () => set({ message: null }),
  }
})

/**
 * Wires the triggers, once, from `main.tsx`: launch, a local change (debounced), coming back to the
 * foreground, coming back online. Each one goes through `runSync`, which does nothing without a
 * session — signed out, this app makes no request at all, and a build without a server never even
 * registers the listeners.
 */
export function startSync(): void {
  if (!api.syncConfigured()) return

  let timer: ReturnType<typeof setTimeout> | undefined
  const flush = () => {
    clearTimeout(timer)
    timer = undefined
    void syncTrigger(false)
  }

  onLocalChange(() => {
    if (useSyncStore.getState().session === null) return
    clearTimeout(timer)
    timer = setTimeout(flush, LOCAL_CHANGE_DELAY_MS)
  })

  document.addEventListener('visibilitychange', () => {
    // Leaving with a change still waiting sends it now: a suspended PWA runs no timers.
    if (document.visibilityState === 'hidden' && timer !== undefined) flush()
    if (document.visibilityState === 'visible') flush()
  })
  window.addEventListener('online', flush)

  flush()
}

function messageFor(error: unknown): SyncMessage {
  if (error instanceof ApiError) {
    return { kind: 'error', messageKey: error.messageKey, text: error.message }
  }
  return { kind: 'error', messageKey: 'sync.somethingWentWrong' }
}
