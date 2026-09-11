import { describe, expect, it } from 'vitest'
import { parseSetInput, weightInputValue } from './setInput'

describe('parseSetInput', () => {
  it('parses a weighted set', () => {
    expect(parseSetInput('80', '5', false)).toEqual({ weight: 80, reps: 5 })
  })

  it('accepts half-kilo plates', () => {
    expect(parseSetInput('82.5', '3', false)).toEqual({ weight: 82.5, reps: 3 })
  })

  it('ignores surrounding whitespace', () => {
    expect(parseSetInput(' 80 ', ' 5 ', false)).toEqual({ weight: 80, reps: 5 })
  })

  it('rejects a blank weight on a weighted exercise', () => {
    expect(parseSetInput('', '5', false)).toBeNull()
    expect(parseSetInput('   ', '5', false)).toBeNull()
  })

  it('reads a blank weight on a bodyweight exercise as no added weight', () => {
    expect(parseSetInput('', '12', true)).toEqual({ weight: 0, reps: 12 })
  })

  it('keeps added weight on a bodyweight exercise', () => {
    expect(parseSetInput('10', '8', true)).toEqual({ weight: 10, reps: 8 })
  })

  it('allows a logged zero where one was actually typed', () => {
    expect(parseSetInput('0', '5', false)).toEqual({ weight: 0, reps: 5 })
  })

  it('rejects a negative or unreadable weight', () => {
    expect(parseSetInput('-5', '5', false)).toBeNull()
    expect(parseSetInput('heavy', '5', false)).toBeNull()
  })

  it('rejects reps that are not a whole positive number', () => {
    expect(parseSetInput('80', '', false)).toBeNull()
    expect(parseSetInput('80', '0', false)).toBeNull()
    expect(parseSetInput('80', '-3', false)).toBeNull()
    // `<input step="1">` only guards the spinner; a keyed or pasted half rep reaches here.
    expect(parseSetInput('80', '5.5', false)).toBeNull()
  })
})

describe('weightInputValue', () => {
  it('blanks a bodyweight set carrying no added weight', () => {
    expect(weightInputValue(0, true)).toBe('')
  })

  it('keeps added weight, and keeps a weighted set exact', () => {
    expect(weightInputValue(10, true)).toBe('10')
    expect(weightInputValue(82.5, false)).toBe('82.5')
  })

  it('keeps a genuine zero on a weighted exercise', () => {
    expect(weightInputValue(0, false)).toBe('0')
  })
})
