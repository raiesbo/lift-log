import { create } from 'zustand'

const STORAGE_KEY = 'lift-log:favorites'

/*
 * Favorites are a list of catalog ids, not a flag on an exercise: `EXERCISE_CATALOG` is a compiled
 * constant with nothing to set a flag on, so this overlays it the way the i18n name map and the art
 * map already do.
 *
 * It lives in localStorage rather than Dexie for three reasons, and the middle one is the load-bearing
 * one: nothing about a flat set of ≤91 short strings is relational; `ExerciseOptions` renders on the
 * eager Log page at first paint, where a Dexie read would pop the Favorites group in a frame late; and
 * the catalog it keys off isn't in Dexie either.
 */
function getInitialFavorites(): Set<string> {
  const raw = localStorage.getItem(STORAGE_KEY)
  if (raw === null) return new Set()

  try {
    const parsed: unknown = JSON.parse(raw)
    if (Array.isArray(parsed) && parsed.every((id) => typeof id === 'string')) return new Set(parsed as string[])
  } catch {
    // A corrupt entry is indistinguishable from none, and clearing it is the fix either way.
  }

  localStorage.removeItem(STORAGE_KEY)
  return new Set()
}

/**
 * Reports whether the write landed rather than throwing out of an event handler. A refused local
 * write — full quota, private browsing, an evicted store — is a normal state this app has to fail
 * soft on, and the caller is the only place that knows what to say about it.
 */
function writeFavorites(favorites: Set<string>): boolean {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify([...favorites]))
    return true
  } catch {
    return false
  }
}

interface FavoritesState {
  /** One value rather than a list plus a lookup, so membership and order can't disagree. Replaced on
   *  every toggle — components read it as state, never mutate it. */
  favorites: Set<string>
  /** Returns the state it settled on, so a caller can announce it; a refused write keeps the old set. */
  toggleFavorite: (exerciseTypeId: string) => boolean
}

export const useFavoritesStore = create<FavoritesState>((set, get) => ({
  favorites: getInitialFavorites(),
  toggleFavorite: (exerciseTypeId) => {
    const next = new Set(get().favorites)
    if (!next.delete(exerciseTypeId)) next.add(exerciseTypeId)
    if (!writeFavorites(next)) return get().favorites.has(exerciseTypeId)
    set({ favorites: next })
    return next.has(exerciseTypeId)
  },
}))

export function useFavorites(): Set<string> {
  return useFavoritesStore((state) => state.favorites)
}

/*
 * The two halves of "favorites travel with the log", exported together for the reason
 * `settingsStore`'s pair is: a field added to the export and forgotten in the restore reads as data
 * loss. Ids are deliberately not checked against the catalog — `lib/backup.ts` doesn't check
 * `exerciseTypeId` either, and an id this build has never heard of simply doesn't render.
 */
export function currentFavorites(): string[] {
  return [...useFavoritesStore.getState().favorites]
}

export function applyBackupFavorites(ids: string[] | undefined): void {
  // Absent means the file predates the feature; leave this device's own list alone. An empty array is
  // a real value meaning "none", and does clear it.
  if (ids === undefined) return
  const next = new Set(ids)
  writeFavorites(next)
  useFavoritesStore.setState({ favorites: next })
}
