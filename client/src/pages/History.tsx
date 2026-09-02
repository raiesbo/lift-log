import { useEffect, useState } from 'react'
import { useShallow } from 'zustand/react/shallow'
import CalendarHeatmap from '../components/CalendarHeatmap'
import TrendCharts from '../components/TrendCharts'
import { parseISODate, toISODate } from '../lib/date'
import { useHistoryStore } from '../store/historyStore'
import { useSettingsStore } from '../store/settingsStore'
import { RailLink } from '../components/RailLink'
import { useRailNavigate } from '../layout/railNav'
import './History.css'

function EmptyStateIcon() {
  return (
    <svg viewBox="0 0 24 24" width="32" height="32" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="5" width="18" height="16" rx="2" />
      <path d="M3 10h18M8 3v4M16 3v4" />
    </svg>
  )
}

function currentMonth() {
  const now = new Date()
  return { year: now.getFullYear(), month: now.getMonth() }
}

function monthKey(year: number, month: number): string {
  return `${year}-${String(month).padStart(2, '0')}`
}

function History() {
  const railNavigate = useRailNavigate()
  const { activityByDate, rangeStart, hasMoreActivity, loadRecentActivity, loadMoreActivity } = useHistoryStore(
    useShallow((state) => ({
      activityByDate: state.activityByDate,
      rangeStart: state.rangeStart,
      hasMoreActivity: state.hasMoreActivity,
      loadRecentActivity: state.loadRecentActivity,
      loadMoreActivity: state.loadMoreActivity,
    })),
  )
  const bodyweight = useSettingsStore((state) => state.bodyweight)
  const [viewed, setViewed] = useState(currentMonth)

  // Volume is derived from the bodyweight setting, and the settings drawer opens *over* this
  // page without unmounting it — so this has to refetch reactively, not on remount.
  useEffect(() => {
    loadRecentActivity()
  }, [loadRecentActivity, bodyweight])

  const today = currentMonth()
  const viewedKey = monthKey(viewed.year, viewed.month)
  const canGoNext = viewedKey < monthKey(today.year, today.month)

  const earliestKey = rangeStart
    ? monthKey(parseISODate(rangeStart).getFullYear(), parseISODate(rangeStart).getMonth())
    : null
  const canGoPrev = hasMoreActivity || !earliestKey || viewedKey > earliestKey

  async function handlePrevMonth() {
    const prevDate = new Date(viewed.year, viewed.month - 1, 1)
    if (rangeStart && toISODate(prevDate) < rangeStart && hasMoreActivity) {
      await loadMoreActivity()
    }
    setViewed({ year: prevDate.getFullYear(), month: prevDate.getMonth() })
  }

  function handleNextMonth() {
    if (!canGoNext) return
    const nextDate = new Date(viewed.year, viewed.month + 1, 1)
    setViewed({ year: nextDate.getFullYear(), month: nextDate.getMonth() })
  }

  return (
    <main className="page history">
      <div className="page-head">
        <h1>History</h1>
        <p>Every day you trained, and whether the numbers are moving.</p>
      </div>

      {activityByDate.size === 0 ? (
        <div className="placard">
          <div className="empty">
            <EmptyStateIcon />
            <p>No workouts logged yet — sets you add will show up here.</p>
            <RailLink to="/" className="btn">
              Log your first set
            </RailLink>
          </div>
        </div>
      ) : (
        <section className="placard history-calendar">
          <CalendarHeatmap
            activityByDate={activityByDate}
            year={viewed.year}
            month={viewed.month}
            canGoPrev={canGoPrev}
            canGoNext={canGoNext}
            onPrevMonth={handlePrevMonth}
            onNextMonth={handleNextMonth}
            onSelectDay={(workoutId) => railNavigate(`/history/${workoutId}`)}
          />
        </section>
      )}

      {activityByDate.size > 0 && (
        <div className="page-group section-break">
          <TrendCharts activityByDate={activityByDate} />
        </div>
      )}
    </main>
  )
}

export default History
