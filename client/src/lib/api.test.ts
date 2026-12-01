import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiError, deleteAccount, signInWithGoogle, sync, syncConfigured } from './api'
import type { SyncEntry } from './sync'

const API_URL = 'https://sync.example.test'

const nothing = { cursor: null, changes: [] }

const entry: SyncEntry = {
  kind: 'set',
  id: 'set-1',
  updatedAt: 1764460800000,
  deleted: false,
  data: { id: 'set-1', workoutId: '2026-11-30', exerciseTypeId: 'squat', weight: 100, reps: 5, createdAt: 1 },
}

function respondWith(status: number, body?: unknown): typeof fetch {
  return vi.fn(async () =>
    body === undefined
      ? new Response(null, { status })
      : new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } }),
  ) as unknown as typeof fetch
}

beforeEach(() => {
  vi.stubEnv('VITE_API_URL', API_URL)
  vi.stubEnv('VITE_GOOGLE_CLIENT_ID', 'client-id.apps.googleusercontent.com')
})

afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
})

describe('syncConfigured', () => {
  it('is false when no server is configured', () => {
    vi.stubEnv('VITE_API_URL', '')
    expect(syncConfigured()).toBe(false)
  })

  it('is false without a Google client, since nobody could sign in', () => {
    vi.stubEnv('VITE_GOOGLE_CLIENT_ID', '')
    expect(syncConfigured()).toBe(false)
  })

  it('is true once both are baked in', () => {
    expect(syncConfigured()).toBe(true)
  })
})

describe('request', () => {
  it('refuses to call out at all when no server is configured', async () => {
    vi.stubEnv('VITE_API_URL', '')
    const fetchSpy = respondWith(200, {})
    vi.stubGlobal('fetch', fetchSpy)

    await expect(signInWithGoogle('google-id-token')).rejects.toBeInstanceOf(ApiError)
    expect(fetchSpy).not.toHaveBeenCalled()
  })

  it('turns a rejected fetch into a recoverable offline error rather than throwing raw', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => {
        throw new TypeError('Failed to fetch')
      }),
    )

    const error = await signInWithGoogle('google-id-token').catch((thrown: unknown) => thrown)

    expect(error).toBeInstanceOf(ApiError)
    expect((error as ApiError).isOffline).toBe(true)
    expect((error as ApiError).message).toMatch(/couldn't reach the server/i)
  })

  it("surfaces the server's own error message", async () => {
    vi.stubGlobal('fetch', respondWith(400, { error: 'that token is not from Google' }))

    const error = await signInWithGoogle('google-id-token').catch((thrown: unknown) => thrown)

    expect(error).toBeInstanceOf(ApiError)
    expect((error as ApiError).status).toBe(400)
    expect((error as ApiError).message).toBe('that token is not from Google')
  })

  it('flags a 401 so the caller can sign out instead of retrying', async () => {
    vi.stubGlobal('fetch', respondWith(401, { error: 'authentication required' }))

    const error = await sync('stale-token', nothing).catch((thrown: unknown) => thrown)

    expect((error as ApiError).isUnauthorized).toBe(true)
    expect((error as ApiError).isOffline).toBe(false)
  })

  it('does not leak a raw 500 body to the user', async () => {
    vi.stubGlobal('fetch', respondWith(500, 'panic: runtime error at handlers.go:118'))

    const error = await sync('token', nothing).catch((thrown: unknown) => thrown)

    expect((error as ApiError).messageKey).toBe('error.serverProblem')
    expect((error as ApiError).message).not.toContain('panic')
  })

  it('marks a message the server wrote, so it is not mistaken for one the app can translate', async () => {
    vi.stubGlobal('fetch', respondWith(409, { error: 'that token is not from Google' }))

    const error = await sync('token', nothing).catch((thrown: unknown) => thrown)

    // Null means "the server's own words", shown as they arrived.
    expect((error as ApiError).messageKey).toBeNull()
    expect((error as ApiError).message).toBe('that token is not from Google')
  })

  it('names its own failures with a key the app can translate', async () => {
    vi.stubGlobal('fetch', () => Promise.reject(new TypeError('Failed to fetch')))

    const error = await sync('token', nothing).catch((thrown: unknown) => thrown)

    expect((error as ApiError).messageKey).toBe('error.network')
    expect((error as ApiError).isOffline).toBe(true)
  })

  it('resolves a 204 without trying to parse a body', async () => {
    vi.stubGlobal('fetch', respondWith(204))
    await expect(deleteAccount('token')).resolves.toBeUndefined()
  })

  it('strips a trailing slash off the configured base URL', async () => {
    vi.stubEnv('VITE_API_URL', `${API_URL}/`)
    const fetchSpy = respondWith(200, { cursor: 'c1', changes: [], more: false })
    vi.stubGlobal('fetch', fetchSpy)

    await sync('token', nothing)

    expect(fetchSpy).toHaveBeenCalledWith(`${API_URL}/v1/sync`, expect.anything())
  })
})

describe('signInWithGoogle', () => {
  it('posts the Google credential to be exchanged for a session', async () => {
    const fetchSpy = respondWith(200, { token: 't', user: { id: 'u', email: 'a@b.c', createdAt: '' } })
    vi.stubGlobal('fetch', fetchSpy)

    await signInWithGoogle('google-id-token')

    const [url, init] = (fetchSpy as unknown as ReturnType<typeof vi.fn>).mock.calls[0] as [string, RequestInit]
    expect(url).toBe(`${API_URL}/v1/auth/google`)
    expect(JSON.parse(init.body as string)).toEqual({ credential: 'google-id-token' })
  })

  it('flags an account the allowlist does not name, so the app can say so rather than retry', async () => {
    vi.stubGlobal('fetch', respondWith(403, { error: 'not invited' }))

    const error = await signInWithGoogle('google-id-token').catch((thrown: unknown) => thrown)

    expect((error as ApiError).isForbidden).toBe(true)
    expect((error as ApiError).isUnauthorized).toBe(false)
  })
})

describe('sync', () => {
  it('posts the cursor and the changes with the bearer token', async () => {
    const fetchSpy = respondWith(200, { cursor: 'c2', changes: [], more: false })
    vi.stubGlobal('fetch', fetchSpy)

    await sync('token', { cursor: 'c1', changes: [entry] })

    const [url, init] = (fetchSpy as unknown as ReturnType<typeof vi.fn>).mock.calls[0] as [string, RequestInit]
    expect(url).toBe(`${API_URL}/v1/sync`)
    expect(init.method).toBe('POST')
    expect(JSON.parse(init.body as string)).toEqual({ cursor: 'c1', changes: [entry] })
    expect((init.headers as Record<string, string>).Authorization).toBe('Bearer token')
  })

  it('drops a malformed entry rather than refusing the whole batch', async () => {
    vi.stubGlobal('fetch', respondWith(200, { cursor: 'c2', changes: [entry, { kind: 'set' }, null], more: true }))

    await expect(sync('token', nothing)).resolves.toEqual({ cursor: 'c2', changes: [entry], more: true })
  })

  it('reads a missing `more` as the last page', async () => {
    vi.stubGlobal('fetch', respondWith(200, { cursor: 'c2', changes: [] }))

    await expect(sync('token', nothing)).resolves.toMatchObject({ more: false })
  })

  it('refuses a response without a cursor, which would restart the next sync from scratch', async () => {
    vi.stubGlobal('fetch', respondWith(200, { changes: [] }))

    const error = await sync('token', nothing).catch((thrown: unknown) => thrown)

    expect((error as ApiError).messageKey).toBe('error.unreadable')
  })
})
