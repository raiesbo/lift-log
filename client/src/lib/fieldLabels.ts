import type { TFunction } from './i18n'
import type { WeightUnit } from './units'

/*
 * What the weight field is asking for, in the language being read.
 *
 * These were `weightFieldTerm` / `weightFieldLabel` in `lib/setInput.ts`, and they moved out
 * because they name a field rather than validate one — keeping them there would have put a
 * translation function inside the module every form's validation goes through. The reason they
 * were centralised in the first place survives the move intact: four forms render this label,
 * and the hand-written copies that preceded a shared helper had already drifted apart once.
 */

/**
 * A bodyweight exercise already carries the lifter, so its number is the plate or vest on top —
 * "Weight" would be a lie about what is stored. See `lib/load.ts`.
 */
export function weightFieldTerm(t: TFunction, isBodyweight: boolean): string {
  return t(isBodyweight ? 'field.addedTerm' : 'field.weightTerm')
}

/**
 * The same term carrying its unit, for the compact fields. The Log page's readouts stamp the unit
 * on the panel instead — at 40px a parenthetical is unreadable beside the figure.
 *
 * The parenthesis is a catalog key rather than a template here, because where a unit sits
 * relative to its term is a per-language choice and not punctuation this code should decide.
 */
export function weightFieldLabel(t: TFunction, isBodyweight: boolean, unit: WeightUnit): string {
  return t('field.withUnit', { term: weightFieldTerm(t, isBodyweight), unit })
}
