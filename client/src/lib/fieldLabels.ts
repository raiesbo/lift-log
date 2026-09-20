import type { TFunction } from './i18n'
import type { WeightUnit } from './units'

/**
 * A bodyweight exercise already carries the lifter, so its number is the plate or vest on top —
 * "Weight" would be a lie about what is stored. Four forms render this, and the hand-written
 * copies that preceded a shared helper had already drifted apart once.
 */
export function weightFieldTerm(t: TFunction, isBodyweight: boolean): string {
  return t(isBodyweight ? 'field.addedTerm' : 'field.weightTerm')
}

/** The term with its unit, for the compact fields. The parenthesis is a catalog key because where
 *  a unit sits relative to its term is a per-language choice. */
export function weightFieldLabel(t: TFunction, isBodyweight: boolean, unit: WeightUnit): string {
  return t('field.withUnit', { term: weightFieldTerm(t, isBodyweight), unit })
}
