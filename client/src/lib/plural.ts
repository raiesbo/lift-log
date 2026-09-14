/**
 * English pluralisation, for the handful of tallies the UI counts out loud. Both forms exist
 * because callers want the noun on its own about as often as they want it with its figure.
 */
export function plural(count: number, singular: string, pluralForm = `${singular}s`): string {
  return count === 1 ? singular : pluralForm
}

/** The figure and its noun: `1 set`, `6 sets`. */
export function countLabel(count: number, singular: string, pluralForm?: string): string {
  return `${count} ${plural(count, singular, pluralForm)}`
}
