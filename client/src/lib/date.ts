export function parseISODate(date: string): Date {
  const [year, month, day] = date.split('-').map(Number)
  return new Date(year, month - 1, day)
}

export function toISODate(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${date.getFullYear()}-${month}-${day}`
}

export function addDays(date: string, days: number): string {
  const parsed = parseISODate(date)
  parsed.setDate(parsed.getDate() + days)
  return toISODate(parsed)
}

export function addMonths(date: string, months: number): string {
  const parsed = parseISODate(date)
  const targetYear = parsed.getFullYear()
  const targetMonth = parsed.getMonth() + months
  const daysInTargetMonth = new Date(targetYear, targetMonth + 1, 0).getDate()
  return toISODate(new Date(targetYear, targetMonth, Math.min(parsed.getDate(), daysInTargetMonth)))
}

/**
 * Whether a string is a real calendar date in `YYYY-MM-DD`. Round-tripping catches what the
 * shape alone can't — `2026-02-30` parses, it just isn't February. Guards the day route, whose
 * parameter is whatever was typed into the address bar.
 */
export function isValidISODate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  return toISODate(parseISODate(value)) === value
}
