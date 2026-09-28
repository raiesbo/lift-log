import { afterEach, describe, expect, it, vi } from 'vitest'
import { readPref, writePref } from './prefs'

function refusingStorage() {
  const refuse = () => {
    throw new Error('SecurityError')
  }
  return { getItem: refuse, setItem: refuse, removeItem: refuse }
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('prefs', () => {
  it('reads, writes and removes through localStorage', () => {
    const entries = new Map<string, string>()
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => entries.get(key) ?? null,
      setItem: (key: string, value: string) => void entries.set(key, value),
      removeItem: (key: string) => void entries.delete(key),
    })

    expect(writePref('lift-log:unit', 'lb')).toBe(true)
    expect(readPref('lift-log:unit')).toBe('lb')
    expect(writePref('lift-log:unit', null)).toBe(true)
    expect(readPref('lift-log:unit')).toBeNull()
  })

  it('reads a store that refuses as no value rather than throwing', () => {
    vi.stubGlobal('localStorage', refusingStorage())

    expect(readPref('lift-log:unit')).toBeNull()
  })

  it('reports a refused write rather than throwing out of the handler that asked', () => {
    vi.stubGlobal('localStorage', refusingStorage())

    expect(writePref('lift-log:unit', 'lb')).toBe(false)
    expect(writePref('lift-log:unit', null)).toBe(false)
  })
})
