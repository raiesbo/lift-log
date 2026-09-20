import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiError, deleteBackups, latestBackup, login, syncConfigured, uploadBackup } from './api'
import type { Backup } from './backup'

const API_URL = 'https://sync.example.test'

const backup: Backup = {
  format: 'lift-log-backup',
  version: 2,
  exportedAt: '2026-09-03T10:00:00.000Z',
  workouts: [],
  sets: [],
  routines: [],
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

  it('is true once a base URL is baked in', () => {
    expect(syncConfigured()).toBe(true)
  })
})

describe('request', () => {
  it('refuses to call out at all when no server is configured', async () => {
    vi.stubEnv('VITE_API_URL', '')
    const fetchSpy = respondWith(200, {})
    vi.stubGlobal('fetch', fetchSpy)

    await expect(login('a@b.c', 'password11')).rejects.toBeInstanceOf(ApiError)
    expect(fetchSpy).not.toHaveBeenCalled()
  })

  it('turns a rejected fetch into a recoverable offline error rather than throwing raw', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => {
        throw new TypeError('Failed to fetch')
      }),
    )

    const error = await login('a@b.c', 'password11').catch((thrown: unknown) => thrown)

    expect(error).toBeInstanceOf(ApiError)
    expect((error as ApiError).isOffline).toBe(true)
    expect((error as ApiError).message).toMatch(/couldn't reach the server/i)
  })

  it("surfaces the server's own error message", async () => {
    vi.stubGlobal('fetch', respondWith(409, { error: 'that email is already registered' }))

    const error = await login('a@b.c', 'password11').catch((thrown: unknown) => thrown)

    expect(error).toBeInstanceOf(ApiError)
    expect((error as ApiError).status).toBe(409)
    expect((error as ApiError).message).toBe('that email is already registered')
  })

  it('flags a 401 so the caller can sign out instead of retrying', async () => {
    vi.stubGlobal('fetch', respondWith(401, { error: 'authentication required' }))

    const error = await latestBackup('stale-token').catch((thrown: unknown) => thrown)

    expect((error as ApiError).isUnauthorized).toBe(true)
    expect((error as ApiError).isOffline).toBe(false)
  })

  it('does not leak a raw 500 body to the user', async () => {
    vi.stubGlobal('fetch', respondWith(500, 'panic: runtime error at handlers.go:118'))

    const error = await latestBackup('token').catch((thrown: unknown) => thrown)

    // The key is what the user is shown, so that is what has to be free of the body.
    expect((error as ApiError).messageKey).toBe('error.serverProblem')
    expect((error as ApiError).message).not.toContain('panic')
  })

  it('marks a message the server wrote, so it is not mistaken for one the app can translate', async () => {
    vi.stubGlobal('fetch', respondWith(409, { error: 'that email is already registered' }))

    const error = await latestBackup('token').catch((thrown: unknown) => thrown)

    // Null means "the server's own words". The account panel shows them as they arrived rather
    // than trading that specificity for a generic translated line.
    expect((error as ApiError).messageKey).toBeNull()
    expect((error as ApiError).message).toBe('that email is already registered')
  })

  it('names its own failures with a key the app can translate', async () => {
    vi.stubGlobal('fetch', () => Promise.reject(new TypeError('Failed to fetch')))

    const error = await latestBackup('token').catch((thrown: unknown) => thrown)

    expect((error as ApiError).messageKey).toBe('error.network')
    expect((error as ApiError).isOffline).toBe(true)
  })

  it('resolves a 204 without trying to parse a body', async () => {
    vi.stubGlobal('fetch', respondWith(204))
    await expect(deleteBackups('token')).resolves.toBeUndefined()
  })

  it('strips a trailing slash off the configured base URL', async () => {
    vi.stubEnv('VITE_API_URL', `${API_URL}/`)
    const fetchSpy = respondWith(200, [])
    vi.stubGlobal('fetch', fetchSpy)

    await latestBackup('token')

    expect(fetchSpy).toHaveBeenCalledWith(`${API_URL}/v1/backups/latest`, expect.anything())
  })
})

describe('uploadBackup', () => {
  it('sends the backup as the whole body, so the payload is what parseBackup will read back', async () => {
    const fetchSpy = respondWith(201, { id: 'x', formatVersion: 2, sizeBytes: 1, createdAt: '' })
    vi.stubGlobal('fetch', fetchSpy)

    await uploadBackup('token', backup, 'Pixel 8')

    const [url, init] = (fetchSpy as unknown as ReturnType<typeof vi.fn>).mock.calls[0] as [string, RequestInit]
    expect(url).toBe(`${API_URL}/v1/backups/latest`)
    expect(init.method).toBe('PUT')
    expect(JSON.parse(init.body as string)).toEqual(backup)

    const headers = init.headers as Record<string, string>
    expect(headers.Authorization).toBe('Bearer token')
    expect(headers['X-Device-Label']).toBe('Pixel 8')
  })

  it('omits the device label header when there is nothing to report', async () => {
    const fetchSpy = respondWith(201, { id: 'x', formatVersion: 2, sizeBytes: 1, createdAt: '' })
    vi.stubGlobal('fetch', fetchSpy)

    await uploadBackup('token', backup)

    const [, init] = (fetchSpy as unknown as ReturnType<typeof vi.fn>).mock.calls[0] as [string, RequestInit]
    expect(init.headers as Record<string, string>).not.toHaveProperty('X-Device-Label')
  })
})
