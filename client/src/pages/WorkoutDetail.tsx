import { useEffect, useMemo } from 'react'
import { Link, useParams } from 'react-router'
import { useShallow } from 'zustand/react/shallow'
import ExerciseImage from '../components/ExerciseImage'
import ExerciseOptions from '../components/ExerciseOptions'
import LiveAnnouncer from '../components/LiveAnnouncer'
import SessionSets from '../components/SessionSets'
import { CalendarIcon, ChevronLeftIcon, ChevronRightIcon } from '../components/icons'
import { isValidISODate } from '../lib/date'
import { defaultExerciseId } from '../lib/exerciseCatalog'
import { weightFieldLabel } from '../lib/fieldLabels'
import { formatWorkoutDate } from '../lib/formatDate'
import type { MessageKey } from '../lib/i18n'
import { groupSetsByExercise } from '../lib/groupSets'
import type { PersonalBest } from '../lib/records'
import { READ_FAILED } from '../lib/storageError'
import { weightStep } from '../lib/units'
import { useFavorites } from '../store/favoritesStore'
import { useLocale, useT } from '../store/localeStore'
import { useSettingsStore } from '../store/settingsStore'
import { todayISO } from '../lib/workoutDay'
import { useHistoryStore } from '../store/historyStore'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import { useSetLogger } from '../hooks/useSetLogger'
import './WorkoutDetail.css'

const EMPTY_BESTS: ReadonlyMap<string, PersonalBest | null> = new Map()

function WorkoutDetail() {
  const { date } = useParams<{ date: string }>()
  // The parameter is whatever is in the address bar, and a day page is a place you can *write*
  // to — so both halves are checked here rather than trusted. Planning owns the future; this
  // page only ever records something that has already happened.
  const isLoggable = !!date && isValidISODate(date) && date <= todayISO()
  const t = useT()
  const locale = useLocale()

  /*
   * Named by the day it is showing, which is known from the parameter and needs no read — so this
   * is one of the two dynamic titles `useDocumentTitle` exists for. A parameter that isn't a date
   * says so rather than echoing it back: the title is browser chrome and a back-stack entry, not a
   * place to render whatever was in the address bar.
   */
  useDocumentTitle(date && isValidISODate(date) ? formatWorkoutDate(date, locale) : t('route.notADay'))

  const {
    dayDate,
    daySets,
    dayLoaded,
    dayFailed,
    dayPriorBests,
    loadDay,
    loadDayPriorBests,
    addDaySet,
    updateDaySet,
    removeDaySet,
  } = useHistoryStore(
    useShallow((state) => ({
      dayDate: state.dayDate,
      dayPriorBests: state.dayPriorBests,
      loadDayPriorBests: state.loadDayPriorBests,
      daySets: state.daySets,
      dayLoaded: state.dayLoaded,
      dayFailed: state.dayFailed,
      loadDay: state.loadDay,
      addDaySet: state.addDaySet,
      updateDaySet: state.updateDaySet,
      removeDaySet: state.removeDaySet,
    })),
  )

  /*
   * The store outlives this page, so on arrival it still holds the day that was open last, and the
   * effect below doesn't clear it before the first paint — without this guard the previous day's
   * sets flash under the new day's title.
   */
  const isCurrentDay = dayDate === date
  const loaded = isCurrentDay && dayLoaded
  const failedToRead = isCurrentDay && dayFailed
  const sets = useMemo(() => (isCurrentDay ? daySets : []), [isCurrentDay, daySets])
  const exerciseGroups = useMemo(() => groupSetsByExercise(sets), [sets])
  const unit = useSettingsStore((state) => state.unit)
  const favorites = useFavorites()

  const {
    exerciseTypeId,
    isBodyweight,
    weight,
    setWeight,
    reps,
    setReps,
    formError,
    writeError,
    weightInput,
    sessionRef,
    flashedSetId,
    announcement,
    selectExercise,
    selectAndFocus,
    handleSubmit,
    handleEditSet,
    handleRemoveSet,
  } = useSetLogger({
    sets,
    unit,
    addSet: addDaySet,
    updateSet: updateDaySet,
    removeSet: removeDaySet,
    initialExerciseId: defaultExerciseId(favorites),
    priorBests: isCurrentDay ? dayPriorBests : EMPTY_BESTS,
  })

  useEffect(() => {
    if (isLoggable && date) loadDay(date)
  }, [date, isLoggable, loadDay])

  // After `loadDay`, which empties the map for the day it opens: declared first, this read would
  // land in the previous day's map and be wiped.
  useEffect(() => {
    if (isLoggable && date) loadDayPriorBests([exerciseTypeId])
  }, [date, isLoggable, exerciseTypeId, loadDayPriorBests])

  if (!isLoggable) {
    // Both title the page with what was asked for rather than a generic "Workout": a mis-tap you
    // cannot read back is a mis-tap you cannot diagnose.
    const isFutureDate = !!date && isValidISODate(date)

    return (
      <main className="page" id="main">
        <div className="page-head">
          <Link to="/history" className="back-link">
            <ChevronLeftIcon />
            {t('day.backToHistory')}
          </Link>
          <h1>{isFutureDate ? formatWorkoutDate(date, locale) : t('day.notADayTitle')}</h1>
        </div>

        {/* On the rack so the frame keeps the width it had on the day that did resolve. */}
        <div className="page-columns">
          <div className="placard">
            <div className="empty">
              <CalendarIcon />
              <p>
                {isFutureDate ? t('day.future') : t('day.invalid', { date: date ?? '' })}
              </p>
              <Link to={isFutureDate ? '/plan' : '/history'} className="btn">
                {isFutureDate ? t('day.planADay') : t('day.backToHistoryAction')}
              </Link>
            </div>
          </div>
        </div>
      </main>
    )
  }

  const isToday = date === todayISO()

  return (
    <main className="page" id="main">
      <LiveAnnouncer message={announcement} />

      <div className="page-head">
        <Link to="/history" className="back-link">
          <ChevronLeftIcon />
          {t('day.backToHistory')}
        </Link>
        <h1>{formatWorkoutDate(date, locale)}</h1>
      </div>

      <div className="page-columns">
        {/*
          The form leads and the record follows. Below the session it grew *away* from the submit
          button, landing the stamp — the whole confirmation vocabulary — off screen on a long day.
          Ordinary `.control` fields rather than the Log page's readouts: that form is read at arm's
          length between sets, this one is filled in afterwards from memory. On a rack the two
          stand side by side, which holds the same property at any session length.
        */}
        <div className="page-column">
          <section className="placard day-log">
            <h2>
              {t('day.addSet')}{' '}
              <span className="title-qualifier">· {isToday ? t('day.today') : t('day.catchingUp')}</span>
            </h2>

            <form className="day-log-form" noValidate onSubmit={handleSubmit}>
              <div className="day-log-field">
                <div className="day-log-field-head">
                  <label className="stencil field-label" htmlFor="day-log-exercise">
                    {t('log.exercise')}
                  </label>
                  {/* The Log page pairs its picker with this; without it the day page's only route
                      into 83 entries is the native select. */}
                  <Link className="log-browse" to={`/exercises?exercise=${encodeURIComponent(exerciseTypeId)}`}>
                    {t('log.browseAll')}
                    <ChevronRightIcon />
                  </Link>
                </div>
                <span className="exercise-field">
                  <ExerciseImage exerciseTypeId={exerciseTypeId} size="md" />
                  <select
                    id="day-log-exercise"
                    className="control exercise-select"
                    value={exerciseTypeId}
                    onChange={(event) => selectExercise(event.target.value)}
                  >
                    <ExerciseOptions />
                  </select>
                </span>
              </div>

              <div className="day-log-row">
                <label className="day-log-field">
                  <span className="stencil field-label">{weightFieldLabel(t, isBodyweight, unit)}</span>
                  <input
                    ref={weightInput}
                    className="control"
                    type="number"
                    inputMode="decimal"
                    min="0"
                    step={weightStep(unit)}
                    placeholder="—"
                    value={weight}
                    onChange={(event) => setWeight(event.target.value)}
                    aria-invalid={formError?.field === 'weight' || undefined}
                    aria-describedby={formError?.field === 'weight' ? 'day-log-error' : undefined}
                  />
                </label>

                <label className="day-log-field">
                  <span className="stencil field-label">{t('session.reps')}</span>
                  <input
                    className="control"
                    type="number"
                    inputMode="numeric"
                    min="1"
                    step="1"
                    placeholder="—"
                    value={reps}
                    onChange={(event) => setReps(event.target.value)}
                    aria-invalid={formError?.field === 'reps' || undefined}
                    aria-describedby={formError?.field === 'reps' ? 'day-log-error' : undefined}
                  />
                </label>
              </div>

              {/* One slot: validation refuses the numbers, a write failure refuses to keep them,
                  and only one can be true at a time. */}
              {(formError || writeError) && (
                <p className="field-error" role="alert" id="day-log-error">
                  {/* The guard above proves one of the two is set. */}
                  {t(formError?.messageKey ?? (writeError as MessageKey))}
                </p>
              )}

              <button type="submit" className="btn is-primary day-log-submit">
                {t('log.addSet')}
              </button>
            </form>
          </section>
        </div>

        <div className="page-column">
          <section className="placard" ref={sessionRef}>
            {/* Waits for the read: "0 sets" on a day that has six is a worse first frame than none. */}
            <h2>
              {t('day.session')}
              {loaded && sets.length > 0 && (
                <span className="title-qualifier">· {t('session.setCount', { count: sets.length })}</span>
              )}
            </h2>

            {exerciseGroups.length === 0 ? (
              <div className="empty">
                <CalendarIcon />
                {/* An unread day and an empty one want different sentences. */}
                <p>
                  {!loaded
                    ? t('day.reading')
                    : failedToRead
                      ? t(READ_FAILED)
                      : t('day.empty')}
                </p>
              </div>
            ) : (
              <SessionSets
                exerciseGroups={exerciseGroups}
                onRemoveSet={handleRemoveSet}
                onEditSet={handleEditSet}
                onSelectExercise={selectAndFocus}
                highlightId={flashedSetId}
                priorBests={dayPriorBests}
              />
            )}
          </section>
        </div>
      </div>
    </main>
  )
}

export default WorkoutDetail
