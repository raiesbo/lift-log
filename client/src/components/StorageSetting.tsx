import { useEffect, useState } from 'react'
import { requestPersistentStorage, storagePersistence, type StoragePersistence } from '../lib/persistentStorage'
import { useT } from '../store/localeStore'
import './DataSettings.css'

/**
 * Whether the browser has promised to keep the log, and a way to ask when it hasn't. The Log page
 * already asks once after a set is written; this is where the answer is visible, and the only place
 * the lifter can ask again — which is worth doing after installing the app, since that is usually
 * what changes a browser's mind.
 *
 * Says nothing where the API is missing: a line that can only report "unknown" is noise.
 */
function StorageSetting() {
  const t = useT()
  const [state, setState] = useState<StoragePersistence | null>(null)
  const [refused, setRefused] = useState(false)

  useEffect(() => {
    let current = true
    void storagePersistence().then((next) => {
      if (current) setState(next)
    })
    return () => {
      current = false
    }
  }, [])

  async function handleRequest() {
    const next = await requestPersistentStorage()
    setState(next)
    setRefused(next !== 'persisted')
  }

  if (state === null || state === 'unsupported') return null

  return (
    <div className="storage-setting" aria-live="polite">
      {state === 'persisted' ? (
        <p className="setting-hint">{t('storage.persisted')}</p>
      ) : (
        <>
          <p className={`setting-hint${refused ? '' : ' is-warning'}`}>
            {refused ? t('storage.refused') : t('storage.bestEffort')}
          </p>
          {!refused && (
            <button type="button" className="btn" onClick={handleRequest}>
              {t('storage.request')}
            </button>
          )}
        </>
      )}
    </div>
  )
}

export default StorageSetting
