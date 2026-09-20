import { describe, expect, it } from 'vitest'
import { makeT, splitLink } from './t'
import type { LocaleCatalog, Locale, MessageKey, Messages } from './types'

/** A stand-in catalog: `t` is generic over the catalog, so its mechanics are testable without
 *  coupling these cases to real copy that will be reworded. */
function catalogOf(messages: Record<string, unknown>): LocaleCatalog {
  return { messages: messages as Messages, exercises: {} }
}

function tFor(locale: Locale, messages: Record<string, unknown>) {
  const t = makeT(locale, catalogOf(messages))
  return (key: string, params?: Record<string, string | number>) => t(key as MessageKey, params)
}

describe('interpolation', () => {
  it('substitutes named params', () => {
    const t = tFor('en', { greet: 'Hello {name}' })
    expect(t('greet', { name: 'Ana' })).toBe('Hello Ana')
  })

  it('substitutes every occurrence and every param', () => {
    const t = tFor('en', { m: '{a} then {b} then {a}' })
    expect(t('m', { a: '1', b: '2' })).toBe('1 then 2 then 1')
  })

  it('renders numbers', () => {
    expect(tFor('en', { m: '{n} reps' })('m', { n: 5 })).toBe('5 reps')
  })

  it('leaves an unsupplied placeholder literal rather than blanking it', () => {
    // There are no component tests here, so a silently dropped number would reach a user.
    expect(tFor('en', { m: 'by {reps} reps' })('m', {})).toBe('by {reps} reps')
    expect(tFor('en', { m: 'by {reps} reps' })('m')).toBe('by {reps} reps')
  })

  it('leaves a message with no placeholders alone', () => {
    expect(tFor('en', { m: 'Add set' })('m', { unused: 'x' })).toBe('Add set')
  })
})

describe('plurals', () => {
  const EN = { sets: { one: '{count} set', other: '{count} sets' } }
  const ES = { sets: { one: '{count} serie', other: '{count} series' } }

  it('selects one and other in English', () => {
    const t = tFor('en', EN)
    expect(t('sets', { count: 1 })).toBe('1 set')
    expect(t('sets', { count: 0 })).toBe('0 sets')
    expect(t('sets', { count: 2 })).toBe('2 sets')
  })

  it('selects one and other in Spanish', () => {
    const t = tFor('es', ES)
    expect(t('sets', { count: 1 })).toBe('1 serie')
    expect(t('sets', { count: 0 })).toBe('0 series')
    expect(t('sets', { count: 7 })).toBe('7 series')
  })

  it('uses Intl categories rather than count === 1', () => {
    // 1.0 is `one`; 1.5 is `other` in both languages, which a === 1 check gets right by luck and
    // a language with a `few` category would not.
    const t = tFor('en', EN)
    expect(t('sets', { count: 1.5 })).toBe('1.5 sets')
  })

  it('falls back to other when no count is supplied', () => {
    expect(tFor('en', EN)('sets')).toBe('{count} sets')
  })
})

describe('splitLink', () => {
  const t = (messages: Record<string, unknown>) => {
    const inner = makeT('en', catalogOf(messages))
    return (key: string, params?: Record<string, string | number>) => splitLink(inner, key as MessageKey, params)
  }

  it('splits a link in the middle of a sentence', () => {
    expect(t({ m: 'No plan today. {link} and start from it.' })('m')).toEqual({
      before: 'No plan today. ',
      after: ' and start from it.',
    })
  })

  it('splits a link that opens the sentence', () => {
    expect(t({ m: '{link} to get started.' })('m')).toEqual({ before: '', after: ' to get started.' })
  })

  it('splits a link that closes the sentence', () => {
    expect(t({ m: 'This routine is empty. {link}' })('m')).toEqual({
      before: 'This routine is empty. ',
      after: '',
    })
  })

  it('interpolates the other params around the link', () => {
    expect(t({ m: '{name} has none. {link}.' })('m', { name: 'Push A' })).toEqual({
      before: 'Push A has none. ',
      after: '.',
    })
  })

  it('returns the whole message as `before` when there is no link to split on', () => {
    expect(t({ m: 'Nothing to link.' })('m')).toEqual({ before: 'Nothing to link.', after: '' })
  })
})
