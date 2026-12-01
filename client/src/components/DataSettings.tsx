import { useRef, useState } from 'react'
import { backupFilename, BackupError, clearAllData, parseBackup } from '../lib/backup'
import type { MessageKey, TParams } from '../lib/i18n'
import { restoreDevice, snapshotDevice } from '../store/deviceBackup'
import { useT } from '../store/localeStore'
import { useSyncStore } from '../store/syncStore'
import HazardConfirm from './HazardConfirm'
import './DataSettings.css'

/** The key rather than the sentence, so a status already on screen follows a language change. */
type Status =
  | { kind: 'idle' }
  | { kind: 'error'; messageKey: MessageKey; params?: TParams }
  | { kind: 'done'; messageKey: MessageKey; params?: TParams }

/** Which destructive action is one tap away from running. */
type Armed = 'none' | 'import' | 'clear'

function DataSettings() {
  const t = useT()
  const fileInput = useRef<HTMLInputElement>(null)
  const [status, setStatus] = useState<Status>({ kind: 'idle' })
  const [armed, setArmed] = useState<Armed>('none')
  // Signed in, a restore or a clear is a change like any other, and it reaches every device.
  const signedIn = useSyncStore((state) => state.session !== null)

  async function handleExport() {
    setArmed('none')
    try {
      const backup = await snapshotDevice()
      const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' })
      const url = URL.createObjectURL(blob)
      const anchor = document.createElement('a')
      anchor.href = url
      anchor.download = backupFilename()
      // The anchor has to be in the document for the download to fire in some browsers, and the
      // blob URL has to outlive this task — revoking synchronously can cancel the download.
      document.body.appendChild(anchor)
      anchor.click()
      anchor.remove()
      setTimeout(() => URL.revokeObjectURL(url), 0)
      setStatus({
        kind: 'done',
        messageKey: 'data.exported',
        params: {
          workouts: backup.workouts.length,
          sets: backup.sets.length,
          routines: backup.routines.length,
          favorites: backup.favorites?.length ?? 0,
        },
      })
    } catch {
      setStatus({ kind: 'error', messageKey: 'data.exportFailed' })
    }
  }

  async function handleFile(file: File) {
    try {
      await restoreDevice(parseBackup(await file.text()))
    } catch (error) {
      // `BackupError` names which check refused the file; anything else gets the generic line.
      setStatus({
        kind: 'error',
        messageKey: error instanceof BackupError ? error.messageKey : 'data.importFailed',
      })
    }
  }

  async function handleClear() {
    try {
      await clearAllData()
      window.location.reload()
    } catch {
      setStatus({ kind: 'error', messageKey: 'data.clearFailed' })
    }
  }

  return (
    <div className="data-settings">
      <input
        ref={fileInput}
        type="file"
        accept="application/json,.json"
        hidden
        onChange={(event) => {
          const file = event.target.files?.[0]
          // Reset so picking the same file twice still fires a change event.
          event.target.value = ''
          if (file) handleFile(file)
        }}
      />

      <div className="data-actions">
        <button type="button" className="btn" onClick={handleExport}>
          {t('data.exportBackup')}
        </button>

        {armed === 'import' ? (
          <HazardConfirm
            confirmLabel={t('data.chooseAndReplace')}
            cancelLabel={t('data.cancel')}
            onConfirm={() => fileInput.current?.click()}
            onCancel={() => setArmed('none')}
          />
        ) : (
          <button
            type="button"
            className="btn"
            onClick={() => {
              setStatus({ kind: 'idle' })
              setArmed('import')
            }}
          >
            {t('data.importBackup')}
          </button>
        )}

        {armed === 'clear' ? (
          <HazardConfirm
            confirmLabel={t('data.deleteEverything')}
            cancelLabel={t('data.cancel')}
            onConfirm={handleClear}
            onCancel={() => setArmed('none')}
          />
        ) : (
          <button
            type="button"
            className="btn is-danger-quiet"
            onClick={() => {
              setStatus({ kind: 'idle' })
              setArmed('clear')
            }}
          >
            {t('data.clearAll')}
          </button>
        )}
      </div>

      {/* An export or a failed import otherwise reports itself only in pixels. */}
      <div aria-live="polite">
        {armed === 'import' && status.kind !== 'error' && (
          <p className="setting-hint is-warning">
            {signedIn ? t('data.importWarningSynced') : t('data.importWarning')}
          </p>
        )}
        {armed === 'clear' && (
          <p className="setting-hint is-warning">
            {signedIn ? t('data.clearWarningSynced') : t('data.clearWarning')}
          </p>
        )}
        {armed === 'none' && status.kind === 'idle' && (
          <p className="setting-hint">{t('data.hint')}</p>
        )}
        {status.kind === 'error' && <p className="setting-hint is-error">{t(status.messageKey, status.params)}</p>}
        {status.kind === 'done' && <p className="setting-hint">{t(status.messageKey, status.params)}</p>}
      </div>
    </div>
  )
}

export default DataSettings
