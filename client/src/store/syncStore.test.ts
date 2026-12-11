import 'fake-indexeddb/auto'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

/*
 * The one promise the account feature makes to someone who never signs in: this app sends nothing.
 * Every trigger is exercised here with no session, and the fetch spy must stay untouched.
 */

function stubBrowser(session: object | null) {
  const store = new Map<string, string>(session ? [['lift-log:auth', JSON.stringify(session)]] : [])
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => void store.set(key, value),
    removeItem: (key: string) => void store.delete(key),
  })

  const listeners = new Map<string, () => void>()
  const target = { addEventListener: (type: string, listener: () => void) => listeners.set(type, listener) }
  vi.stubGlobal('document', { ...target, visibilityState: 'visible' })
  vi.stubGlobal('window', target)

  const fetchSpy = vi.fn<typeof fetch>(
    async () =>
      new Response(JSON.stringify({ cursor: 'c1', changes: [], more: false }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
  )
  vi.stubGlobal('fetch', fetchSpy)
  return { fetchSpy, fire: (type: string) => listeners.get(type)?.(), store }
}

function syncResponse(body: { cursor: string; changes: unknown[]; more?: boolean }): Response {
  return new Response(JSON.stringify({ more: false, ...body }), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  })
}

function entry(kind: string, id: string, updatedAt: number, data: unknown) {
  return { kind, id, updatedAt, deleted: false, data }
}

beforeEach(async () => {
  vi.resetModules()
  // Timers only: fake-indexeddb schedules its own work on setImmediate, which must keep running.
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
  vi.stubEnv('VITE_API_URL', 'https://sync.example.test')
  vi.stubEnv('VITE_GOOGLE_CLIENT_ID', 'client-id.apps.googleusercontent.com')
})

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
})

describe('syncStore signed out', () => {
  it('makes no request from any trigger', async () => {
    const { fetchSpy, fire } = stubBrowser(null)
    const { startSync, useSyncStore } = await import('./syncStore')
    const { addWorkoutSet } = await import('../lib/workoutSets')

    startSync()
    await addWorkoutSet('2026-11-30', 'squat', { weight: 100, reps: 5 })
    fire('visibilitychange')
    fire('online')
    await useSyncStore.getState().syncNow()
    await vi.runAllTimersAsync()

    expect(fetchSpy).not.toHaveBeenCalled()
  })

  it('still records changes, so a later sign-in sends them', async () => {
    stubBrowser(null)
    const { db } = await import('../db')
    const { addWorkoutSet } = await import('../lib/workoutSets')

    const logged = await addWorkoutSet('2026-11-30', 'squat', { weight: 100, reps: 5 })

    expect(await db.outbox.get(`set:${logged.id}`)).toBeDefined()
  })
})

describe('syncStore signed in', () => {
  it('pushes queued changes and stores the cursor', async () => {
    const { db } = await import('../db')
    await db.delete()
    await db.open()
    const { fetchSpy, store } = stubBrowser({ token: 't', email: 'a@b.c' })
    const { useSyncStore } = await import('./syncStore')
    const { addWorkoutSet } = await import('../lib/workoutSets')
    const logged = await addWorkoutSet('2026-11-30', 'squat', { weight: 100, reps: 5 })

    await useSyncStore.getState().syncNow()

    expect(fetchSpy).toHaveBeenCalledTimes(1)
    const [url, init] = fetchSpy.mock.calls[0] as unknown as [string, RequestInit]
    expect(url).toBe('https://sync.example.test/v1/sync')
    const body = JSON.parse(init.body as string) as { cursor: string | null; changes: { kind: string; id: string }[] }
    expect(body.cursor).toBeNull()
    expect(body.changes).toContainEqual(expect.objectContaining({ kind: 'set', id: logged.id }))
    expect(JSON.parse(store.get('lift-log:auth') as string)).toMatchObject({ cursor: 'c1' })
    expect(await db.outbox.count()).toBe(0)
  })

  it('pulls everything once when its cursor predates what this build accepts, then resumes from the cursor', async () => {
    const { db } = await import('../db')
    await db.delete()
    await db.open()
    const { fetchSpy, store } = stubBrowser({ token: 't', email: 'a@b.c', cursor: 'c0' })
    const { RECORD_SCHEMA } = await import('../lib/sync')
    const { useSyncStore } = await import('./syncStore')
    const assistedRow = { id: 'custom-row', name: 'Assisted Row', muscleGroup: 'back', equipment: 'assisted-machine', createdAt: 1 }
    fetchSpy.mockImplementationOnce(async () =>
      syncResponse({ cursor: 'c5', changes: [entry('customExercise', 'custom-row', 5, assistedRow)] }),
    )

    await useSyncStore.getState().syncNow()
    await useSyncStore.getState().syncNow()

    const cursors = fetchSpy.mock.calls.map(
      ([, init]) => (JSON.parse((init as RequestInit).body as string) as { cursor: string | null }).cursor,
    )
    expect(cursors).toEqual([null, 'c5'])
    expect(await db.customExercises.get('custom-row')).toMatchObject({ equipment: 'assisted-machine' })
    expect(JSON.parse(store.get('lift-log:auth') as string)).toMatchObject({ pulledWith: RECORD_SCHEMA })
  })

  it('signs out on a 401 and stays silent when offline', async () => {
    const { fetchSpy } = stubBrowser({ token: 't', email: 'a@b.c', cursor: 'c0' })
    const { startSync, useSyncStore } = await import('./syncStore')

    fetchSpy.mockRejectedValueOnce(new TypeError('Failed to fetch'))
    startSync()
    await vi.runAllTimersAsync()
    expect(useSyncStore.getState().session).not.toBeNull()
    expect(useSyncStore.getState().message).toBeNull()

    fetchSpy.mockResolvedValueOnce(new Response(JSON.stringify({ error: 'expired' }), { status: 401 }))
    await useSyncStore.getState().syncNow()
    expect(useSyncStore.getState().session).toBeNull()
  })

  it('signs out and says why when the account is taken off the allowlist', async () => {
    const { fetchSpy } = stubBrowser({ token: 't', email: 'a@b.c', cursor: 'c0' })
    const { useSyncStore } = await import('./syncStore')

    fetchSpy.mockResolvedValueOnce(new Response(JSON.stringify({ error: 'not invited' }), { status: 403 }))
    await useSyncStore.getState().syncNow()

    expect(useSyncStore.getState().session).toBeNull()
    expect(useSyncStore.getState().message).toMatchObject({ messageKey: 'sync.accessRevoked' })
  })

  it('refuses a sign-in the allowlist does not name and stays signed out', async () => {
    const { fetchSpy } = stubBrowser(null)
    const { useSyncStore } = await import('./syncStore')

    fetchSpy.mockResolvedValueOnce(new Response(JSON.stringify({ error: 'not invited' }), { status: 403 }))
    await useSyncStore.getState().signInWithGoogle('google-id-token')

    expect(fetchSpy).toHaveBeenCalledTimes(1)
    expect(useSyncStore.getState().session).toBeNull()
    expect(useSyncStore.getState().message).toMatchObject({ messageKey: 'sync.noAccess' })
  })

  it('keeps its own newer edit when an older one from another device arrived in an earlier round', async () => {
    const { db } = await import('../db')
    await db.delete()
    await db.open()
    const { fetchSpy } = stubBrowser({ token: 't', email: 'a@b.c', cursor: 'c0' })
    const { useSyncStore } = await import('./syncStore')
    await db.sets.add({ id: 'x', workoutId: '2026-11-29', exerciseTypeId: 'squat', weight: 100, reps: 5, createdAt: 1 })
    const mine = (await db.outbox.get('set:x'))!.changedAt
    const theirs = { id: 'x', workoutId: '2026-11-29', exerciseTypeId: 'squat', weight: 100, reps: 9, createdAt: 1 }

    fetchSpy
      .mockResolvedValueOnce(syncResponse({ cursor: 'c1', more: true, changes: [entry('set', 'x', mine - 1, theirs)] }))
      .mockImplementationOnce(async (_url: unknown, init?: RequestInit) => {
        const sent = JSON.parse(init?.body as string) as { changes: unknown[] }
        expect(sent.changes).toEqual([])
        return syncResponse({ cursor: 'c2', changes: [entry('set', 'x', mine, (await db.sets.get('x'))!)] })
      })
    await useSyncStore.getState().syncNow()

    expect((await db.sets.get('x'))?.reps).toBe(5)
  })

  it("takes the server's copy on a tie it kept, rather than mistaking it for an echo", async () => {
    const { db } = await import('../db')
    await db.delete()
    await db.open()
    const { fetchSpy } = stubBrowser({ token: 't', email: 'a@b.c' })
    const { useSyncStore } = await import('./syncStore')
    const { untrack } = await import('../lib/changeTracking')
    const set = { id: 'x', workoutId: '2026-11-29', exerciseTypeId: 'squat', weight: 100, reps: 5, createdAt: 1 }
    await db.transaction('rw', db.workouts, db.sets, async (tx) => {
      untrack(tx)
      await db.workouts.add({ id: '2026-11-29', date: '2026-11-29' })
      await db.sets.add(set)
    })

    fetchSpy.mockResolvedValueOnce(syncResponse({ cursor: 'c1', changes: [entry('set', 'x', 0, { ...set, reps: 9 })] }))
    await useSyncStore.getState().syncNow()

    expect((await db.sets.get('x'))?.reps).toBe(9)
  })

  it('writes and reports nothing for a session that ended while the request was out', async () => {
    const { db } = await import('../db')
    await db.delete()
    await db.open()
    const { fetchSpy } = stubBrowser({ token: 't', email: 'a@b.c', cursor: 'c0' })
    const { useSyncStore } = await import('./syncStore')
    await db.sets.add({ id: 'mine', workoutId: '2026-11-29', exerciseTypeId: 'squat', weight: 100, reps: 5, createdAt: 1 })
    const theirs = { id: 'theirs', workoutId: '2026-11-29', exerciseTypeId: 'squat', weight: 60, reps: 5, createdAt: 1 }

    fetchSpy.mockImplementationOnce(async () => {
      useSyncStore.getState().signOut()
      return syncResponse({ cursor: 'c1', changes: [entry('set', 'theirs', Date.now(), theirs)] })
    })
    await useSyncStore.getState().syncNow()
    expect(await db.sets.get('theirs')).toBeUndefined()
    expect(await db.outbox.get('set:mine')).toBeDefined()

    stubBrowser({ token: 't2', email: 'a@b.c', cursor: 'c0' })
    useSyncStore.setState({ session: { token: 't2', email: 'a@b.c', cursor: 'c0', pulledWith: 1, lastSyncedAt: null }, message: null })
    const late = vi.mocked(fetch).mockImplementationOnce(async () => {
      useSyncStore.setState({ session: null, message: { kind: 'done', messageKey: 'sync.accountDeleted' } })
      return new Response(JSON.stringify({ error: 'gone' }), { status: 401 })
    })
    await useSyncStore.getState().syncNow()
    expect(late).toHaveBeenCalled()
    expect(useSyncStore.getState().message).toMatchObject({ messageKey: 'sync.accountDeleted' })
  })
})

describe('restoring preferences from a file', () => {
  it('waits for every change to be queued, since the page reloads straight after', async () => {
    stubBrowser({ token: 't', email: 'a@b.c' })
    let release = () => {}
    const queued = new Promise<void>((resolve) => {
      release = resolve
    })
    vi.doMock('../lib/sync', async (importOriginal) => ({
      ...(await importOriginal<typeof import('../lib/sync')>()),
      trackLocalChange: () => queued,
    }))
    const { applyBackupFavorites } = await import('./favoritesStore')
    const { applyBackupSettings } = await import('./settingsStore')

    const settled = { favorites: false, settings: false }
    const restoring = Promise.all([
      applyBackupFavorites(['squat']).then(() => {
        settled.favorites = true
      }),
      applyBackupSettings({ bodyweight: 80, bodyweightLog: [{ date: '2026-11-01', weight: 80 }], unit: 'lb' }).then(() => {
        settled.settings = true
      }),
    ])
    await vi.advanceTimersByTimeAsync(0)
    expect(settled).toEqual({ favorites: false, settings: false })

    release()
    await restoring
    expect(settled).toEqual({ favorites: true, settings: true })
    vi.doUnmock('../lib/sync')
  })
})
