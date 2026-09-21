import { beforeEach, describe, expect, it, vi } from 'vitest'

function stubStorage(initial: Record<string, string> = {}) {
  const store = new Map(Object.entries(initial))
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => void store.set(key, value),
    removeItem: (key: string) => void store.delete(key),
  })
  return store
}

beforeEach(() => {
  vi.resetModules()
  vi.unstubAllGlobals()
})

describe('favoritesStore', () => {
  it('starts empty and persists a toggle as a JSON list', async () => {
    const store = stubStorage()
    const { useFavoritesStore } = await import('./favoritesStore')

    expect(useFavoritesStore.getState().favorites.size).toBe(0)

    useFavoritesStore.getState().toggleFavorite('squat')

    expect([...useFavoritesStore.getState().favorites]).toEqual(['squat'])
    expect(store.get('lift-log:favorites')).toBe('["squat"]')
  })

  it('toggles back off', async () => {
    stubStorage({ 'lift-log:favorites': '["squat","bench-press"]' })
    const { useFavoritesStore } = await import('./favoritesStore')

    useFavoritesStore.getState().toggleFavorite('squat')

    expect([...useFavoritesStore.getState().favorites]).toEqual(['bench-press'])
  })

  it('reads a corrupt entry as no entry and clears it', async () => {
    const store = stubStorage({ 'lift-log:favorites': '{"squat":true}' })
    const { useFavoritesStore } = await import('./favoritesStore')

    expect(useFavoritesStore.getState().favorites.size).toBe(0)
    expect(store.has('lift-log:favorites')).toBe(false)
  })

  it('keeps the old set and reports it when the write is refused', async () => {
    const store = stubStorage({ 'lift-log:favorites': '["squat"]' })
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: () => {
        throw new Error('QuotaExceededError')
      },
      removeItem: (key: string) => void store.delete(key),
    })
    const { useFavoritesStore } = await import('./favoritesStore')

    expect(useFavoritesStore.getState().toggleFavorite('bench-press')).toBe(false)
    expect([...useFavoritesStore.getState().favorites]).toEqual(['squat'])
  })

  it('leaves the device list alone for a backup that predates the feature', async () => {
    stubStorage({ 'lift-log:favorites': '["squat"]' })
    const { applyBackupFavorites, currentFavorites, useFavoritesStore } = await import('./favoritesStore')

    applyBackupFavorites(undefined)
    expect(currentFavorites()).toEqual(['squat'])

    applyBackupFavorites([])
    expect(useFavoritesStore.getState().favorites.size).toBe(0)
  })
})
