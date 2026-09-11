import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { useShallow } from 'zustand/react/shallow'
import CalendarHeatmap from '../components/CalendarHeatmap'
import TrendCharts from '../components/TrendCharts'
import { parseISODate, toISODate } from '../lib/date'
import { todayISO } from '../lib/workoutDay'
import { useHistoryStore } from '../store/historyStore'
import { useSettingsStore } from '../store/settingsStore'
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
  const navigate = useNavigate()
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

      {/*
        The calendar renders whether or not anything has been logged. It is no longer only a
        picture of the past — every square up to today is the way into that day's record, which
        is how a session you forgot to log at the time gets entered. Hiding it on an empty log
        would hide the entry point from exactly the person who needs it.
      */}
      <section className="placard history-calendar">
        <CalendarHeatmap
          activityByDate={activityByDate}
          year={viewed.year}
          month={viewed.month}
          canGoPrev={canGoPrev}
          canGoNext={canGoNext}
          onPrevMonth={handlePrevMonth}
          onNextMonth={handleNextMonth}
          /* Today routes to the Log page, not to the day page. Both can write to today, but
             only one has the readouts, the plan checklist and the last-session card — sending a
             tap on today to the lesser of two surfaces for the same date is a trap. */
          onSelectDay={(date) => navigate(date === todayISO() ? '/' : `/history/${date}`)}
        />
      </section>

      <div className="page-group section-break">
        {activityByDate.size === 0 ? (
          <div className="placard">
            <div className="empty">
              <EmptyStateIcon />
              <p>No workouts logged yet — log today&apos;s first set, or tap any day above to fill one in.</p>
              <Link to="/" className="btn">
                Log your first set
              </Link>
            </div>
          </div>
        ) : (
          <TrendCharts activityByDate={activityByDate} />
        )}
      </div>
    </main>
  )
}

export default History
