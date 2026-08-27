import { useEffect, useMemo, useState } from 'react'
import { Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { useShallow } from 'zustand/react/shallow'
import { EXERCISE_CATALOG } from '../data/exercises'
import type { DailyActivity } from '../lib/dailyActivity'
import { groupExercisesByMuscle, MUSCLE_GROUP_LABELS } from '../lib/exerciseCatalog'
import { formatShortDate } from '../lib/formatDate'
import { bucketActivityByPeriod } from '../lib/trends'
import { useHistoryStore } from '../store/historyStore'
import { useSettingsStore } from '../store/settingsStore'
import './TrendCharts.css'

const TOOLTIP_STYLE = {
  background: 'var(--surface)',
  border: '1px solid var(--border)',
  borderRadius: 'var(--radius-md)',
  fontSize: 'var(--text-xs)',
}
const TOOLTIP_LABEL_STYLE = { color: 'var(--text-h)', fontWeight: 600, marginBottom: 'var(--space-1)' }
const AXIS_TICK = { fill: 'var(--text)', fontSize: 12 }

interface TrendChartsProps {
  activityByDate: Map<string, DailyActivity>
}

function TrendCharts({ activityByDate }: TrendChartsProps) {
  const activities = useMemo(() => [...activityByDate.values()], [activityByDate])
  const weeklyTrend = useMemo(() => bucketActivityByPeriod(activities, 'week'), [activities])

  const catalogGroups = useMemo(() => groupExercisesByMuscle(), [])
  const [exerciseTypeId, setExerciseTypeId] = useState(EXERCISE_CATALOG[0].id)
  const { progressTrend, progressMetric, loadProgressTrend } = useHistoryStore(
    useShallow((state) => ({
      progressTrend: state.progressTrend,
      progressMetric: state.progressMetric,
      loadProgressTrend: state.loadProgressTrend,
    })),
  )

  // Same reasoning as History: the settings drawer doesn't unmount this, so the max-weight
  // metric has to refetch when bodyweight changes.
  const bodyweight = useSettingsStore((state) => state.bodyweight)

  useEffect(() => {
    loadProgressTrend(exerciseTypeId)
  }, [exerciseTypeId, loadProgressTrend, bodyweight])

  const isReps = progressMetric === 'reps'
  const progressTitle = isReps ? 'Max reps' : 'Max weight'

  return (
    <>
      <section className="card trend-card">
        <h2>Volume</h2>
        <ResponsiveContainer width="100%" height={180}>
          <LineChart data={weeklyTrend}>
            <CartesianGrid stroke="var(--border)" vertical={false} />
            <XAxis dataKey="periodStart" tickFormatter={formatShortDate} tick={AXIS_TICK} axisLine={{ stroke: 'var(--border)' }} tickLine={false} />
            <YAxis width={40} tick={AXIS_TICK} axisLine={false} tickLine={false} />
            <Tooltip
              contentStyle={TOOLTIP_STYLE}
              labelStyle={TOOLTIP_LABEL_STYLE}
              itemStyle={{ color: 'var(--text)' }}
              labelFormatter={(value) => formatShortDate(String(value))}
              formatter={(value) => [`${value}kg`, 'Volume']}
            />
            <Line type="monotone" dataKey="volume" stroke="var(--accent)" strokeWidth={2} dot={false} />
          </LineChart>
        </ResponsiveContainer>
      </section>

      <section className="card trend-card">
        <h2>Frequency</h2>
        <ResponsiveContainer width="100%" height={180}>
          <BarChart data={weeklyTrend}>
            <CartesianGrid stroke="var(--border)" vertical={false} />
            <XAxis dataKey="periodStart" tickFormatter={formatShortDate} tick={AXIS_TICK} axisLine={{ stroke: 'var(--border)' }} tickLine={false} />
            <YAxis width={28} allowDecimals={false} tick={AXIS_TICK} axisLine={false} tickLine={false} />
            <Tooltip
              contentStyle={TOOLTIP_STYLE}
              labelStyle={TOOLTIP_LABEL_STYLE}
              itemStyle={{ color: 'var(--text)' }}
              labelFormatter={(value) => formatShortDate(String(value))}
              formatter={(value) => [`${value} workout${value === 1 ? '' : 's'}`, 'Sessions']}
            />
            <Bar dataKey="workoutCount" fill="var(--accent)" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </section>

      <section className="card trend-card">
        <h2>{progressTitle}</h2>
        <label className="trend-exercise-select">
          Exercise
          <select value={exerciseTypeId} onChange={(event) => setExerciseTypeId(event.target.value)}>
            {[...catalogGroups.entries()].map(([group, exercises]) => (
              <optgroup key={group} label={MUSCLE_GROUP_LABELS[group]}>
                {exercises.map((exercise) => (
                  <option key={exercise.id} value={exercise.id}>
                    {exercise.name}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </label>

        {progressTrend.length === 0 ? (
          <p className="trend-empty">No sets logged for this exercise yet.</p>
        ) : (
          <ResponsiveContainer width="100%" height={180}>
            <LineChart data={progressTrend}>
              <CartesianGrid stroke="var(--border)" vertical={false} />
              <XAxis dataKey="date" tickFormatter={formatShortDate} tick={AXIS_TICK} axisLine={{ stroke: 'var(--border)' }} tickLine={false} />
              <YAxis width={40} allowDecimals={!isReps} tick={AXIS_TICK} axisLine={false} tickLine={false} />
              <Tooltip
                contentStyle={TOOLTIP_STYLE}
                labelStyle={TOOLTIP_LABEL_STYLE}
                itemStyle={{ color: 'var(--text)' }}
                labelFormatter={(value) => formatShortDate(String(value))}
                formatter={(value) => [isReps ? `${value} reps` : `${value}kg`, progressTitle]}
              />
              <Line type="monotone" dataKey="value" stroke="var(--accent)" strokeWidth={2} dot={{ r: 3, fill: 'var(--accent)' }} />
            </LineChart>
          </ResponsiveContainer>
        )}
      </section>
    </>
  )
}

export default TrendCharts
