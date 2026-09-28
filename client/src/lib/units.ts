export type WeightUnit = 'kg' | 'lb'

export const WEIGHT_UNITS: WeightUnit[] = ['kg', 'lb']

const LB_PER_KG = 2.20462262185

/**
 * Weights are stored in kilograms, always, and this module is the only place that leaves that.
 * The unit is a *display* preference: switching it re-reads the same history rather than
 * rewriting it, which is why `effectiveLoad` and everything downstream — volume, trends, the
 * heatmap ramp — stay in kilograms and convert only where a number becomes text.
 */

/** Round to `places`, killing the float noise that makes 72.3 x 7 render as 506.09999999999997. */
export function roundTo(value: number, places: number): number {
  const factor = 10 ** places
  return Math.round(value * factor) / factor
}

/** A stored kilogram weight in the unit the user reads. */
export function toDisplayWeight(kg: number, unit: WeightUnit): number {
  return unit === 'lb' ? roundTo(kg * LB_PER_KG, 1) : roundTo(kg, 2)
}

/**
 * A number the user typed, in kilograms. Kept at four decimals rather than full precision so a
 * pound value round-trips to itself: 225lb stores as 102.0583kg and reads back as exactly 225lb,
 * where an unrounded store would drift a tenth on the way out.
 */
export function toStoredWeight(value: number, unit: WeightUnit): number {
  return unit === 'lb' ? roundTo(value / LB_PER_KG, 4) : roundTo(value, 2)
}

/** Trailing zeros are noise on a number read at arm's length: 102.5, not 102.50. */
export function formatNumber(value: number, places = 1): string {
  return String(roundTo(value, places))
}

/** A weight with its unit, for display: '100kg', '225lb'. */
export function formatWeight(kg: number, unit: WeightUnit): string {
  return `${formatNumber(toDisplayWeight(kg, unit))}${unit}`
}

/**
 * Volume is weight x reps. Reps is a count rather than a dimension, so the product is still a
 * weight and carries the weight unit — it only needs rounding, not a unit of its own.
 */
export function formatVolume(kg: number, unit: WeightUnit): string {
  return `${formatNumber(toDisplayWeight(kg, unit), 0)}${unit}`
}

/**
 * A change, with its direction as a sign and a true minus rather than a hyphen. A figure, not a
 * verdict: whether down is good depends on the lifter.
 */
export function formatSigned(value: number, format: (magnitude: number) => string): string {
  return `${value > 0 ? '+' : value < 0 ? '−' : ''}${format(Math.abs(value))}`
}

/** The plate increment worth stepping by: half a kilo, or a pound. */
export function weightStep(unit: WeightUnit): number {
  return unit === 'lb' ? 1 : 0.5
}

export function isWeightUnit(value: unknown): value is WeightUnit {
  return value === 'kg' || value === 'lb'
}
