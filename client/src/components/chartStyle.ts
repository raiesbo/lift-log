import { toISODate } from '../lib/date'
import { formatShortDate } from '../lib/formatDate'
import type { Locale } from '../lib/i18n'
import { REDUCED_MOTION } from '../lib/motion'

/*
 * What every History chart is drawn with. Recharts takes its styling as props rather than from
 * CSS, so without one place for them each chart carried its own copy of the same objects.
 */

export const ANIMATE = !REDUCED_MOTION

export const GRID_STROKE = 'var(--rule)'

const AXIS_TICK = { fill: 'var(--ink-3)', fontSize: 12 }

export const X_AXIS = { tick: AXIS_TICK, axisLine: { stroke: 'var(--rule)' }, tickLine: false }

/* On the trailing side, where Apple's charts put it: the latest value — the one being read — sits next to its scale. */
export const Y_AXIS = { width: 44, orientation: 'right', tick: AXIS_TICK, axisLine: false, tickLine: false } as const

export const TOOLTIP = {
  contentStyle: {
    background: 'var(--surface)',
    border: '1px solid var(--rule)',
    borderRadius: 'var(--radius-md)',
    boxShadow: 'var(--shadow)',
    fontSize: 'var(--text-xs)',
  },
  labelStyle: { color: 'var(--ink)', fontWeight: 600, marginBottom: 'var(--space-1)' },
  itemStyle: { color: 'var(--ink-2)' },
}

/** The measured series — a best set, a weigh-in. The point under the pointer is the one yellow on the chart: it is state. */
export const PRIMARY_LINE = {
  type: 'linear',
  stroke: 'var(--ink)',
  strokeWidth: 2,
  dot: { r: 2.5, fill: 'var(--ink-2)' },
  activeDot: { r: 4, fill: 'var(--signal)', stroke: 'none' },
  isAnimationActive: ANIMATE,
} as const

/** For an axis scaled by time, whose values are epoch milliseconds. */
export function timeTickLabel(locale: Locale): (value: unknown) => string {
  return (value) => formatShortDate(toISODate(new Date(Number(value))), locale)
}
