import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { useShallow } from 'zustand/react/shallow'
import CalendarHeatmap from '../components/CalendarHeatmap'
import MuscleSplit from '../components/MuscleSplit'
import RecordBoard from '../components/RecordBoard'
import { CalendarIcon } from '../components/icons'
import { parseISODate, toISODate } from '../lib/date'
import { defaultExerciseId } from '../lib/exerciseCatalog'
import { READ_FAILED } from '../lib/storageError'
import { todayISO } from '../lib/workoutDay'
import { useFavorites } from '../store/favoritesStore'
import { useHistoryStore } from '../store/historyStore'
import { useSettingsStore } from '../store/settingsStore'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import { useT } from '../store/localeStore'
import './History.css'

/*
 * The charting library is the single largest thing the app can load and this is the only page
 * that draws with it, so it is split off even from this route's own chunk: the calendar — which
 * is the navigation into every day — paints without waiting on it.
 *
 * No fallback, deliberately. This region is already empty for the first tick while the activity
 * read comes back from Dexie, so an empty region here is the page's existing resting state
 * rather than a new one, and a spinner would be a flash in a place that has none.
 */
const TrendCharts = lazy(() => import('../components/TrendCharts'))
// Split for the same reason: it draws with the same library.
const BodyweightLog = lazy(() => import('../components/BodyweightLog'))

// Read once at module load, like `useSetStamp`: this scroll is JS and knows nothing about the CSS
// media query the rest of the app's motion honours.
const REDUCED_MOTION =
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

function currentMonth() {
  const now = new Date()
  return { year: now.getFullYear(), month: now.getMonth() }
}

function monthKey(year: number, month: number): string {
  return `${year}-${String(month).padStart(2, '0')}`
}

function History() {
  const t = useT()

  useDocumentTitle(t('route.history'))

  const navigate = useNavigate()
  const { activityByDate, rangeStart, hasMoreActivity, activityFailed, loadRecentActivity, loadMoreActivity } =
    useHistoryStore(
      useShallow((state) => ({
        activityByDate: state.activityByDate,
        rangeStart: state.rangeStart,
        hasMoreActivity: state.hasMoreActivity,
        activityFailed: state.activityFailed,
        loadRecentActivity: state.loadRecentActivity,
        loadMoreActivity: state.loadMoreActivity,
      })),
    )
  const bodyweightLog = useSettingsStore((state) => state.bodyweightLog)
  const [viewed, setViewed] = useState(currentMonth)
  const favorites = useFavorites()
  const [progressExerciseId, setProgressExerciseId] = useState(() => defaultExerciseId(favorites))
  const progressHeading = useRef<HTMLHeadingElement>(null)

  function showProgress(exerciseTypeId: string) {
    setProgressExerciseId(exerciseTypeId)
    const heading = progressHeading.current
    heading?.focus({ preventScroll: true })
    heading?.scrollIntoView({ block: 'start', behavior: REDUCED_MOTION ? 'auto' : 'smooth' })
  }

  // Volume is derived from the bodyweight log, which the settings drawer and this page's own
  // weigh-in form both write *over* a live page — so this has to refetch reactively, not on remount.
  useEffect(() => {
    loadRecentActivity()
  }, [loadRecentActivity, bodyweightLog])

  const hasActivity = activityByDate.size > 0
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
    <main className="page history" id="main">
      <div className="page-head">
        <h1>{t('history.title')}</h1>
        <p>{t('history.intro')}</p>
      </div>

      <div className="page-columns">
        {/* What you trained: the month you can walk into, and the balance it came out at. The
            split sits with the calendar rather than after the charts because it reads as a
            summary of the same period, and because a rack of two tracks wants the tallest panel
            paired with the shortest one. */}
        <div className="page-column">
          {/* Rendered whether or not anything has been logged: every square up to today is the
              way into that day's record, so hiding it on an empty log would hide the entry point
              from exactly the person who needs it. */}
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
                 only one has the readouts, the plan checklist and the last-session card — sending
                 a tap on today to the lesser of two surfaces for the same date is a trap. */
              onSelectDay={(date) => navigate(date === todayISO() ? '/' : `/history/${date}`)}
            />
          </section>

          {hasActivity && <MuscleSplit activityByDate={activityByDate} />}

          {/* Where the page turns from what you trained to whether it moved. It closes the first
              track rather than opening the second, which is what balances the two on a desktop,
              and on a phone it lands in the same place either way: straight after the split. */}
          {hasActivity && (
            <div className="section-break">
              <RecordBoard onSelectExercise={showProgress} />
            </div>
          )}
        </div>

        {/* Whether the numbers are moving. */}
        <div className="page-column">
          <div className="page-group">
            {hasActivity ? (
              <Suspense fallback={null}>
                <TrendCharts
                  activityByDate={activityByDate}
                  exerciseTypeId={progressExerciseId}
                  onExerciseChange={setProgressExerciseId}
                  progressHeadingRef={progressHeading}
                />
              </Suspense>
            ) : (
              <div className="placard">
                {/* An unread log and an empty one are opposite answers. Offering "log your first
                    set" to someone whose six months of history simply failed to open is the
                    worst of the two ways to be wrong. */}
                <div className="empty">
                  <CalendarIcon />
                  {activityFailed ? (
                    <p>{t(READ_FAILED)}</p>
                  ) : (
                    <>
                      <p>{t('history.empty')}</p>
                      <Link to="/" className="btn">
                        {t('history.logFirstSet')}
                      </Link>
                    </>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Last on a phone, where the columns stack: it is the one reading here that is not
              about the lifting. Rendered on an empty log too — a weigh-in needs no workout. */}
          <Suspense fallback={null}>
            <BodyweightLog />
          </Suspense>
        </div>
      </div>
    </main>
  )
}

export default History
