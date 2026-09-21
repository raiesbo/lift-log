import { useCallback, useEffect, useMemo, useState } from 'react'
import { Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { useShallow } from 'zustand/react/shallow'
import ExerciseOptions from './ExerciseOptions'
import type { DailyActivity } from '../lib/dailyActivity'
import { defaultExerciseId } from '../lib/exerciseCatalog'
import { formatShortDate } from '../lib/formatDate'
import { bucketActivityByPeriod } from '../lib/trends'
import { formatNumber, toDisplayWeight } from '../lib/units'
import { useFavorites } from '../store/favoritesStore'
import { useHistoryStore } from '../store/historyStore'
import { useExerciseName, useLocale, useT } from '../store/localeStore'
import { useSettingsStore } from '../store/settingsStore'
import './TrendCharts.css'

const TOOLTIP_STYLE = {
  background: 'var(--placard)',
  border: '1px solid var(--rule)',
  borderRadius: 'var(--radius-md)',
  fontSize: 'var(--text-xs)',
}
const TOOLTIP_LABEL_STYLE = { color: 'var(--ink)', fontWeight: 600, marginBottom: 'var(--space-1)' }
const AXIS_TICK = { fill: 'var(--ink-2)', fontSize: 12 }
// Recharts animates series on mount with no regard for the motion preference the rest of the
// app honours in CSS. Read once at module load, like ExerciseOptions' capability check.
const ANIMATE = !(typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches)

interface SeriesRow {
  /** The x value, already formatted — a week's start or a day. */
  label: string
  /** The y value with its unit, already formatted. */
  value: string
}

/**
 * The same series as a table, for a reader who is not getting the picture.
 *
 * Recharts emits bare SVG with no accessible name, and the only way to read a value off one of
 * these charts is a tooltip that opens on pointer hover. So all three were silent to a screen
 * reader — and "whether the numbers are moving" is one of the three things PRODUCT.md says this
 * app exists for, which made it the one real hole in an app that names every icon button.
 *
 * The fix is the one `MuscleSplit` already uses on its trough: **the figures are the content and
 * the drawing restates them**, so the chart is marked `aria-hidden` and this carries the numbers.
 * Two representations of one series, and a reader is never read the same number twice.
 */
function SeriesTable({ caption, valueHeading, rows }: { caption: string; valueHeading: string; rows: SeriesRow[] }) {
  return (
    <table className="sr-only">
      <caption>{caption}</caption>
      <thead>
        <tr>
          <th scope="col">Date</th>
          <th scope="col">{valueHeading}</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => (
          <tr key={row.label}>
            <th scope="row">{row.label}</th>
            <td>{row.value}</td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

interface TrendChartsProps {
  activityByDate: Map<string, DailyActivity>
}

function TrendCharts({ activityByDate }: TrendChartsProps) {
  const unit = useSettingsStore((state) => state.unit)
  const t = useT()
  const locale = useLocale()
  const exerciseName = useExerciseName()
  // Recharts calls its formatters with (value, index), so the locale cannot ride in as a second
  // positional argument.
  const shortDate = useCallback((value: unknown) => formatShortDate(String(value), locale), [locale])

  const activities = useMemo(() => [...activityByDate.values()], [activityByDate])
  // Series stay in the stored unit and convert at the axis, so switching units re-reads the same
  // numbers rather than recomputing anything.
  const weeklyTrend = useMemo(
    () => bucketActivityByPeriod(activities, 'week').map((p) => ({ ...p, volume: toDisplayWeight(p.volume, unit) })),
    [activities, unit],
  )

  const volumeRows = useMemo(
    () =>
      weeklyTrend.map((point) => ({
        label: t('trends.weekOf', { date: formatShortDate(point.periodStart, locale) }),
        value: `${formatNumber(point.volume, 0)}${unit}`,
      })),
    [weeklyTrend, unit, t, locale],
  )
  const frequencyRows = useMemo(
    () =>
      weeklyTrend.map((point) => ({
        label: t('trends.weekOf', { date: formatShortDate(point.periodStart, locale) }),
        value: t('trends.workoutCount', { count: point.workoutCount }),
      })),
    [weeklyTrend, t, locale],
  )

  const favorites = useFavorites()
  const [exerciseTypeId, setExerciseTypeId] = useState(defaultExerciseId(favorites))
  const { progressTrend, progressMetric, loadProgressTrend } = useHistoryStore(
    useShallow((state) => ({
      progressTrend: state.progressTrend,
      progressMetric: state.progressMetric,
      loadProgressTrend: state.loadProgressTrend,
    })),
  )

  // No bodyweight dep here, unlike History: this series is provably independent of the
  // setting. Bodyweight exercises use the 'reps' metric, which ignores it, and the 'weight'
  // metric is only ever chosen for exercises where `effectiveLoad` returns `weight` unchanged.
  useEffect(() => {
    loadProgressTrend(exerciseTypeId)
  }, [exerciseTypeId, loadProgressTrend])

  const isReps = progressMetric === 'reps'
  const progressTitle = isReps ? t('trends.maxReps') : t('trends.maxWeight')
  const progressRows = useMemo(
    () =>
      progressTrend.map((point) => ({
        label: formatShortDate(point.date, locale),
        value: isReps ? t('session.repCount', { count: point.value }) : `${formatNumber(point.value)}${unit}`,
      })),
    [progressTrend, isReps, unit, t, locale],
  )

  return (
    <>
      <section className="placard trend-placard">
        <h2>{t('trends.volume')}</h2>
        <SeriesTable caption={t('trends.volumeCaption')} valueHeading={t('trends.volume')} rows={volumeRows} />
        {/* The picture, restating the table above it — see `SeriesTable`. */}
        <div aria-hidden="true">
          <ResponsiveContainer width="100%" height={180}>
            <LineChart data={weeklyTrend}>
              <CartesianGrid stroke="var(--rule)" vertical={false} />
              <XAxis dataKey="periodStart" tickFormatter={shortDate} tick={AXIS_TICK} axisLine={{ stroke: 'var(--rule)' }} tickLine={false} />
              <YAxis width={40} tick={AXIS_TICK} axisLine={false} tickLine={false} />
              <Tooltip
                contentStyle={TOOLTIP_STYLE}
                labelStyle={TOOLTIP_LABEL_STYLE}
                itemStyle={{ color: 'var(--ink-2)' }}
                labelFormatter={shortDate}
                // Already converted by `weeklyTrend`; this only rounds and names the unit.
                formatter={(value) => [`${formatNumber(Number(value), 0)}${unit}`, t('trends.volume')]}
              />
              <Line type="monotone" dataKey="volume" stroke="var(--ink)" strokeWidth={2} dot={false} isAnimationActive={ANIMATE} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </section>

      <section className="placard trend-placard">
        <h2>{t('trends.frequency')}</h2>
        <SeriesTable caption={t('trends.frequencyCaption')} valueHeading={t('trends.sessions')} rows={frequencyRows} />
        {/* The picture, restating the table above it — see `SeriesTable`. */}
        <div aria-hidden="true">
          <ResponsiveContainer width="100%" height={180}>
            <BarChart data={weeklyTrend}>
              <CartesianGrid stroke="var(--rule)" vertical={false} />
              <XAxis dataKey="periodStart" tickFormatter={shortDate} tick={AXIS_TICK} axisLine={{ stroke: 'var(--rule)' }} tickLine={false} />
              <YAxis width={28} allowDecimals={false} tick={AXIS_TICK} axisLine={false} tickLine={false} />
              <Tooltip
                contentStyle={TOOLTIP_STYLE}
                labelStyle={TOOLTIP_LABEL_STYLE}
                itemStyle={{ color: 'var(--ink-2)' }}
                labelFormatter={shortDate}
                formatter={(value) => [t('trends.workoutCount', { count: Number(value) }), t('trends.sessions')]}
              />
              <Bar dataKey="workoutCount" fill="var(--ink-2)" radius={[1, 1, 0, 0]} isAnimationActive={ANIMATE} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      <section className="placard trend-placard">
        <h2>{progressTitle}</h2>
        <label className="trend-exercise-select">
          {t('trends.exercise')}
          <select
            className="control exercise-select"
            value={exerciseTypeId}
            onChange={(event) => setExerciseTypeId(event.target.value)}
          >
            <ExerciseOptions />
          </select>
        </label>

        {progressTrend.length === 0 ? (
          <p className="trend-empty">{t('trends.noSets')}</p>
        ) : (
          <>
            <SeriesTable
              caption={t('trends.perDayCaption', { metric: progressTitle, exercise: exerciseName(exerciseTypeId) })}
              valueHeading={progressTitle}
              rows={progressRows}
            />
            {/* The picture, restating the table above it — see `SeriesTable`. */}
            <div aria-hidden="true">
              <ResponsiveContainer width="100%" height={180}>
                <LineChart data={progressTrend}>
                  <CartesianGrid stroke="var(--rule)" vertical={false} />
                  <XAxis dataKey="date" tickFormatter={shortDate} tick={AXIS_TICK} axisLine={{ stroke: 'var(--rule)' }} tickLine={false} />
                  <YAxis width={40} allowDecimals={!isReps} tick={AXIS_TICK} axisLine={false} tickLine={false} />
                  <Tooltip
                    contentStyle={TOOLTIP_STYLE}
                    labelStyle={TOOLTIP_LABEL_STYLE}
                    itemStyle={{ color: 'var(--ink-2)' }}
                    labelFormatter={shortDate}
                    formatter={(value) => [
                      isReps ? t('session.repCount', { count: Number(value) }) : `${value}${unit}`,
                      progressTitle,
                    ]}
                  />
                  <Line
                    type="monotone"
                    dataKey="value"
                    stroke="var(--ink)"
                    strokeWidth={2}
                    dot={{ r: 2.5, fill: 'var(--ink-2)' }}
                    // The one yellow left on this page: the point under the pointer is state.
                    activeDot={{ r: 4, fill: 'var(--signal)', stroke: 'none' }}
                    isAnimationActive={ANIMATE}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </>
        )}
      </section>
    </>
  )
}

export default TrendCharts
