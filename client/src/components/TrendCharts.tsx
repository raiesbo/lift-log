import { useCallback, useEffect, useMemo, useState, type Ref } from 'react'
import { Bar, BarChart, CartesianGrid, Cell, LabelList, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { useShallow } from 'zustand/react/shallow'
import { ANIMATE, GRID_STROKE, PRIMARY_LINE, TOOLTIP, X_AXIS, Y_AXIS, timeTickLabel } from './chartStyle'
import ExerciseOptions from './ExerciseOptions'
import FigureSummary, { type Figure } from './FigureSummary'
import Segmented from './Segmented'
import SeriesTable from './SeriesTable'
import type { DailyActivity } from '../lib/dailyActivity'
import { formatShortDate } from '../lib/formatDate'
import { weekStartFor, weeklyTrend as weeklyTrendOf, weeklyTrendWeeks, weeklyWindowStart, type ProgressPoint } from '../lib/trends'
import { roundTicks, timeAxis } from '../lib/axisTicks'
import { E1RM_MAX_REPS } from '../lib/records'
import { addDays, parseISODate } from '../lib/date'
import { formatNumber, formatSigned, toDisplayWeight, type WeightUnit } from '../lib/units'
import { todayISO } from '../lib/workoutDay'
import { useHistoryStore } from '../store/historyStore'
import { useExerciseName, useLocale, useT } from '../store/localeStore'
import { useSettingsStore } from '../store/settingsStore'
import './TrendCharts.css'

const PROGRESS_WINDOWS = ['12w', 'all'] as const
type ProgressWindow = (typeof PROGRESS_WINDOWS)[number]

/**
 * Where the exercise is now and how far it moved to get there. Not its all-time bests: those are
 * the record board's, directly above, and repeating them here printed the same two figures twice.
 * A signed figure, not a verdict — the same reading the bodyweight summary gives.
 */
function ProgressSummary({ points, isReps, unit }: { points: ProgressPoint[]; isReps: boolean; unit: WeightUnit }) {
  const t = useT()
  const locale = useLocale()
  const first = points[0]
  const latest = points[points.length - 1]
  const figure = (value: number) =>
    isReps ? t('session.repCount', { count: value }) : `${formatNumber(value)}${unit}`

  const figures: Figure[] = [
    { term: t('trends.latest'), value: figure(latest.value), note: formatShortDate(latest.date, locale) },
  ]
  if (points.length > 1) {
    figures.push({
      term: t('trends.since', { date: formatShortDate(first.date, locale) }),
      value: formatSigned(latest.value - first.value, figure),
    })
  }

  return <FigureSummary figures={figures} />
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
  const today = todayISO()
  const hasMoreActivity = useHistoryStore((state) => state.hasMoreActivity)
  // Older history than the loaded range means the log did not start inside it.
  const firstLogged = useMemo(
    () => (hasMoreActivity ? null : activities.reduce<string | null>((first, a) => (!first || a.date < first ? a.date : first), null)),
    [activities, hasMoreActivity],
  )
  const weeks = weeklyTrendWeeks(firstLogged, today)
  // Converted here: the store holds kilograms whatever the reader has chosen.
  const weeklyTrend = useMemo(() => {
    const firstWeek = firstLogged ? weekStartFor(firstLogged) : null
    return weeklyTrendOf(activities, today, weeks).map((p) => ({
      ...p,
      volume: toDisplayWeight(p.volume, unit),
      logged: !firstWeek || p.periodStart >= firstWeek,
    }))
  }, [activities, today, weeks, firstLogged, unit])

  const weeklyRows = useMemo(
    () =>
      weeklyTrend.map((point) => {
        const volume = `${formatNumber(point.volume, 0)}${unit}`
        const workouts = t('trends.workoutCount', { count: point.workoutCount })
        return {
          key: point.periodStart,
          label: t('trends.weekOf', { date: formatShortDate(point.periodStart, locale) }),
          value: point.current
            ? t('trends.weekValueSoFar', { volume, workouts })
            : t('trends.weekValue', { volume, workouts }),
        }
      }),
    [weeklyTrend, unit, t, locale],
  )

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

  /*
   * Twelve weeks by default, the same days as the volume bars under it — so the two charts stacked
   * on this page describe one stretch of time, and a break shows in both. "All" is a choice, not a
   * default: a year of sessions on 300px is a texture, not a trend.
   */
  const [progressWindow, setProgressWindow] = useState<ProgressWindow>('12w')
  const windowFrom = weeklyWindowStart(today, weeks)

  const isReps = progressMetric === 'reps'
  const progressTitle = isReps ? t('trends.maxReps') : t('trends.maxWeight')
  // Converted here, like `weeklyTrend`: the store holds kilograms whatever the reader has chosen.
  const windowedTrend = useMemo(
    () => progressTrend.filter((point) => progressWindow === 'all' || point.date >= windowFrom),
    [progressTrend, progressWindow, windowFrom],
  )
  const progressData = useMemo(
    () =>
      windowedTrend
        .filter((point) => !point.unloaded)
        .map((point) => ({
          ...point,
          time: parseISODate(point.date).getTime(),
          value: isReps ? point.value : toDisplayWeight(point.value, unit),
          e1rm: isReps || point.e1rm === undefined ? undefined : toDisplayWeight(point.e1rm, unit),
        })),
    [windowedTrend, isReps, unit],
  )
  /*
   * Scaled by date, not spaced by session. A category axis put every session one step apart, so a
   * two-week break drew as one ordinary step and the slope read steadier than the training was —
   * while the volume bars directly below showed the gap. The axis runs to today in both windows:
   * the flat run since the last session is part of the answer.
   */
  const timeFrom =
    progressWindow === 'all' && progressData.length > 0 ? progressData[0].date : windowFrom
  const timeScale = useMemo(
    () => timeAxis(timeFrom < today ? timeFrom : addDays(today, -7), today),
    [timeFrom, today],
  )
  const timeLabel = timeTickLabel(locale)
  const hasEstimate = !isReps && progressData.some((point) => point.e1rm !== undefined)
  /*
   * Fitted to the data rather than from zero: a lift that moves 15% over a block is the slope this
   * chart exists to show, and on a zero baseline it is a flat line along the top.
   */
  const progressTicks = useMemo(() => {
    const values = progressData.flatMap((point) => (point.e1rm === undefined ? [point.value] : [point.value, point.e1rm]))
    return values.length === 0 ? [] : roundTicks(Math.min(...values) * 0.9, Math.max(...values) * 1.05, isReps ? 1 : 0)
  }, [progressData, isReps])
  const progressRows = useMemo(
    () =>
      progressData.map((point) => ({
        key: point.date,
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
          : [{ key: point.date, label: formatShortDate(point.date, locale), value: `${formatNumber(point.e1rm)}${unit}` }],
      ),
    [progressData, unit, locale],
  )

  return (
    <>
      <section className="card trend-card trend-progress">
        {/* Focused, not just scrolled to, when the record board opens it: a screen reader should
            land on the chart the row named rather than stay on the board. */}
        <h2 ref={progressHeadingRef} tabIndex={-1}>
          {progressTitle}
        </h2>
        {/* The label's mono voice sits on its own span: set on the <label>, it would be inherited by
            the select and every option in it. */}
        <label className="trend-exercise-select">
          <span className="field-label">{t('trends.exercise')}</span>
          <select
            className="control exercise-select"
            value={exerciseTypeId}
            onChange={(event) => onExerciseChange(event.target.value)}
          >
            <ExerciseOptions />
          </select>
        </label>

        {progressTrend.length > 0 && (
          <div className="window-switch">
            <span className="field-label" id="progress-window-label">
              {t('muscleSplit.window')}
            </span>
            <Segmented
              options={PROGRESS_WINDOWS}
              value={progressWindow}
              onChange={setProgressWindow}
              label={(option) => t(`history.window.${option}`)}
              labelledBy="progress-window-label"
            />
          </div>
        )}

        {progressTrend.length === 0 ? (
          <p className="trend-empty">{t('trends.noSets')}</p>
        ) : progressData.length === 0 ? (
          /* Trained, just not lately — or lately, but only unloaded: say which, and offer the window
             that has weight to chart, rather than an empty chart that reads like a log that lost them. */
          <div className="trend-empty">
            {windowedTrend.length > 0 ? (
              <p>{t('trends.onlyUnloadedInWindow', { weeks })}</p>
            ) : (
              <p>{t('trends.noSetsInWindow', { weeks })}</p>
            )}
            <button type="button" className="btn" onClick={() => setProgressWindow('all')}>
              {t('trends.showAllTime')}
            </button>
          </div>
        ) : (
          <>
            <ProgressSummary points={progressData} isReps={isReps} unit={unit} />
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
                  <CartesianGrid stroke={GRID_STROKE} vertical={false} />
                  <XAxis
                    {...X_AXIS}
                    dataKey="time"
                    type="number"
                    scale="time"
                    domain={timeScale.domain}
                    ticks={timeScale.ticks}
                    tickFormatter={timeLabel}
                  />
                  <YAxis
                    {...Y_AXIS}
                    domain={[progressTicks[0], progressTicks[progressTicks.length - 1]]}
                    ticks={progressTicks}
                  />
                  <Tooltip
                    {...TOOLTIP}
                    labelFormatter={timeLabel}
                    formatter={(value, name) => [
                      isReps ? t('session.repCount', { count: Number(value) }) : `${formatNumber(Number(value))}${unit}`,
                      name === 'e1rm' ? t('records.e1rmShort') : progressTitle,
                    ]}
                  />
                  {/* Straight segments, not a spline: across a break a smoothed curve drew progress
                      in weeks nobody trained. Under the best-set line, quieter and broken, because
                      it is an estimate drawn from the sets rather than a weight anyone lifted. */}
                  {hasEstimate && (
                    <Line
                      type="linear"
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
                  <Line {...PRIMARY_LINE} dataKey="value" />
                </LineChart>
              </ResponsiveContainer>
              {hasEstimate && (
                <p className="trend-legend">
                  <span className="trend-legend-key is-best" />
                  {t('records.legendBest')}
                  <span className="trend-legend-key is-estimate" />
                  {t('records.e1rmShort')}
                </p>
              )}
            </div>
            {/* The one place the term is defined, under the line that draws it. Outside the hidden
                picture, because a screen reader meets "e1RM" in the tables and on the board too. */}
            {hasEstimate && <p className="trend-note">{t('records.e1rmDefinition', { reps: E1RM_MAX_REPS })}</p>}
          </>
        )}
      </section>

      {/*
        One chart for the week, not two: the frequency bars restated what the calendar's squares
        already show, so the count of workouts rides above each volume bar instead.
      */}
      <section className="card trend-card">
        <h2>
          {t('trends.volume')}{' '}
          <span className="title-qualifier">· {t('trends.volumeQualifier', { weeks, unit })}</span>
        </h2>
        <SeriesTable caption={t('trends.volumeCaption')} valueHeading={t('trends.volume')} rows={weeklyRows} />
        {/* The picture, restating the table above it — see `SeriesTable`. */}
        <div aria-hidden="true">
          <ResponsiveContainer width="100%" height={180}>
            <BarChart data={weeklyTrend} margin={{ top: 18, right: 4, left: 0, bottom: 0 }}>
              <CartesianGrid stroke={GRID_STROKE} vertical={false} />
              <XAxis {...X_AXIS} dataKey="periodStart" tickFormatter={shortDate} />
              <YAxis {...Y_AXIS} allowDecimals={false} />
              <Tooltip
                {...TOOLTIP}
                cursor={{ fill: 'var(--surface-raised)' }}
                labelFormatter={(value) => t('trends.weekOf', { date: shortDate(value) })}
                // Already converted by `weeklyTrend`; this only rounds and names the unit.
                formatter={(value) => [`${formatNumber(Number(value), 0)}${unit}`, t('trends.volume')]}
              />
              {/*
                A week with nothing in it still gets a bar — a hairline — because a bar is what
                carries the "0" above it, and a gap without a figure reads as missing data rather
                than as a week off. Weeks before the log began get neither: they were not skipped.
              */}
              <Bar
                dataKey="volume"
                radius={[1, 1, 0, 0]}
                minPointSize={(value, index) => (weeklyTrend[index]?.logged && !value ? 1 : 0)}
                isAnimationActive={ANIMATE}
              >
                {/* The week still being trained is a floor, not a result, so it is drawn quieter
                    than the finished weeks it would otherwise be compared against. */}
                {weeklyTrend.map((point) => (
                  <Cell key={point.periodStart} fill={point.current ? 'var(--ink-3)' : 'var(--ink)'} />
                ))}
                <LabelList dataKey="workoutCount" position="top" fill="var(--ink-2)" fontSize={12} />
              </Bar>
            </BarChart>
          </ResponsiveContainer>
          <p className="trend-legend">{t('trends.volumeLegend')}</p>
        </div>
      </section>
    </>
  )
}

export default TrendCharts
