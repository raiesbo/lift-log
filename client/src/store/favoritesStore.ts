import { create } from 'zustand'
import { readPref, writePref } from '../lib/prefs'
import { trackLocalChange } from '../lib/sync'

const STORAGE_KEY = 'lift-log:favorites'

/*
 * localStorage rather than Dexie: `ExerciseOptions` renders on the eager Log page at first paint,
 * where a Dexie read would pop the Favorites group in a frame late — and the catalog these ids key
 * off isn't in Dexie either.
 */
function getInitialFavorites(): Set<string> {
  const raw = readPref(STORAGE_KEY)
  if (raw === null) return new Set()

  try {
    const parsed: unknown = JSON.parse(raw)
    if (Array.isArray(parsed) && parsed.every((id) => typeof id === 'string')) return new Set(parsed as string[])
  } catch {
    // A corrupt entry is indistinguishable from none, and clearing it is the fix either way.
  }

  writePref(STORAGE_KEY, null)
  return new Set()
}

function writeFavorites(favorites: Set<string>): boolean {
  return writePref(STORAGE_KEY, JSON.stringify([...favorites]))
}

interface FavoritesState {
  /** One value rather than a list plus a lookup, so membership and order can't disagree. */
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
    void trackLocalChange('pref', 'favorites')
    return next.has(exerciseTypeId)
  },
}))

export function useFavorites(): Set<string> {
  return useFavoritesStore((state) => state.favorites)
}

/* The two halves of "favorites travel with the log" — keep them in step, since a field added to
 * the export and forgotten in the restore reads as data loss. */
export function currentFavorites(): string[] {
  return [...useFavoritesStore.getState().favorites]
}

/** Resolves once the change is queued to sync, which a caller about to reload has to wait for. */
export async function applyBackupFavorites(ids: string[] | undefined): Promise<void> {
  // Absent means the file predates the feature; leave this device's own list alone. An empty array is
  // a real value meaning "none", and does clear it.
  if (ids === undefined) return
  applyRemoteFavorites(ids)
  await trackLocalChange('pref', 'favorites')
}

/** A remote change, applied without being queued to sync straight back. */
export function applyRemoteFavorites(ids: string[]): void {
  const next = new Set(ids)
  writeFavorites(next)
  useFavoritesStore.setState({ favorites: next })
}
