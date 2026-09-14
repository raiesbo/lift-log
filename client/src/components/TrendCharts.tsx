import { useEffect, useMemo, useState } from 'react'
import { Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { useShallow } from 'zustand/react/shallow'
import ExerciseOptions from './ExerciseOptions'
import MuscleSplit from './MuscleSplit'
import { EXERCISE_CATALOG } from '../data/exercises'
import type { DailyActivity } from '../lib/dailyActivity'
import { formatShortDate } from '../lib/formatDate'
import { countLabel } from '../lib/plural'
import { bucketActivityByPeriod } from '../lib/trends'
import { formatNumber, toDisplayWeight } from '../lib/units'
import { useHistoryStore } from '../store/historyStore'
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

interface TrendChartsProps {
  activityByDate: Map<string, DailyActivity>
}

function TrendCharts({ activityByDate }: TrendChartsProps) {
  const unit = useSettingsStore((state) => state.unit)
  const activities = useMemo(() => [...activityByDate.values()], [activityByDate])
  // Series stay in the stored unit and convert at the axis, so switching units re-reads the same
  // numbers rather than recomputing anything.
  const weeklyTrend = useMemo(
    () => bucketActivityByPeriod(activities, 'week').map((p) => ({ ...p, volume: toDisplayWeight(p.volume, unit) })),
    [activities, unit],
  )

  const [exerciseTypeId, setExerciseTypeId] = useState(EXERCISE_CATALOG[0].id)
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
  const progressTitle = isReps ? 'Max reps' : 'Max weight'

  return (
    <>
      <section className="placard trend-placard">
        <h2>Volume</h2>
        <ResponsiveContainer width="100%" height={180}>
          <LineChart data={weeklyTrend}>
            <CartesianGrid stroke="var(--rule)" vertical={false} />
            <XAxis dataKey="periodStart" tickFormatter={formatShortDate} tick={AXIS_TICK} axisLine={{ stroke: 'var(--rule)' }} tickLine={false} />
            <YAxis width={40} tick={AXIS_TICK} axisLine={false} tickLine={false} />
            <Tooltip
              contentStyle={TOOLTIP_STYLE}
              labelStyle={TOOLTIP_LABEL_STYLE}
              itemStyle={{ color: 'var(--ink-2)' }}
              labelFormatter={(value) => formatShortDate(String(value))}
              // Already converted by `weeklyTrend`; this only rounds and names the unit.
              formatter={(value) => [`${formatNumber(Number(value), 0)}${unit}`, 'Volume']}
            />
            <Line type="monotone" dataKey="volume" stroke="var(--ink)" strokeWidth={2} dot={false} isAnimationActive={ANIMATE} />
          </LineChart>
        </ResponsiveContainer>
      </section>

      <section className="placard trend-placard">
        <h2>Frequency</h2>
        <ResponsiveContainer width="100%" height={180}>
          <BarChart data={weeklyTrend}>
            <CartesianGrid stroke="var(--rule)" vertical={false} />
            <XAxis dataKey="periodStart" tickFormatter={formatShortDate} tick={AXIS_TICK} axisLine={{ stroke: 'var(--rule)' }} tickLine={false} />
            <YAxis width={28} allowDecimals={false} tick={AXIS_TICK} axisLine={false} tickLine={false} />
            <Tooltip
              contentStyle={TOOLTIP_STYLE}
              labelStyle={TOOLTIP_LABEL_STYLE}
              itemStyle={{ color: 'var(--ink-2)' }}
              labelFormatter={(value) => formatShortDate(String(value))}
              formatter={(value) => [countLabel(Number(value), 'workout'), 'Sessions']}
            />
            <Bar dataKey="workoutCount" fill="var(--ink-2)" radius={[1, 1, 0, 0]} isAnimationActive={ANIMATE} />
          </BarChart>
        </ResponsiveContainer>
      </section>

      <MuscleSplit activityByDate={activityByDate} />

      <section className="placard trend-placard">
        <h2>{progressTitle}</h2>
        <label className="trend-exercise-select">
          Exercise
          <select
            className="control exercise-select"
            value={exerciseTypeId}
            onChange={(event) => setExerciseTypeId(event.target.value)}
          >
            <ExerciseOptions />
          </select>
        </label>

        {progressTrend.length === 0 ? (
          <p className="trend-empty">No sets logged for this exercise yet.</p>
        ) : (
          <ResponsiveContainer width="100%" height={180}>
            <LineChart data={progressTrend}>
              <CartesianGrid stroke="var(--rule)" vertical={false} />
              <XAxis dataKey="date" tickFormatter={formatShortDate} tick={AXIS_TICK} axisLine={{ stroke: 'var(--rule)' }} tickLine={false} />
              <YAxis width={40} allowDecimals={!isReps} tick={AXIS_TICK} axisLine={false} tickLine={false} />
              <Tooltip
                contentStyle={TOOLTIP_STYLE}
                labelStyle={TOOLTIP_LABEL_STYLE}
                itemStyle={{ color: 'var(--ink-2)' }}
                labelFormatter={(value) => formatShortDate(String(value))}
                formatter={(value) => [isReps ? `${value} reps` : `${value}${unit}`, progressTitle]}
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
        )}
      </section>
    </>
  )
}

export default TrendCharts
