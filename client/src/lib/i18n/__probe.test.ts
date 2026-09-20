import { describe, expect, it } from 'vitest'
import { EN_CATALOG, makeT, pickLocale } from './index'
import type { MessageKey } from './types'

describe('robustness probes', () => {
  const t = makeT('en', EN_CATALOG)

  it('missing key', () => {
    let result: unknown
    try { result = t('nope.not.a.key' as MessageKey) } catch (e) { result = 'THREW: ' + (e as Error).message }
    expect('unknown key -> ' + JSON.stringify(result)).toBe('SHOW')
  })

  it('navigator.language undefined', () => {
    let result: unknown
    try { result = pickLocale(null, [undefined as unknown as string]) } catch (e) { result = 'THREW: ' + (e as Error).message }
    expect('[undefined] -> ' + JSON.stringify(result)).toBe('SHOW')
  })

  it('navigator missing entirely', () => {
    let result: unknown
    try { result = pickLocale(null, undefined as unknown as string[]) } catch (e) { result = 'THREW: ' + (e as Error).message }
    expect('undefined list -> ' + JSON.stringify(result)).toBe('SHOW')
  })
})
