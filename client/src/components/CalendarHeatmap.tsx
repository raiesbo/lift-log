import { useMemo } from 'react'
import type { DailyActivity } from '../lib/dailyActivity'
import { buildMonthGrid, levelForVolume } from '../lib/heatmap'
import './CalendarHeatmap.css'

const WEEKDAY_LABELS = ['S', 'M', 'T', 'W', 'T', 'F', 'S']

function PrevIcon() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M15 18l-6-6 6-6" />
    </svg>
  )
}

function NextIcon() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M9 18l6-6-6-6" />
    </svg>
  )
}

interface CalendarHeatmapProps {
  activityByDate: Map<string, DailyActivity>
  year: number
  month: number
  canGoPrev: boolean
  canGoNext: boolean
  onPrevMonth: () => void
  onNextMonth: () => void
  onSelectDay: (workoutId: string) => void
}

function CalendarHeatmap({
  activityByDate,
  year,
  month,
  canGoPrev,
  canGoNext,
  onPrevMonth,
  onNextMonth,
  onSelectDay,
}: CalendarHeatmapProps) {
  const activities = useMemo(() => [...activityByDate.values()], [activityByDate])
  const grid = useMemo(() => buildMonthGrid(activities, year, month), [activities, year, month])
  const maxVolume = useMemo(
    () => grid.weeks.flat().reduce((max, cell) => Math.max(max, cell?.activity?.volume ?? 0), 0),
    [grid],
  )

  return (
    <div className="calendar-heatmap">
      <div className="calendar-heatmap-header">
        <button type="button" onClick={onPrevMonth} disabled={!canGoPrev} aria-label="Previous month">
          <PrevIcon />
        </button>
        <h3>{grid.label}</h3>
        <button type="button" onClick={onNextMonth} disabled={!canGoNext} aria-label="Next month">
          <NextIcon />
        </button>
      </div>

      <div className="calendar-heatmap-weekdays">
        {WEEKDAY_LABELS.map((label, index) => (
          <span key={index}>{label}</span>
        ))}
      </div>

      <div className="calendar-heatmap-grid">
        {grid.weeks.map((week, weekIndex) =>
          week.map((cell, dayIndex) => {
            const key = `${weekIndex}-${dayIndex}`
            if (!cell) return <div key={key} className="heat-cell" data-empty="true" />

            const activity = cell.activity
            const level = activity ? levelForVolume(activity.volume, maxVolume) : 0

            if (!activity) {
              return <div key={key} className="heat-cell" data-level={level} title={cell.date} />
            }

            return (
              <button
                key={key}
                type="button"
                className="heat-cell"
                data-level={level}
                title={`${cell.date} · ${activity.volume}kg`}
                onClick={() => onSelectDay(activity.workoutId)}
              />
            )
          }),
        )}
      </div>
    </div>
  )
}

export default CalendarHeatmap
