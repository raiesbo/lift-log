import type { Backup } from './backup'
import type { MessageKey } from './i18n'

/**
 * Read lazily rather than captured at module load so tests can stub the environment, and so
 * an unset value is a runtime condition the UI can branch on rather than a build failure.
 */
function baseUrl(): string {
  return (import.meta.env.VITE_API_URL ?? '').replace(/\/+$/, '')
}

/** False in a build with no server configured, which is the app exactly as it was before sync. */
export function syncConfigured(): boolean {
  return baseUrl() !== ''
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

export interface BackupMeta {
  id: string
  formatVersion: number
  sizeBytes: number
  deviceLabel?: string
  createdAt: string
}

export interface StoredBackup extends BackupMeta {
  payload: unknown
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

export function register(email: string, password: string): Promise<AuthResponse> {
  return request<AuthResponse>('/v1/auth/register', { method: 'POST', body: { email, password } })
}

export function login(email: string, password: string): Promise<AuthResponse> {
  return request<AuthResponse>('/v1/auth/login', { method: 'POST', body: { email, password } })
}

export function uploadBackup(token: string, backup: Backup, deviceLabel?: string): Promise<BackupMeta> {
  return request<BackupMeta>('/v1/backups/latest', {
    method: 'PUT',
    token,
    body: backup,
    headers: deviceLabel ? { 'X-Device-Label': deviceLabel } : {},
  })
}

export function latestBackup(token: string): Promise<StoredBackup> {
  return request<StoredBackup>('/v1/backups/latest', { token })
}

export function getBackup(token: string, backupId: string): Promise<StoredBackup> {
  return request<StoredBackup>(`/v1/backups/${encodeURIComponent(backupId)}`, { token })
}

export function listBackups(token: string): Promise<BackupMeta[]> {
  return request<BackupMeta[]>('/v1/backups', { token })
}

export function deleteBackups(token: string): Promise<void> {
  return request<void>('/v1/backups', { method: 'DELETE', token })
}
