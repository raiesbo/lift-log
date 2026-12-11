import { describe, expect, it } from 'vitest'
import type { WorkoutSet } from '../types/workout'
import { effectiveLoad, formatLoad } from './load'

function set(exerciseTypeId: string, weight: number): WorkoutSet {
  return { id: 's1', workoutId: 'w1', exerciseTypeId, weight, reps: 5, createdAt: 0 }
}

describe('effectiveLoad', () => {
  it('is the bare weight for a loaded exercise, ignoring bodyweight', () => {
    expect(effectiveLoad(set('squat', 100), 80)).toBe(100)
    expect(effectiveLoad(set('squat', 100), null)).toBe(100)
  })

  it('folds bodyweight into a bodyweight exercise', () => {
    expect(effectiveLoad(set('push-up', 0), 80)).toBe(80)
    expect(effectiveLoad(set('push-up', 10), 80)).toBe(90)
  })

  it('contributes only the added weight when bodyweight is unset', () => {
    expect(effectiveLoad(set('push-up', 0), null)).toBe(0)
    expect(effectiveLoad(set('push-up', 10), null)).toBe(10)
  })

  it('excludes apparatus-tagged exercises people genuinely load', () => {
    expect(effectiveLoad(set('pull-up', 10), 80)).toBe(10)
  })

  it('subtracts assistance from bodyweight on an assisted machine', () => {
    expect(effectiveLoad(set('assisted-pull-up', 30), 80)).toBe(50)
    expect(effectiveLoad(set('assisted-pull-up', 90), 80)).toBe(0)
    expect(effectiveLoad(set('assisted-pull-up', 30), null)).toBe(0)
  })

  it('treats an id missing from the catalog as loaded', () => {
    expect(effectiveLoad(set('not-in-catalog', 60), 80)).toBe(60)
  })
})

describe('formatLoad', () => {
  it('renders a loaded exercise in kg', () => {
    expect(formatLoad('squat', 100, 'kg')).toBe('100kg')
    expect(formatLoad('squat', 0, 'kg')).toBe('0kg')
  })

  it('renders a bodyweight exercise as BW rather than 0kg', () => {
    expect(formatLoad('push-up', 0, 'kg')).toBe('BW')
    expect(formatLoad('push-up', 10, 'kg')).toBe('BW+10kg')
  })

  it('is independent of whether a bodyweight is configured', () => {
    expect(formatLoad('plank', 0, 'kg')).toBe('BW')
  })

  it('takes the bodyweight mark from the caller, so it can be read in another language', () => {
    expect(formatLoad('push-up', 0, 'kg', 'PC')).toBe('PC')
    expect(formatLoad('push-up', 10, 'kg', 'PC')).toBe('PC+10kg')
    // A loaded exercise carries no mark at all, in any language.
    expect(formatLoad('squat', 100, 'kg', 'PC')).toBe('100kg')
  })
})

describe('formatLoad in pounds', () => {
  it('converts the stored kilograms for display', () => {
    expect(formatLoad('squat', 100, 'lb')).toBe('220.5lb')
  })

  it('keeps the bodyweight forms, converting only the added weight', () => {
    expect(formatLoad('push-up', 0, 'lb')).toBe('BW')
    expect(formatLoad('push-up', 10, 'lb')).toBe('BW+22lb')
  })
})
