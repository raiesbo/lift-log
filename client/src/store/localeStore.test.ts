import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

/*
 * The one preference store with a test, because two of its rules are decisions rather than
 * plumbing: a detected language must not be stored as if it were chosen, and a catalog that will
 * not load must report English rather than leave the app half-Spanish.
 *
 * The DOM it touches is three properties wide, so it is stubbed rather than pulling in jsdom.
 */

function fakeStorage() {
  const entries = new Map<string, string>()
  return {
    getItem: (key: string) => entries.get(key) ?? null,
    setItem: (key: string, value: string) => void entries.set(key, value),
    removeItem: (key: string) => void entries.delete(key),
    entries,
  }
}

function fakeDocument() {
  const meta = { content: '', setAttribute: (_: string, value: string) => void (meta.content = value) }
  return {
    documentElement: { lang: '' } as { lang: string },
    querySelector: (selector: string) => (selector.includes('description') ? meta : null),
    meta,
  }
}

let storage: ReturnType<typeof fakeStorage>
let doc: ReturnType<typeof fakeDocument>

beforeEach(() => {
  vi.resetModules()
  storage = fakeStorage()
  doc = fakeDocument()
  vi.stubGlobal('localStorage', storage)
  vi.stubGlobal('document', doc)
  vi.stubGlobal('navigator', { languages: ['en-GB'], language: 'en-GB' })
})

afterEach(() => {
  vi.unstubAllGlobals()
})

async function load() {
  return import('./localeStore')
}

describe('initLocale', () => {
  it('opens in English on an English device', async () => {
    const { initLocale, useLocaleStore } = await load()
    await initLocale()

    expect(useLocaleStore.getState().locale).toBe('en')
    expect(useLocaleStore.getState().t('log.addSet')).toBe('Add set')
  })

  it('opens in Spanish on a Spanish device, with the catalog already loaded', async () => {
    vi.stubGlobal('navigator', { languages: ['es-ES', 'en'], language: 'es-ES' })
    const { initLocale, useLocaleStore } = await load()
    await initLocale()

    expect(useLocaleStore.getState().locale).toBe('es')
    expect(useLocaleStore.getState().t('log.addSet')).toBe('Añadir')
    expect(useLocaleStore.getState().exerciseName('bench-press')).toBe('Press de banca')
  })

  it('does not persist what it detected', async () => {
    vi.stubGlobal('navigator', { languages: ['es-ES'], language: 'es-ES' })
    const { initLocale } = await load()
    await initLocale()

    // A stored value means "the user picked this"; freezing a guess would strand anyone who
    // later changed their phone.
    expect(storage.entries.has('lift-log:locale')).toBe(false)
  })

  it('lets a stored choice beat the device', async () => {
    storage.entries.set('lift-log:locale', 'es')
    const { initLocale, useLocaleStore } = await load()
    await initLocale()

    expect(useLocaleStore.getState().locale).toBe('es')
  })

  it('marks the document so a screen reader reads the right language', async () => {
    vi.stubGlobal('navigator', { languages: ['es'], language: 'es' })
    const { initLocale } = await load()
    await initLocale()

    expect(doc.documentElement.lang).toBe('es')
    expect(doc.meta.content).toBe('Registra tus levantamientos, siempre sin conexión.')
  })
})

describe('setLocale', () => {
  it('swaps the whole bundle — messages, exercise names and the document marks', async () => {
    const { initLocale, useLocaleStore } = await load()
    await initLocale()
    expect(useLocaleStore.getState().t('nav.history')).toBe('History')

    await useLocaleStore.getState().setLocale('es')

    const next = useLocaleStore.getState()
    expect(next.locale).toBe('es')
    expect(next.t('nav.history')).toBe('Diario')
    expect(next.exerciseName('squat')).toBe('Sentadilla')
    expect(doc.documentElement.lang).toBe('es')
  })

  it('persists the choice, unlike detection', async () => {
    const { initLocale, useLocaleStore } = await load()
    await initLocale()
    await useLocaleStore.getState().setLocale('es')

    expect(storage.entries.get('lift-log:locale')).toBe('es')
  })

  it('gives `t` a new identity, which is what re-renders the page under the drawer', async () => {
    const { initLocale, useLocaleStore } = await load()
    await initLocale()
    const before = useLocaleStore.getState().t

    await useLocaleStore.getState().setLocale('es')

    expect(useLocaleStore.getState().t).not.toBe(before)
  })

  it('keeps `t` stable when nothing changes, so memoised subtrees are not invalidated', async () => {
    const { initLocale, useLocaleStore } = await load()
    await initLocale()
    const first = useLocaleStore.getState().t
    const second = useLocaleStore.getState().t

    expect(second).toBe(first)
  })

  it('falls back to English rather than rejecting when the catalog will not load', async () => {
    vi.doMock('../lib/i18n/messages/es', () => {
      throw new Error('offline, and the service worker has not precached this yet')
    })
    const { useLocaleStore } = await load()

    await expect(useLocaleStore.getState().setLocale('es')).resolves.toBeUndefined()
    expect(useLocaleStore.getState().t('log.addSet')).toBe('Add set')
    // Reports English rather than claiming a Spanish it cannot render, or dates and plurals
    // would be Spanish over English copy.
    expect(useLocaleStore.getState().locale).toBe('en')
    expect(doc.documentElement.lang).toBe('en')
  })
})
