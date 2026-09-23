/**
 * Whether the browser has promised to keep this origin's storage. Without that promise IndexedDB is
 * "best-effort": the browser may evict it under storage pressure, and for an app whose log exists
 * nowhere else until the user exports it, eviction is the whole log.
 *
 * Every call fails soft. Some browsers lack the API and some reject from private windows; neither
 * is a reason to tell the lifter anything other than what is true.
 */
export type StoragePersistence = 'persisted' | 'best-effort' | 'unsupported'

function storageManager(): StorageManager | null {
  if (typeof navigator === 'undefined') return null
  const storage = navigator.storage
  return storage && typeof storage.persist === 'function' && typeof storage.persisted === 'function' ? storage : null
}

export async function storagePersistence(): Promise<StoragePersistence> {
  const storage = storageManager()
  if (!storage) return 'unsupported'
  try {
    return (await storage.persisted()) ? 'persisted' : 'best-effort'
  } catch {
    return 'unsupported'
  }
}

/** Resolves with what the browser settled on. Firefox answers with a permission prompt, the others silently. */
export async function requestPersistentStorage(): Promise<StoragePersistence> {
  const storage = storageManager()
  if (!storage) return 'unsupported'
  try {
    return (await storage.persist()) ? 'persisted' : 'best-effort'
  } catch {
    return 'best-effort'
  }
}

let askedThisSession = false

/**
 * Asked once the log has something in it rather than at boot: in Firefox the request is a prompt,
 * and a prompt on first launch, before a single set exists, asks the lifter to protect nothing.
 * Once per launch, and never when the answer is already yes, so a browser that remembers a refusal
 * is not asked again on every set.
 */
export function ensurePersistentStorage(): void {
  if (askedThisSession) return
  askedThisSession = true
  void storagePersistence().then((state) => {
    if (state === 'best-effort') void requestPersistentStorage()
  })
}
