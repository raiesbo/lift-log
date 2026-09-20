import type { MessageKey } from './i18n'
import { formatNumber, toDisplayWeight, toStoredWeight, type WeightUnit } from './units'

/*
 * `weightFieldTerm` / `weightFieldLabel` used to live here. They were presentation rather than
 * validation — naming a field, not checking one — and keeping them would have forced a
 * translation function into this module for the sake of two labels. They are catalog keys now
 * (`field.weightTerm`, `field.addedTerm`, `field.withUnit`), which is still one source the four
 * forms share; that sharing was the reason they were centralised, and it survives the move.
 */

export interface SetValues {
  weight: number
  reps: number
}

/**
 * Which field to mark, and which message says why. Errors name the problem and the recovery.
 *
 * A **key**, not a sentence. This module is pure and node-tested, and the string it names is read
 * in whichever language the app is set to — so the prose lives in the catalog and the caller,
 * which already holds a `t`, resolves it into the `.field-error` slot it always rendered into.
 */
export interface SetInputError {
  field: 'weight' | 'reps'
  messageKey: MessageKey
}

export type SetInputResult = { values: SetValues; error?: undefined } | { values?: undefined; error: SetInputError }

/**
 * The single gate every set-entry form goes through, naming the field that failed and why.
 * Used rather than the browser's constraint validation, which on iOS Safari is unreliable enough
 * that a submit often does nothing and explains nothing.
 *
 * A blank weight is only meaningful for a bodyweight exercise, where it means "no added
 * weight" — everywhere else it is an unfilled field rather than a logged zero, which is the
 * one asymmetry every caller has to share. See `lib/load.ts` for what the number then means.
 * Reps must be a whole number: `<input step="1">` only guards the spinner, so a pasted or
 * keyed "5.5" reaches here unchanged.
 */
export function validateSetInput(
  weight: string,
  reps: string,
  isBodyweight: boolean,
  unit: WeightUnit = 'kg',
): SetInputResult {
  const weightText = weight.trim()
  if (!isBodyweight && weightText === '') {
    return { error: { field: 'weight', messageKey: 'setInput.weightRequired' } }
  }

  const typed = weightText === '' ? 0 : Number(weightText)
  if (!Number.isFinite(typed) || typed < 0) {
    return { error: { field: 'weight', messageKey: 'setInput.weightNotANumber' } }
  }
  // The field is read in the user's unit; everything downstream of here is kilograms.
  const weightValue = toStoredWeight(typed, unit)

  const repsText = reps.trim()
  if (repsText === '') {
    return { error: { field: 'reps', messageKey: 'setInput.repsRequired' } }
  }

  const repsValue = Number(repsText)
  if (!Number.isInteger(repsValue) || repsValue <= 0) {
    return { error: { field: 'reps', messageKey: 'setInput.repsNotWhole' } }
  }

  return { values: { weight: weightValue, reps: repsValue } }
}

/**
 * A stored weight back into the form field it came from, in the unit the field is read in.
 * Blank for a bodyweight set carrying no added weight, so re-opening one doesn't turn "BW" into
 * "BW+0kg" on the next save.
 */
export function weightInputValue(weight: number, isBodyweight: boolean, unit: WeightUnit = 'kg'): string {
  if (isBodyweight && weight === 0) return ''
  return formatNumber(toDisplayWeight(weight, unit))
}
