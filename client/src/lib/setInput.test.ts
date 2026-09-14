import { describe, expect, it } from 'vitest'
import { validateSetInput, weightInputValue, weightFieldLabel, weightFieldTerm } from './setInput'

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

describe('validateSetInput', () => {
  it('returns the values when the fields are good', () => {
    expect(validateSetInput('82.5', '3', false)).toEqual({ values: { weight: 82.5, reps: 3 } })
  })

  it('names the weight field and what to do about it', () => {
    expect(validateSetInput('', '5', false).error).toEqual({
      field: 'weight',
      message: 'Enter the weight you lifted.',
    })
    expect(validateSetInput('-5', '5', false).error).toEqual({
      field: 'weight',
      message: 'Weight has to be a number, 0 or more.',
    })
  })

  it('names the reps field and what to do about it', () => {
    expect(validateSetInput('80', '', false).error).toEqual({
      field: 'reps',
      message: 'Enter how many reps you did.',
    })
    expect(validateSetInput('80', '5.5', false).error).toEqual({
      field: 'reps',
      message: 'Reps has to be a whole number, 1 or more.',
    })
  })

  it('reports the weight before the reps when both are wrong, so the first field is the one marked', () => {
    expect(validateSetInput('', '', false).error?.field).toBe('weight')
  })

  it('lets a bodyweight set through with no weight, but still guards the reps', () => {
    expect(validateSetInput('', '12', true)).toEqual({ values: { weight: 0, reps: 12 } })
    expect(validateSetInput('', '0', true).error?.field).toBe('reps')
  })

  it('keeps added weight on a bodyweight exercise', () => {
    expect(validateSetInput('10', '8', true)).toEqual({ values: { weight: 10, reps: 8 } })
  })

  it('ignores surrounding whitespace', () => {
    expect(validateSetInput(' 80 ', ' 5 ', false)).toEqual({ values: { weight: 80, reps: 5 } })
    expect(validateSetInput('   ', '5', false).error?.field).toBe('weight')
  })

  it('allows a logged zero where one was actually typed', () => {
    expect(validateSetInput('0', '5', false)).toEqual({ values: { weight: 0, reps: 5 } })
  })

  it('rejects an unreadable weight', () => {
    expect(validateSetInput('heavy', '5', false).error?.field).toBe('weight')
  })

  it('rejects reps that are not a whole positive number', () => {
    expect(validateSetInput('80', '0', false).error?.field).toBe('reps')
    expect(validateSetInput('80', '-3', false).error?.field).toBe('reps')
    // `<input step="1">` only guards the spinner; a keyed or pasted half rep reaches here.
    expect(validateSetInput('80', '5.5', false).error?.field).toBe('reps')
  })
})

describe('weightFieldTerm / weightFieldLabel', () => {
  it('asks for added load on a bodyweight exercise, since the lifter is already counted', () => {
    expect(weightFieldTerm(true)).toBe('Added')
    expect(weightFieldLabel(true, 'kg')).toBe('Added (kg)')
  })

  it('asks for weight on everything else, in the unit on screen', () => {
    expect(weightFieldTerm(false)).toBe('Weight')
    expect(weightFieldLabel(false, 'lb')).toBe('Weight (lb)')
  })
})
