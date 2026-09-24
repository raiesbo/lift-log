import { useCallback, useEffect, useMemo, type Ref } from 'react'
import { Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { useShallow } from 'zustand/react/shallow'
import ExerciseOptions from './ExerciseOptions'
import type { DailyActivity } from '../lib/dailyActivity'
import { formatShortDate } from '../lib/formatDate'
import { formatLoad } from '../lib/load'
import type { ExerciseRecords } from '../lib/records'
import { bucketActivityByPeriod } from '../lib/trends'
import { formatNumber, formatWeight, toDisplayWeight, type WeightUnit } from '../lib/units'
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

/**
 * The exercise's all-time bests, above the chart that shows how they were reached. A weighted
 * exercise is summarised by the heaviest set and the best estimate; a bodyweight one by its most
 * reps, since that is the figure its chart plots. Each names its day, because "when" is the half of
 * a record a chart makes you hover for.
 */
function RecordsSummary({
  exerciseTypeId,
  records,
  isReps,
  unit,
}: {
  exerciseTypeId: string
  records: ExerciseRecords
  isReps: boolean
  unit: WeightUnit
}) {
  const t = useT()
  const locale = useLocale()
  const bodyweightTerm = t('load.bodyweightTerm')
  const setFigure = (weight: number, reps: number) =>
    `${formatLoad(exerciseTypeId, weight, unit, bodyweightTerm)} × ${reps}`

  return (
    <dl className="trend-records">
      {isReps
        ? records.mostReps && (
            <div>
              <dt className="stencil">{t('records.mostReps')}</dt>
              <dd>
                <span className="trend-record-value">{setFigure(records.mostReps.weight, records.mostReps.reps)}</span>
                <span className="trend-record-date">{formatShortDate(records.mostReps.date, locale)}</span>
              </dd>
            </div>
          )
        : records.heaviest && (
            <div>
              <dt className="stencil">{t('records.heaviest')}</dt>
              <dd>
                <span className="trend-record-value">{setFigure(records.heaviest.weight, records.heaviest.reps)}</span>
                <span className="trend-record-date">{formatShortDate(records.heaviest.date, locale)}</span>
              </dd>
            </div>
          )}
      {!isReps && records.e1rm && (
        <div>
          <dt className="stencil">{t('records.e1rm')}</dt>
          <dd>
            <span className="trend-record-value">{formatWeight(records.e1rm.value, unit)}</span>
            <span className="trend-record-date">
              {setFigure(records.e1rm.weight, records.e1rm.reps)} · {formatShortDate(records.e1rm.date, locale)}
            </span>
          </dd>
        </div>
      )}
    </dl>
  )
}

interface TrendChartsProps {
  activityByDate: Map<string, DailyActivity>
  /** Held by the page, so the record board can open the chart on the exercise it names. */
  exerciseTypeId: string
  onExerciseChange: (exerciseTypeId: string) => void
  progressHeadingRef?: Ref<HTMLHeadingElement>
}

function TrendCharts({ activityByDate, exerciseTypeId, onExerciseChange, progressHeadingRef }: TrendChartsProps) {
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

  const { progressTrend, progressMetric, progressRecords, loadProgressTrend } = useHistoryStore(
    useShallow((state) => ({
      progressTrend: state.progressTrend,
      progressMetric: state.progressMetric,
      progressRecords: state.progressRecords,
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
  // Converted here, like `weeklyTrend`: the store holds kilograms whatever the reader has chosen.
  const progressData = useMemo(
    () =>
      isReps
        ? progressTrend
        : progressTrend.map((point) => ({
            ...point,
            value: toDisplayWeight(point.value, unit),
            e1rm: point.e1rm === undefined ? undefined : toDisplayWeight(point.e1rm, unit),
          })),
    [progressTrend, isReps, unit],
  )
  const hasEstimate = !isReps && progressData.some((point) => point.e1rm !== undefined)
  const progressRows = useMemo(
    () =>
      progressData.map((point) => ({
        label: formatShortDate(point.date, locale),
        value: isReps ? t('session.repCount', { count: point.value }) : `${formatNumber(point.value)}${unit}`,
      })),
    [progressData, isReps, unit, t, locale],
  )
  const e1rmRows = useMemo(
    () =>
      progressData.flatMap((point) =>
        point.e1rm === undefined
          ? []
          : [{ label: formatShortDate(point.date, locale), value: `${formatNumber(point.e1rm)}${unit}` }],
      ),
    [progressData, unit, locale],
  )

  return (
    <>
      <section className="placard trend-placard trend-progress">
        {/* Focused, not just scrolled to, when the record board opens it: a screen reader should
            land on the chart the row named rather than stay on the board. */}
        <h2 ref={progressHeadingRef} tabIndex={-1}>
          {progressTitle}
        </h2>
        <label className="trend-exercise-select">
          {t('trends.exercise')}
          <select
            className="control exercise-select"
            value={exerciseTypeId}
            onChange={(event) => onExerciseChange(event.target.value)}
          >
            <ExerciseOptions />
          </select>
        </label>

        {progressTrend.length === 0 ? (
          <p className="trend-empty">{t('trends.noSets')}</p>
        ) : (
          <>
            {progressRecords && (
              <RecordsSummary exerciseTypeId={exerciseTypeId} records={progressRecords} isReps={isReps} unit={unit} />
            )}
            <SeriesTable
              caption={t('trends.perDayCaption', { metric: progressTitle, exercise: exerciseName(exerciseTypeId) })}
              valueHeading={progressTitle}
              rows={progressRows}
            />
            {hasEstimate && (
              <SeriesTable
                caption={t('trends.perDayCaption', { metric: t('records.e1rm'), exercise: exerciseName(exerciseTypeId) })}
                valueHeading={t('records.e1rm')}
                rows={e1rmRows}
              />
            )}
            {/* The picture, restating the table above it — see `SeriesTable`. */}
            <div aria-hidden="true">
              <ResponsiveContainer width="100%" height={180}>
                <LineChart data={progressData}>
                  <CartesianGrid stroke="var(--rule)" vertical={false} />
                  <XAxis dataKey="date" tickFormatter={shortDate} tick={AXIS_TICK} axisLine={{ stroke: 'var(--rule)' }} tickLine={false} />
                  <YAxis width={40} allowDecimals={!isReps} tick={AXIS_TICK} axisLine={false} tickLine={false} />
                  <Tooltip
                    contentStyle={TOOLTIP_STYLE}
                    labelStyle={TOOLTIP_LABEL_STYLE}
                    itemStyle={{ color: 'var(--ink-2)' }}
                    labelFormatter={shortDate}
                    formatter={(value, name) => [
                      isReps ? t('session.repCount', { count: Number(value) }) : `${formatNumber(Number(value))}${unit}`,
                      name === 'e1rm' ? t('records.e1rm') : progressTitle,
                    ]}
                  />
                  {/* Under the best-set line, quieter and broken, because it is an estimate drawn
                      from the sets rather than a weight anyone lifted. */}
                  {hasEstimate && (
                    <Line
                      type="monotone"
                      dataKey="e1rm"
                      stroke="var(--ink-3)"
                      strokeWidth={1.5}
                      strokeDasharray="4 3"
                      dot={false}
                      activeDot={{ r: 3, fill: 'var(--ink-3)', stroke: 'none' }}
                      connectNulls
                      isAnimationActive={ANIMATE}
                    />
                  )}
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
              {hasEstimate && (
                <p className="trend-legend">
                  <span className="trend-legend-key is-best" />
                  {t('records.legendBest')}
                  <span className="trend-legend-key is-estimate" />
                  {t('records.e1rm')}
                </p>
              )}
            </div>
          </>
        )}
      </section>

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

    </>
  )
}

export default TrendCharts
