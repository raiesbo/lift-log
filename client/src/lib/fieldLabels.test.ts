import { describe, expect, it } from 'vitest'
import { EN_CATALOG, makeT } from './i18n'
import { weightFieldLabel, weightFieldTerm } from './fieldLabels'

const t = makeT('en', EN_CATALOG)

describe('weightFieldTerm / weightFieldLabel', () => {
  it('asks for added load on a bodyweight exercise, since the lifter is already counted', () => {
    expect(weightFieldTerm(t, true)).toBe('Added')
    expect(weightFieldLabel(t, true, 'kg')).toBe('Added (kg)')
  })

  it('asks for weight on everything else, in the unit on screen', () => {
    expect(weightFieldTerm(t, false)).toBe('Weight')
    expect(weightFieldLabel(t, false, 'lb')).toBe('Weight (lb)')
  })
})
