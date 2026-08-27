import { parseISODate } from './date'

export function formatWorkoutDate(date: string): string {
  return parseISODate(date).toLocaleDateString(undefined, {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

export function formatShortDate(date: string): string {
  return parseISODate(date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
}

export function formatPlanDate(date: string): string {
  return parseISODate(date).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })
}

export function formatMonthLabel(year: number, month: number): string {
  return new Date(year, month, 1).toLocaleDateString(undefined, { month: 'long', year: 'numeric' })
}
