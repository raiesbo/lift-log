import { create } from 'zustand'
import * as api from '../lib/api'
import { ApiError } from '../lib/api'
import { createBackup, parseBackup, restoreBackup } from '../lib/backup'
import type { MessageKey, TParams } from '../lib/i18n'
import { applyBackupFavorites, currentFavorites } from './favoritesStore'
import { applyBackupSettings, currentBackupSettings } from './settingsStore'

const STORAGE_KEY = 'lift-log:auth'

interface StoredSession {
  token: string
  email: string
}

function readSession(): StoredSession | null {
  const raw = localStorage.getItem(STORAGE_KEY)
  if (raw === null) return null

  try {
    const parsed: unknown = JSON.parse(raw)
    if (parsed !== null && typeof parsed === 'object' && 'token' in parsed && 'email' in parsed) {
      const { token, email } = parsed as Record<string, unknown>
      if (typeof token === 'string' && typeof email === 'string') return { token, email }
    }
  } catch {
    // A corrupt entry is indistinguishable from no session, and clearing it is the fix either way.
  }

  localStorage.removeItem(STORAGE_KEY)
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
  message: SyncMessage | null
  /** The server's retained snapshots, newest first; empty if it has none or hasn't been asked. */
  backups: api.BackupMeta[]

  verifySession: () => Promise<void>
  register: (email: string, password: string) => Promise<void>
  signIn: (email: string, password: string) => Promise<void>
  signOut: () => void
  backUpNow: () => Promise<void>
  /** Restores the newest snapshot, or the one named — older ones are the undo for a stale upload. */
  restoreFromServer: (backupId?: string) => Promise<void>
  deleteServerCopy: () => Promise<void>
  clearMessage: () => void
}

export const useSyncStore = create<SyncState>((set, get) => {
  function persist(session: StoredSession | null) {
    if (session === null) localStorage.removeItem(STORAGE_KEY)
    else localStorage.setItem(STORAGE_KEY, JSON.stringify(session))
    set({ session })
  }

  /**
   * Runs an authenticated action, turning any failure into a presentable message. A 401 signs
   * out rather than reporting: the token is a 30-day one, so the only realistic cause is that
   * it expired or the account is gone, and either way there's nothing to retry.
   */
  async function authenticated(action: (token: string) => Promise<SyncMessage | null>): Promise<void> {
    const { session } = get()
    if (session === null) return

    set({ busy: true, message: null })
    try {
      set({ message: await action(session.token) })
    } catch (error) {
      if (error instanceof ApiError && error.isUnauthorized) {
        persist(null)
        set({ backups: [], message: { kind: 'error', messageKey: 'sync.sessionExpired' } })
      } else {
        set({ message: messageFor(error) })
      }
    } finally {
      set({ busy: false })
    }
  }

  async function authenticate(
    call: (email: string, password: string) => Promise<api.AuthResponse>,
    email: string,
    password: string,
  ): Promise<void> {
    set({ busy: true, message: null })
    try {
      const { token, user } = await call(email, password)
      persist({ token, email: user.email })
      set({ busy: false })
      await get().verifySession()
    } catch (error) {
      set({ busy: false, message: messageFor(error) })
    }
  }

  return {
    session: api.syncConfigured() ? readSession() : null,
    busy: false,
    message: null,
    backups: [],

    // Doubles as the snapshot-list fetch, so startup is one round trip, not two.
    verifySession: async () => {
      const { session } = get()
      if (session === null) return

      try {
        set({ backups: await api.listBackups(session.token) })
      } catch (error) {
        // Offline is the expected case here and must stay silent — signing a user out because
        // their gym has no reception would be the worst possible reading of this failure.
        if (error instanceof ApiError && error.isUnauthorized) persist(null)
      }
    },

    register: (email, password) => authenticate(api.register, email, password),
    signIn: (email, password) => authenticate(api.login, email, password),

    signOut: () => {
      persist(null)
      set({ backups: [], message: null })
    },

    backUpNow: () =>
      authenticated(async (token) => {
        const backup = await createBackup(currentBackupSettings(), currentFavorites())
        const stored = await api.uploadBackup(token, backup, deviceLabel())
        // Re-listed rather than prepended: the upload pruned the oldest snapshot server-side, and a
        // stale entry here would offer a restore that 404s.
        try {
          set({ backups: await api.listBackups(token) })
        } catch {
          set((state) => ({ backups: [stored, ...state.backups] }))
        }
        return {
          kind: 'done',
          messageKey: 'sync.backedUp',
          params: {
            workouts: backup.workouts.length,
            sets: backup.sets.length,
            favorites: backup.favorites?.length ?? 0,
          },
        }
      }),

    restoreFromServer: (backupId) =>
      authenticated(async (token) => {
        const stored = backupId === undefined ? await api.latestBackup(token) : await api.getBackup(token, backupId)
        // Round-tripping through parseBackup is the point: it applies the same validation a
        // file import gets, so a snapshot from a newer build is refused before it reaches Dexie.
        const backup = parseBackup(JSON.stringify(stored.payload))
        await restoreBackup(backup)
        // Past the point of no return, like the file import: a refused preference write must not
        // report a failed restore over replaced tables.
        try {
          applyBackupSettings(backup.settings)
          applyBackupFavorites(backup.favorites)
        } catch {
          // The log is what the snapshot was for.
        }
        // Three stores cache this data; a reload is the honest way to get them all back in sync.
        window.location.reload()
        return null
      }),

    deleteServerCopy: () =>
      authenticated(async (token) => {
        await api.deleteBackups(token)
        set({ backups: [] })
        return { kind: 'done', messageKey: 'sync.serverCopyRemoved' }
      }),

    clearMessage: () => set({ message: null }),
  }
})

function messageFor(error: unknown): SyncMessage {
  if (error instanceof ApiError) {
    return { kind: 'error', messageKey: error.messageKey, text: error.message }
  }
  return { kind: 'error', messageKey: 'sync.somethingWentWrong' }
}

/** Best-effort provenance for the backup list — never identifying, and absent if unavailable. */
function deviceLabel(): string | undefined {
  const platform = navigator.userAgent.match(/\((?:[^;)]*;\s*)?([^;)]+)/)?.[1]?.trim()
  return platform && platform.length <= 60 ? platform : undefined
}
