/*
 * Every value this app keeps in `localStorage` goes through these two. The store can refuse — a
 * full quota, private browsing, blocked site data — and some browsers throw on the *read* when
 * storage is blocked, which at module load is a blank app. A refusal must never throw out of the
 * event handler or the boot that asked; the caller decides what to say about it.
 */

/** `null` for no value, and for a store that cannot be read at all. */
export function readPref(key: string): string | null {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}

/** `null` removes the key. Reports whether the write landed. */
export function writePref(key: string, value: string | null): boolean {
  try {
    if (value === null) localStorage.removeItem(key)
    else localStorage.setItem(key, value)
    return true
  } catch {
    return false
  }
}
