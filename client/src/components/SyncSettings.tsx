import { useEffect, useState } from 'react'
import { syncConfigured } from '../lib/api'
import { formatTimestamp } from '../lib/formatDate'
import type { Locale, MessageKey, TFunction } from '../lib/i18n'
import { useLocale, useT } from '../store/localeStore'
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
  const [fieldError, setFieldError] = useState<{ field: 'email' | 'password'; messageKey: MessageKey } | null>(null)
  const t = useT()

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
      setFieldError({ field: 'email', messageKey: 'sync.emailRequired' })
      return
    }
    if (!password) {
      setFieldError({ field: 'password', messageKey: 'sync.passwordRequired' })
      return
    }
    if (mode === 'register' && password.length < MIN_PASSWORD) {
      setFieldError({ field: 'password', messageKey: 'sync.passwordTooShort' })
      return
    }

    setFieldError(null)
    if (mode === 'register') void register(email, password)
    else void signIn(email, password)
  }

  return (
    <form className="sync-form" noValidate onSubmit={handleSubmit}>
      <label className="sync-field">
        <span className="setting-row-label">{t('sync.email')}</span>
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
        <span className="setting-row-label">{t('sync.password')}</span>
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
          {t(fieldError.messageKey, { min: MIN_PASSWORD })}
        </p>
      )}

      <div className="sync-actions">
        <button type="submit" className="btn is-primary" disabled={busy}>
          {busy ? t('sync.working') : mode === 'register' ? t('sync.createAccount') : t('sync.signIn')}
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
          {mode === 'register' ? t('sync.haveAccount') : t('sync.createOne')}
        </button>
      </div>

      <p className="setting-hint">
        {mode === 'register' ? t('sync.registerHint', { min: MIN_PASSWORD }) : t('sync.signInHint')}
      </p>
    </form>
  )
}

function SignedIn() {
  const t = useT()
  const locale = useLocale()
  const [armedRestore, setArmedRestore] = useState(false)
  const [armedDelete, setArmedDelete] = useState(false)
  const [chosenBackupId, setChosenBackupId] = useState<string | null>(null)

  const session = useSyncStore((state) => state.session)
  const busy = useSyncStore((state) => state.busy)
  const backups = useSyncStore((state) => state.backups)
  const backUpNow = useSyncStore((state) => state.backUpNow)
  const restoreFromServer = useSyncStore((state) => state.restoreFromServer)
  const deleteServerCopy = useSyncStore((state) => state.deleteServerCopy)
  const signOut = useSyncStore((state) => state.signOut)

  const lastBackupAt = backups[0]?.createdAt ?? null
  // A choice the list no longer holds — pruned by an upload since — falls back to the newest.
  const restoreId = backups.find((backup) => backup.id === chosenBackupId)?.id ?? backups[0]?.id

  function disarm() {
    setArmedRestore(false)
    setArmedDelete(false)
    setChosenBackupId(null)
  }

  return (
    <div className="sync-account">
      <p className="sync-identity">
        <span className="setting-row-label">{t('sync.signedInAs')}</span>
        <span className="sync-email">{session?.email}</span>
      </p>

      <p className="sync-identity">
        <span className="setting-row-label">{t('sync.lastBackup')}</span>
        <span className="sync-email tabular">
          {lastBackupAt === null ? t('sync.noBackupYet') : formatWhen(lastBackupAt, locale, t)}
        </span>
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
          {busy ? t('sync.working') : t('sync.backUpNow')}
        </button>

        {armedRestore ? (
          <span className="sync-confirm hazard-zone">
            <button
              type="button"
              className="btn is-danger"
              disabled={busy}
              onClick={() => void restoreFromServer(restoreId)}
            >
              {t('sync.replaceAndRestore')}
            </button>
            <button type="button" className="btn is-quiet" onClick={disarm}>
              {t('sync.cancel')}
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
            {t('sync.restoreFromServer')}
          </button>
        )}

        <button type="button" className="btn is-quiet" disabled={busy} onClick={signOut}>
          {t('sync.signOut')}
        </button>

        {armedDelete ? (
          <span className="sync-confirm hazard-zone">
            <button type="button" className="btn is-danger" disabled={busy} onClick={() => void deleteServerCopy()}>
              {t('sync.deleteServerCopy')}
            </button>
            <button type="button" className="btn is-quiet" onClick={disarm}>
              {t('sync.cancel')}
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
            {t('sync.deleteServerCopy')}
          </button>
        )}
      </div>

      {armedRestore && backups.length > 1 && (
        <label className="sync-field">
          <span className="setting-row-label">{t('sync.snapshot')}</span>
          <select
            className="control"
            value={restoreId}
            disabled={busy}
            onChange={(event) => setChosenBackupId(event.target.value)}
          >
            {backups.map((backup) => (
              <option key={backup.id} value={backup.id}>
                {backup.deviceLabel
                  ? t('sync.snapshotFrom', { when: formatWhen(backup.createdAt, locale, t), device: backup.deviceLabel })
                  : formatWhen(backup.createdAt, locale, t)}
              </option>
            ))}
          </select>
        </label>
      )}
      {armedRestore && (
        <p className="setting-hint is-warning">{t('sync.restoreWarning')}</p>
      )}
      {armedDelete && (
        <p className="setting-hint is-warning">{t('sync.deleteWarning')}</p>
      )}
      {!armedRestore && !armedDelete && (
        <p className="setting-hint">{t('sync.backUpHint')}</p>
      )}
    </div>
  )
}

function SyncSettings() {
  const t = useT()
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
          <p className={`setting-hint ${message.kind === 'error' ? 'is-error' : ''}`}>
            {/* A null key means the server wrote this sentence; it is shown as it arrived. */}
            {message.messageKey === null ? message.text : t(message.messageKey, message.params)}
          </p>
        )}
      </div>
    </div>
  )
}

/** Rendered only when a server is configured — a build without one has no account at all. */
export default function SyncSettingsSection() {
  return syncConfigured() ? <SyncSettings /> : null
}


function formatWhen(iso: string, locale: Locale, t: TFunction): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return t('sync.unknownTime')
  return formatTimestamp(date, locale)
}
