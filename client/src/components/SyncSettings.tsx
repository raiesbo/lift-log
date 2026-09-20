import { useEffect, useState } from 'react'
import { syncConfigured } from '../lib/api'
import { useSyncStore } from '../store/syncStore'
import './SyncSettings.css'

type Mode = 'signIn' | 'register'

/** The one rule the server enforces on a new password, stated here so the form can say it first. */
const MIN_PASSWORD = 10

function SignedOut() {
  const [mode, setMode] = useState<Mode>('signIn')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  /*
   * The product validates, not the platform. `required`, `type="email"` and `minLength` raised the
   * browser's own bubble here — the only place in the app that still did, and on the one form a
   * stranger meets first. `type="email"` stays for the keyboard it summons on a phone; `noValidate`
   * is what stops it also being the check.
   */
  const [fieldError, setFieldError] = useState<{ field: 'email' | 'password'; message: string } | null>(null)

  const busy = useSyncStore((state) => state.busy)
  const register = useSyncStore((state) => state.register)
  const signIn = useSyncStore((state) => state.signIn)
  const clearMessage = useSyncStore((state) => state.clearMessage)

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault()

    // Shape only, and deliberately not a pattern that tries to be clever: the server is the
    // authority on whether an address exists, and a regex that rejects a valid address is worse
    // than one that lets a typo through to a real answer.
    if (!email.trim() || !email.includes('@')) {
      setFieldError({ field: 'email', message: 'Enter the email address for your account.' })
      return
    }
    if (!password) {
      setFieldError({ field: 'password', message: 'Enter your password.' })
      return
    }
    if (mode === 'register' && password.length < MIN_PASSWORD) {
      setFieldError({
        field: 'password',
        message: `Use at least ${MIN_PASSWORD} characters — this is the only thing standing between someone and your log.`,
      })
      return
    }

    setFieldError(null)
    if (mode === 'register') void register(email, password)
    else void signIn(email, password)
  }

  return (
    <form className="sync-form" noValidate onSubmit={handleSubmit}>
      <label className="sync-field">
        <span className="setting-row-label">Email</span>
        <input
          className="control"
          type="email"
          autoComplete="email"
          value={email}
          onChange={(event) => {
            setEmail(event.target.value)
            setFieldError(null)
          }}
          aria-invalid={fieldError?.field === 'email' || undefined}
          aria-describedby={fieldError?.field === 'email' ? 'sync-field-error' : undefined}
        />
      </label>

      <label className="sync-field">
        <span className="setting-row-label">Password</span>
        <input
          className="control"
          type="password"
          autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
          // Kept: the server refuses longer, and a field that silently drops the tail of a pasted
          // password would fail at sign-in with nothing to point at.
          maxLength={72}
          value={password}
          onChange={(event) => {
            setPassword(event.target.value)
            setFieldError(null)
          }}
          aria-invalid={fieldError?.field === 'password' || undefined}
          aria-describedby={fieldError?.field === 'password' ? 'sync-field-error' : undefined}
        />
      </label>

      {fieldError && (
        <p className="field-error" role="alert" id="sync-field-error">
          {fieldError.message}
        </p>
      )}

      <div className="sync-actions">
        <button type="submit" className="btn is-primary" disabled={busy}>
          {busy ? 'Working…' : mode === 'register' ? 'Create account' : 'Sign in'}
        </button>
        <button
          type="button"
          className="btn is-quiet"
          onClick={() => {
            clearMessage()
            setFieldError(null)
            setMode(mode === 'register' ? 'signIn' : 'register')
          }}
        >
          {mode === 'register' ? 'I have an account' : 'Create one'}
        </button>
      </div>

      <p className="setting-hint">
        {mode === 'register'
          ? `An account keeps a copy of your log on the server so you can restore it on another device. Pick a password of ${MIN_PASSWORD} to 72 characters.`
          : 'Sign in to back up your log, or to restore it onto this device.'}
      </p>
    </form>
  )
}

function SignedIn() {
  const [armedRestore, setArmedRestore] = useState(false)
  const [armedDelete, setArmedDelete] = useState(false)

  const session = useSyncStore((state) => state.session)
  const busy = useSyncStore((state) => state.busy)
  const lastBackupAt = useSyncStore((state) => state.lastBackupAt)
  const backUpNow = useSyncStore((state) => state.backUpNow)
  const restoreFromServer = useSyncStore((state) => state.restoreFromServer)
  const deleteServerCopy = useSyncStore((state) => state.deleteServerCopy)
  const signOut = useSyncStore((state) => state.signOut)

  function disarm() {
    setArmedRestore(false)
    setArmedDelete(false)
  }

  return (
    <div className="sync-account">
      <p className="sync-identity">
        <span className="setting-row-label">Signed in as</span>
        <span className="sync-email">{session?.email}</span>
      </p>

      <p className="sync-identity">
        <span className="setting-row-label">Last backup</span>
        <span className="sync-email tabular">{lastBackupAt === null ? 'None yet' : formatWhen(lastBackupAt)}</span>
      </p>

      <div className="sync-actions">
        <button
          type="button"
          className="btn is-primary"
          disabled={busy}
          onClick={() => {
            disarm()
            void backUpNow()
          }}
        >
          {busy ? 'Working…' : 'Back up now'}
        </button>

        {armedRestore ? (
          <span className="sync-confirm hazard-zone">
            <button type="button" className="btn is-danger" disabled={busy} onClick={() => void restoreFromServer()}>
              Replace &amp; restore
            </button>
            <button type="button" className="btn is-quiet" onClick={disarm}>
              Cancel
            </button>
          </span>
        ) : (
          <button
            type="button"
            className="btn"
            disabled={busy || lastBackupAt === null}
            onClick={() => {
              disarm()
              setArmedRestore(true)
            }}
          >
            Restore from server
          </button>
        )}

        <button type="button" className="btn is-quiet" disabled={busy} onClick={signOut}>
          Sign out
        </button>

        {armedDelete ? (
          <span className="sync-confirm hazard-zone">
            <button type="button" className="btn is-danger" disabled={busy} onClick={() => void deleteServerCopy()}>
              Delete server copy
            </button>
            <button type="button" className="btn is-quiet" onClick={disarm}>
              Cancel
            </button>
          </span>
        ) : (
          <button
            type="button"
            className="btn is-danger-quiet"
            disabled={busy || lastBackupAt === null}
            onClick={() => {
              disarm()
              setArmedDelete(true)
            }}
          >
            Delete server copy
          </button>
        )}
      </div>

      {armedRestore && (
        <p className="setting-hint is-warning">
          This replaces everything on this device with the server&apos;s copy. Back up first if this device has newer sets.
        </p>
      )}
      {armedDelete && (
        <p className="setting-hint is-warning">
          This deletes every stored copy from the server. Your log stays on this device.
        </p>
      )}
      {!armedRestore && !armedDelete && (
        <p className="setting-hint">
          Backing up replaces the server&apos;s copy. The last five are kept, so a mistake can be undone.
        </p>
      )}
    </div>
  )
}

function SyncSettings() {
  const session = useSyncStore((state) => state.session)
  const message = useSyncStore((state) => state.message)
  const verifySession = useSyncStore((state) => state.verifySession)

  useEffect(() => {
    void verifySession()
  }, [verifySession])

  return (
    <div className="sync-settings">
      {session === null ? <SignedOut /> : <SignedIn />}

      <div aria-live="polite">
        {message !== null && (
          <p className={`setting-hint ${message.kind === 'error' ? 'is-error' : ''}`}>{message.text}</p>
        )}
      </div>
    </div>
  )
}

/** Rendered only when a server is configured — a build without one has no account at all. */
export default function SyncSettingsSection() {
  return syncConfigured() ? <SyncSettings /> : null
}


function formatWhen(iso: string): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return 'Unknown'

  return date.toLocaleString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}
