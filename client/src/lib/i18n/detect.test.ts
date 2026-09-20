import { describe, expect, it } from 'vitest'
import { pickLocale } from './detect'

describe('pickLocale', () => {
  it('prefers a stored choice over every browser preference', () => {
    expect(pickLocale('en', ['es-ES', 'es'])).toBe('en')
    expect(pickLocale('es', ['en-GB'])).toBe('es')
  })

  it('ignores a stored value that is not a locale this build ships', () => {
    expect(pickLocale('fr', ['es-ES'])).toBe('es')
    expect(pickLocale('', ['es-ES'])).toBe('es')
  })

  it('matches on the primary subtag, so every Spanish region resolves to es', () => {
    for (const tag of ['es', 'es-ES', 'es-419', 'es-MX', 'es-AR', 'ES-es']) {
      expect(pickLocale(null, [tag])).toBe('es')
    }
  })

  it('walks the whole preference list rather than reading only the first entry', () => {
    expect(pickLocale(null, ['ca-ES', 'es-ES', 'en'])).toBe('es')
  })

  it('takes the first supported entry when several match', () => {
    expect(pickLocale(null, ['en-GB', 'es-ES'])).toBe('en')
    expect(pickLocale(null, ['es-ES', 'en-GB'])).toBe('es')
  })

  it('survives a browser that reports no language list at all', () => {
    // Runs before the first render, so anything thrown here is a blank app.
    expect(pickLocale(null, undefined)).toBe('en')
    expect(pickLocale(null, [undefined as unknown as string])).toBe('en')
    expect(pickLocale(null, [''])).toBe('en')
    expect(pickLocale(null, ['', 'es-ES'])).toBe('es')
  })

  it('falls back to English for no preference at all', () => {
    expect(pickLocale(null, [])).toBe('en')
    expect(pickLocale(null, ['fr-FR', 'de'])).toBe('en')
  })
})
