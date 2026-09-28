import { describe, expect, it } from 'vitest'
import {
  formatSigned,
  formatVolume,
  formatWeight,
  isWeightUnit,
  roundTo,
  toDisplayWeight,
  toStoredWeight,
} from './units'

describe('formatSigned', () => {
  it('signs a change in either direction, with a true minus', () => {
    expect(formatSigned(2.5, (kg) => formatWeight(kg, 'kg'))).toBe('+2.5kg')
    expect(formatSigned(-2.5, (kg) => formatWeight(kg, 'kg'))).toBe('−2.5kg')
  })

  it('leaves no change unsigned', () => {
    expect(formatSigned(0, String)).toBe('0')
  })
})

describe('roundTo', () => {
  it('kills binary float noise', () => {
    // 72.3 * 7 is 506.09999999999997 — this is what the heatmap label used to print.
    expect(roundTo(72.3 * 7, 1)).toBe(506.1)
    expect(roundTo(0.1 + 0.2, 2)).toBe(0.3)
  })
})

describe('kilograms are what is stored', () => {
  it('leaves a kilogram weight alone', () => {
    expect(toDisplayWeight(100, 'kg')).toBe(100)
    expect(toStoredWeight(100, 'kg')).toBe(100)
  })

  it('converts to pounds for display', () => {
    expect(toDisplayWeight(100, 'lb')).toBe(220.5)
    expect(toDisplayWeight(0, 'lb')).toBe(0)
  })

  it('round-trips a pound entry back to itself', () => {
    // The reason `toStoredWeight` rounds: an unrounded store drifts a tenth on the way out.
    for (const lb of [45, 135, 225, 315, 2.5]) {
      expect(toDisplayWeight(toStoredWeight(lb, 'lb'), 'lb')).toBe(lb)
    }
  })

  it('round-trips a kilogram entry back to itself', () => {
    for (const kg of [20, 62.5, 100, 142.5]) {
      expect(toDisplayWeight(toStoredWeight(kg, 'kg'), 'kg')).toBe(kg)
    }
  })
})

describe('formatWeight', () => {
  it('carries the unit and drops trailing zeros', () => {
    expect(formatWeight(100, 'kg')).toBe('100kg')
    expect(formatWeight(62.5, 'kg')).toBe('62.5kg')
    expect(formatWeight(toStoredWeight(225, 'lb'), 'lb')).toBe('225lb')
  })
})

describe('formatVolume', () => {
  it('rounds to a whole number — a volume is never read to a decimal', () => {
    expect(formatVolume(72.3 * 7, 'kg')).toBe('506kg')
  })

  it('converts like any other weight, because reps is a count and not a dimension', () => {
    expect(formatVolume(1000, 'lb')).toBe('2205lb')
  })
})

describe('isWeightUnit', () => {
  it('accepts the two units and nothing else', () => {
    expect(isWeightUnit('kg')).toBe(true)
    expect(isWeightUnit('lb')).toBe(true)
    expect(isWeightUnit('stone')).toBe(false)
    expect(isWeightUnit(undefined)).toBe(false)
  })
})
