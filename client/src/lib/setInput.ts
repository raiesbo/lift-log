import type { MessageKey } from './i18n'
import { formatNumber, toDisplayWeight, toStoredWeight, type WeightUnit } from './units'

export interface SetValues {
  weight: number
  reps: number
}

/** Which field to mark, and which message says why. A key rather than a sentence: the string is
 *  read in whichever language the app is set to, and this module is pure. */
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
