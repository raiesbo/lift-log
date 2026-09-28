import { addDays, parseISODate } from './date'

const STEPS = [0.5, 1, 2, 2.5, 5, 10, 20, 25, 50, 100, 200, 250, 500, 1000]

/**
 * Round ticks for an axis fitted to its data rather than drawn from zero. Recharts divides a fitted
 * domain evenly, which labels a bench chart 72 / 87 / 102 / 114; a lifter reads plates, so the
 * ticks land on a round step and the domain is widened to the ticks at either end.
 *
 * `low` and `high` are the padded ends the data must sit inside; `minStep` keeps a count, like
 * reps, off half-steps.
 */
export function roundTicks(low: number, high: number, minStep = 0, count = 5): number[] {
  const span = Math.max(high - low, Number.EPSILON)
  const step =
    STEPS.find((candidate) => candidate >= minStep && span / candidate <= count) ?? STEPS[STEPS.length - 1]
  const first = Math.max(0, Math.floor(low / step) * step)
  const last = Math.ceil(high / step) * step

  const ticks: number[] = []
  for (let tick = first; tick <= last + step / 2; tick += step) ticks.push(tick)
  return ticks
}

/**
 * `count` dates spread evenly from `from` to `to`, both ends included, on whole days — the ticks for
 * an axis scaled by time. Fewer when the span has fewer days than ticks.
 */
export function dateTicks(from: string, to: string, count = 4): string[] {
  const span = Math.round((parseISODate(to).getTime() - parseISODate(from).getTime()) / 86_400_000)
  if (span <= 0) return [from]
  const ticks = new Set<string>()
  for (let index = 0; index < count; index++) ticks.add(addDays(from, Math.round((span * index) / (count - 1))))
  return [...ticks]
}

/** The domain and ticks of an axis scaled by time from `from` to `to`, in the epoch milliseconds the chart plots. */
export function timeAxis(from: string, to: string): { domain: [number, number]; ticks: number[] } {
  return {
    domain: [parseISODate(from).getTime(), parseISODate(to).getTime()],
    ticks: dateTicks(from, to).map((date) => parseISODate(date).getTime()),
  }
}
