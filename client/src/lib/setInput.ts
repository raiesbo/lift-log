export interface SetValues {
  weight: number
  reps: number
}

/**
 * The log form's two fields as stored values, or `null` when they don't describe a set.
 *
 * A blank weight is only meaningful for a bodyweight exercise, where it means "no added
 * weight" — everywhere else it is an unfilled field rather than a logged zero, which is the
 * one asymmetry every caller has to share. See `lib/load.ts` for what the number then means.
 */
export function parseSetInput(weight: string, reps: string, isBodyweight: boolean): SetValues | null {
  const weightText = weight.trim()
  if (!isBodyweight && weightText === '') return null

  const weightValue = weightText === '' ? 0 : Number(weightText)
  if (!Number.isFinite(weightValue) || weightValue < 0) return null

  // Integer, not just positive: a half rep is a typo, and `<input step="1">` only guards the
  // spinner — a pasted or keyed "5.5" reaches here unchanged.
  const repsValue = Number(reps.trim())
  if (!Number.isInteger(repsValue) || repsValue <= 0) return null

  return { weight: weightValue, reps: repsValue }
}

/**
 * A stored weight back into the form field it came from. Blank for a bodyweight set carrying
 * no added weight, so re-opening one doesn't turn "BW" into "BW+0kg" on the next save.
 */
export function weightInputValue(weight: number, isBodyweight: boolean): string {
  return isBodyweight && weight === 0 ? '' : String(weight)
}
