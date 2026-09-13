import { formatNumber, toDisplayWeight, toStoredWeight, type WeightUnit } from './units'

/**
 * What the weight field is asking for. A bodyweight exercise already carries the lifter, so the
 * number means the plate or vest on top of it — "Weight" would be a lie about what is stored.
 *
 * It lives here because four forms ask the same question and three of them had hand-written the
 * same ternary, which is how the Log page came to say "Weight" on a push-up while the other
 * three said "Added".
 */
export function weightFieldTerm(isBodyweight: boolean): string {
  return isBodyweight ? 'Added' : 'Weight'
}

/**
 * The same term carrying its unit, for the compact fields. The Log page's readouts stamp the
 * unit on the panel instead, the way a gauge is marked — at 40px a parenthetical would be set
 * three times smaller than the figure it qualifies.
 */
export function weightFieldLabel(isBodyweight: boolean, unit: WeightUnit): string {
  return `${weightFieldTerm(isBodyweight)} (${unit})`
}

export interface SetValues {
  weight: number
  reps: number
}

/** Which field to mark, and what to say about it. Errors name the problem and the recovery. */
export interface SetInputError {
  field: 'weight' | 'reps'
  message: string
}

export type SetInputResult = { values: SetValues; error?: undefined } | { values?: undefined; error: SetInputError }

/**
 * The same gate as `parseSetInput`, but it says which field failed and why. Forms use this
 * rather than the browser's constraint validation: a native bubble is unstyled OS chrome
 * rendered inside a placard, and on iOS Safari it is unreliable enough that the real behaviour
 * on the target device is often a silent no-op — a submit that does nothing and explains
 * nothing.
 */
export function validateSetInput(
  weight: string,
  reps: string,
  isBodyweight: boolean,
  unit: WeightUnit = 'kg',
): SetInputResult {
  const weightText = weight.trim()
  if (!isBodyweight && weightText === '') {
    return { error: { field: 'weight', message: 'Enter the weight you lifted.' } }
  }

  const typed = weightText === '' ? 0 : Number(weightText)
  if (!Number.isFinite(typed) || typed < 0) {
    return { error: { field: 'weight', message: 'Weight has to be a number, 0 or more.' } }
  }
  // The field is read in the user's unit; everything downstream of here is kilograms.
  const weightValue = toStoredWeight(typed, unit)

  const repsText = reps.trim()
  if (repsText === '') {
    return { error: { field: 'reps', message: 'Enter how many reps you did.' } }
  }

  const repsValue = Number(repsText)
  if (!Number.isInteger(repsValue) || repsValue <= 0) {
    return { error: { field: 'reps', message: 'Reps has to be a whole number, 1 or more.' } }
  }

  return { values: { weight: weightValue, reps: repsValue } }
}

/**
 * The log form's two fields as stored values, or `null` when they don't describe a set. The
 * message-free form of `validateSetInput`, for callers that only need the gate.
 *
 * A blank weight is only meaningful for a bodyweight exercise, where it means "no added
 * weight" — everywhere else it is an unfilled field rather than a logged zero, which is the
 * one asymmetry every caller has to share. See `lib/load.ts` for what the number then means.
 * Reps must be a whole number: `<input step="1">` only guards the spinner, so a pasted or
 * keyed "5.5" reaches here unchanged.
 */
export function parseSetInput(
  weight: string,
  reps: string,
  isBodyweight: boolean,
  unit: WeightUnit = 'kg',
): SetValues | null {
  return validateSetInput(weight, reps, isBodyweight, unit).values ?? null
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
