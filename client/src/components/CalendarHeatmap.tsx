import { useMemo } from 'react'
import type { DailyActivity } from '../lib/dailyActivity'
import { formatShortDate } from '../lib/formatDate'
import { buildMonthGrid, levelForVolume } from '../lib/heatmap'
import { formatVolume } from '../lib/units'
import { todayISO } from '../lib/workoutDay'
import { useSettingsStore } from '../store/settingsStore'
import { ChevronLeftIcon, ChevronRightIcon } from './icons'
import './CalendarHeatmap.css'

const WEEKDAY_LABELS = ['M', 'T', 'W', 'T', 'F', 'S', 'S']

interface CalendarHeatmapProps {
  activityByDate: Map<string, DailyActivity>
  year: number
  month: number
  canGoPrev: boolean
  canGoNext: boolean
  onPrevMonth: () => void
  onNextMonth: () => void
  /** Opens a day. Every day up to today is openable, logged or not — an unlogged one is where
   *  a session you forgot to record gets entered. */
  onSelectDay: (date: string) => void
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
  const today = todayISO()
  const unit = useSettingsStore((state) => state.unit)

  return (
    <div className="calendar-heatmap">
      <div className="placard-strip calendar-heatmap-header">
        <button
          type="button"
          className="icon-button calendar-heatmap-nav"
          onClick={onPrevMonth}
          disabled={!canGoPrev}
          aria-label="Previous month"
        >
          <ChevronLeftIcon />
        </button>
        <h2>{grid.label}</h2>
        <button
          type="button"
          className="icon-button calendar-heatmap-nav"
          onClick={onNextMonth}
          disabled={!canGoNext}
          aria-label="Next month"
        >
          <ChevronRightIcon size={18} />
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
            // The day number is the only thing that tells one square from another, and `title`
            // is hover-only — so it can't be what carries the date on a phone.
            const dayNumber = Number(cell.date.slice(8))

            /*
             * A future square is the one thing this grid can't open: the day page records what
             * already happened, and the future is the Plan page's to assign. It is drawn as a
             * bare numeral on no fill so the grid *shows* where writable stops — the whole grid
             * used to render identically and the only tell was `cursor: pointer`, which does
             * not exist on the device this is used on.
             */
            if (cell.date > today) {
              return (
                <div
                  key={key}
                  className="heat-cell"
                  data-level={level}
                  data-future="true"
                  /*
                   * `role="img"` is what makes the label reachable. A bare `div` maps to
                   * `role=generic`, where `aria-label` is *prohibited* and no browser exposes it —
                   * so this cell read as the bare numeral "17", with nothing to say it was the one
                   * kind of square the grid can't open. The role also makes the numeral
                   * presentational, so the date is spoken once rather than twice.
                   */
                  role="img"
                  aria-label={`${formatShortDate(cell.date)} — not yet`}
                >
                  {dayNumber}
                </div>
              )
            }

            return (
              <button
                key={key}
                type="button"
                className="heat-cell"
                data-level={level}
                // Today takes the floor-tape stub the active nav tab wears: it is the boundary
                // between a day you can write and a day you can only plan.
                data-today={cell.date === today ? 'true' : undefined}
                aria-label={
                  activity
                    ? `${formatShortDate(cell.date)} — ${formatVolume(activity.volume, unit)}, open this workout`
                    : `${formatShortDate(cell.date)} — nothing logged, open this day`
                }
                onClick={() => onSelectDay(cell.date)}
              >
                {dayNumber}
              </button>
            )
          }),
        )}
      </div>
    </div>
  )
}

export default CalendarHeatmap
