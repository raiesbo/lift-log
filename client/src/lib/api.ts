import { googleClientId } from './googleSignIn'
import type { MessageKey } from './i18n'
import type { SyncEntry } from './sync'

/**
 * Read lazily rather than captured at module load so tests can stub the environment, and so
 * an unset value is a runtime condition the UI can branch on rather than a build failure.
 */
function baseUrl(): string {
  return (import.meta.env.VITE_API_URL ?? '').replace(/\/+$/, '')
}

/** False in a build without a server or a Google client, which is the app exactly as it was before sync. */
export function syncConfigured(): boolean {
  return baseUrl() !== '' && googleClientId() !== ''
}

/**
 * `status` is 0 when the request never reached a server — offline, DNS failure, CORS.
 *
 * **`messageKey` is set when the client composed the failure and null when the sentence came from
 * the server.** The server writes English this build cannot translate, so a caller renders
 * `t(messageKey)` when there is one and falls back to `message` when there is not — keeping
 * "that email is already registered" rather than a generic translated line. Giving those
 * responses a stable code is a server change.
 */
export class ApiError extends Error {
  readonly status: number
  readonly messageKey: MessageKey | null

  constructor(status: number, message: string, messageKey: MessageKey | null = null) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.messageKey = messageKey
  }

  get isOffline(): boolean {
    return this.status === 0
  }

  get isUnauthorized(): boolean {
    return this.status === 401
  }

  /** A real Google account the server does not grant sync to. Accounts are invited, never created here. */
  get isForbidden(): boolean {
    return this.status === 403
  }
}

export interface AuthUser {
  id: string
  email: string
  createdAt: string
}

export interface AuthResponse {
  token: string
  user: AuthUser
}

export interface SyncRequest {
  /** Null on a device's first sync with this account, which asks for everything. */
  cursor: string | null
  changes: SyncEntry[]
}

export interface SyncResponse {
  /** Opaque, and the server's own: device clocks never decide what a pull returns. */
  cursor: string
  /** Everything stored since the request's cursor, this device's own just-pushed entries included. */
  changes: SyncEntry[]
  /** True when the server held back the rest of the changes for another round. */
  more: boolean
}

interface RequestOptions {
  method?: string
  token?: string
  body?: unknown
  headers?: Record<string, string>
}

async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  if (!syncConfigured()) {
    throw new ApiError(0, 'This build has no sync server configured.', 'error.notConfigured')
  }

  const { method = 'GET', token, body, headers = {} } = options

  let response: Response
  try {
    response = await fetch(`${baseUrl()}${path}`, {
      method,
      headers: {
        ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...headers,
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    })
  } catch {
    // A rejected fetch is the normal state for this app, not an exception worth propagating raw.
    throw new ApiError(0, "Couldn't reach the server. Check your connection and try again.", 'error.network')
  }

  if (!response.ok) {
    const { message, messageKey } = await errorMessage(response)
    throw new ApiError(response.status, message, messageKey)
  }

  if (response.status === 204) return undefined as T

  try {
    return (await response.json()) as T
  } catch {
    throw new ApiError(response.status, 'The server sent a response the app could not read.', 'error.unreadable')
  }
}

interface FailureMessage {
  message: string
  /** Null means the sentence is the server's own. */
  messageKey: MessageKey | null
}

async function errorMessage(response: Response): Promise<FailureMessage> {
  try {
    const body: unknown = await response.json()
    if (body !== null && typeof body === 'object' && 'error' in body && typeof body.error === 'string') {
      return { message: body.error, messageKey: null }
    }
  } catch {
    // Fall through to the generic message below.
  }

  return response.status >= 500
    ? { message: 'The server had a problem. Try again in a moment.', messageKey: 'error.serverProblem' }
    : { message: 'The server rejected that request.', messageKey: 'error.rejected' }
}

/**
 * Trades a Google ID token, which lives an hour, for the app's own session token. The server
 * verifies the token and answers 403 for an account not on its allowlist — there is no sign-up.
 */
export function signInWithGoogle(credential: string): Promise<AuthResponse> {
  return request<AuthResponse>('/v1/auth/google', { method: 'POST', body: { credential } })
}

/** Pushes `changes` and pulls whatever is newer than `cursor`, in one round trip. */
export async function sync(token: string, body: SyncRequest): Promise<SyncResponse> {
  const response = await request<unknown>('/v1/sync', { method: 'POST', token, body })
  return parseSyncResponse(response)
}

/**
 * Deletes the synced data and the session behind every device's token. Access itself is the
 * allowlist's, so signing in again later starts an empty account rather than being refused.
 */
export function deleteAccount(token: string): Promise<void> {
  return request<void>('/v1/account', { method: 'DELETE', token })
}

function isSyncEntry(value: unknown): value is SyncEntry {
  if (value === null || typeof value !== 'object') return false
  const { kind, id, updatedAt, deleted } = value as Record<string, unknown>
  return (
    typeof kind === 'string' &&
    typeof id === 'string' &&
    typeof updatedAt === 'number' &&
    Number.isFinite(updatedAt) &&
    typeof deleted === 'boolean'
  )
}

/**
 * The envelope only. Each entry's `data` is checked against its kind where it is applied, and a
 * malformed entry is dropped there rather than refusing the batch — one bad record must not stop a
 * device from ever syncing again.
 */
function parseSyncResponse(value: unknown): SyncResponse {
  if (value !== null && typeof value === 'object') {
    const { cursor, changes, more } = value as Record<string, unknown>
    if (typeof cursor === 'string' && Array.isArray(changes)) {
      return { cursor, changes: changes.filter(isSyncEntry), more: more === true }
    }
  }
  throw new ApiError(200, 'The server sent a response the app could not read.', 'error.unreadable')
}
