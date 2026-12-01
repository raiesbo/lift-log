import { useEffect, useRef, useState } from 'react'
import { syncConfigured } from '../lib/api'
import { formatTimestamp } from '../lib/formatDate'
import { googleClientId, loadGoogleIdentity, type GoogleIdentity } from '../lib/googleSignIn'
import type { Locale, TFunction } from '../lib/i18n'
import { useLocale, useT } from '../store/localeStore'
import { useSyncStore } from '../store/syncStore'
import { useThemeStore } from '../store/themeStore'
import HazardConfirm from './HazardConfirm'
import './SyncSettings.css'

type ButtonState = 'loading' | 'ready' | 'failed'

let initializedWith: GoogleIdentity | null = null

/**
 * Google draws its own button: the ID token it hands back is the only credential the app ever sees.
 * There is no sign-up anywhere — an account the server's allowlist doesn't name is refused with 403.
 */
function SignedOut() {
  const t = useT()
  const locale = useLocale()
  const theme = useThemeStore((state) => state.theme)
  const busy = useSyncStore((state) => state.busy)
  const button = useRef<HTMLDivElement>(null)
  const [state, setState] = useState<ButtonState>('loading')
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let cancelled = false
    loadGoogleIdentity().then(
      (identity) => {
        if (cancelled || !button.current) return
        if (initializedWith !== identity) {
          identity.initialize({
            client_id: googleClientId(),
            callback: ({ credential }) => void useSyncStore.getState().signInWithGoogle(credential),
          })
          initializedWith = identity
        }
        button.current.replaceChildren()
        identity.renderButton(button.current, {
          theme: theme === 'dark' ? 'filled_black' : 'outline',
          size: 'large',
          shape: 'pill',
          text: 'signin_with',
          locale,
        })
        setState('ready')
      },
      () => {
        if (!cancelled) setState('failed')
      },
    )
    return () => {
      cancelled = true
    }
  }, [attempt, locale, theme])

  return (
    <div className="sync-form">
      <div ref={button} className="sync-google" hidden={state !== 'ready' || busy} />

      {busy && <p className="setting-hint">{t('sync.working')}</p>}
      {state === 'loading' && !busy && <p className="setting-hint">{t('sync.loadingGoogle')}</p>}
      {state === 'failed' && (
        <div className="sync-actions">
          <p className="setting-hint is-error">{t('sync.googleUnavailable')}</p>
          <button type="button" className="btn" onClick={() => {
              setState('loading')
              setAttempt((count) => count + 1)
            }}>
            {t('sync.tryAgain')}
          </button>
        </div>
      )}

      <p className="setting-hint">{t('sync.signInHint')}</p>
    </div>
  )
}

function SignedIn() {
  const t = useT()
  const locale = useLocale()
  const [armedDelete, setArmedDelete] = useState(false)

  const session = useSyncStore((state) => state.session)
  const busy = useSyncStore((state) => state.busy)
  const syncing = useSyncStore((state) => state.syncing)
  const syncNow = useSyncStore((state) => state.syncNow)
  const deleteAccount = useSyncStore((state) => state.deleteAccount)
  const signOut = useSyncStore((state) => state.signOut)

  const lastSyncedAt = session?.lastSyncedAt ?? null

  return (
    <div className="sync-account">
      <p className="sync-identity">
        <span className="setting-row-label">{t('sync.signedInAs')}</span>
        <span className="sync-email">{session?.email}</span>
      </p>

      <p className="sync-identity">
        <span className="setting-row-label">{t('sync.lastSynced')}</span>
        <span className="sync-email tabular">
          {lastSyncedAt === null ? t('sync.notSyncedYet') : formatWhen(lastSyncedAt, locale, t)}
        </span>
      </p>

      <div className="sync-actions">
        <button
          type="button"
          className="btn is-primary"
          disabled={busy || syncing}
          onClick={() => {
            setArmedDelete(false)
            void syncNow()
          }}
        >
          {syncing ? t('sync.syncing') : t('sync.syncNow')}
        </button>

        <button type="button" className="btn is-quiet" disabled={busy} onClick={signOut}>
          {t('sync.signOut')}
        </button>

        {armedDelete ? (
          <HazardConfirm
            confirmLabel={t('sync.deleteAccount')}
            cancelLabel={t('sync.cancel')}
            onConfirm={() => void deleteAccount()}
            onCancel={() => setArmedDelete(false)}
            disabled={busy}
          />
        ) : (
          <button
            type="button"
            className="btn is-danger-quiet"
            disabled={busy}
            onClick={() => setArmedDelete(true)}
          >
            {t('sync.deleteAccount')}
          </button>
        )}
      </div>

      {armedDelete ? (
        <p className="setting-hint is-warning">{t('sync.deleteWarning')}</p>
      ) : (
        <p className="setting-hint">{t('sync.syncHint')}</p>
      )}
    </div>
  )
}

function SyncSettings() {
  const t = useT()
  const session = useSyncStore((state) => state.session)
  const message = useSyncStore((state) => state.message)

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
