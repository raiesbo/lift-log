import { useEffect, useMemo } from 'react'
import { Link, useSearchParams } from 'react-router'
import { useShallow } from 'zustand/react/shallow'
import ExerciseImage from '../components/ExerciseImage'
import ExerciseOptions from '../components/ExerciseOptions'
import LiveAnnouncer from '../components/LiveAnnouncer'
import RestTimer from '../components/RestTimer'
import SessionSets from '../components/SessionSets'
import TodayPlan from '../components/TodayPlan'
import { ChevronRightIcon, DumbbellIcon } from '../components/icons'
import { defaultExerciseId, getExercise, isBodyweightExercise, loadModelOf } from '../lib/exerciseCatalog'
import { weightFieldTerm } from '../lib/fieldLabels'
import type { MessageKey } from '../lib/i18n'
import { formatPlanDate, formatShortDate } from '../lib/formatDate'
import { groupSetsByExercise } from '../lib/groupSets'
import { formatLoad } from '../lib/load'
import { planProgress } from '../lib/planProgress'
import { READ_FAILED } from '../lib/storageError'
import { weightInputValue } from '../lib/setInput'
import { bestOf, repMaxToBeat } from '../lib/records'
import { formatWeight, weightStep } from '../lib/units'
import { useFavorites, useFavoritesStore } from '../store/favoritesStore'
import { useExerciseName, useLocale, useT } from '../store/localeStore'
import { useSettingsStore } from '../store/settingsStore'
import { todayISO } from '../lib/workoutDay'
import { usePlanStore } from '../store/planStore'
import { useRestStore } from '../store/restStore'
import { useWorkoutStore } from '../store/workoutStore'
import { useSetLogger } from '../hooks/useSetLogger'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import './Home.css'

function Home() {
  // Selected, not the whole store: an unselected `useWorkoutStore()` re-renders this page — the
  // form, the plan and every logged row — on any change to any field it holds, including ones it
  // does not read. `useShallow` compares the picked fields instead.
  const {
    todaySets,
    todayLoaded,
    todayFailed,
    todayRoutine,
    lastSessionSets,
    lastSessionDate,
    loadToday,
    addSet,
    updateSet,
    removeSet,
    loadLastSession,
    todayPriorBests,
    loadPriorBests,
  } = useWorkoutStore(
    useShallow((state) => ({
      todaySets: state.todaySets,
      todayLoaded: state.todayLoaded,
      todayFailed: state.todayFailed,
      todayRoutine: state.todayRoutine,
      lastSessionSets: state.lastSessionSets,
      lastSessionDate: state.lastSessionDate,
      loadToday: state.loadToday,
      addSet: state.addSet,
      updateSet: state.updateSet,
      removeSet: state.removeSet,
      loadLastSession: state.loadLastSession,
      todayPriorBests: state.todayPriorBests,
      loadPriorBests: state.loadPriorBests,
    })),
  )
  const unit = useSettingsStore((state) => state.unit)
  const restEnabled = useSettingsStore((state) => state.restSeconds !== null)
  const startRest = useRestStore((state) => state.start)
  const t = useT()
  const locale = useLocale()
  const exerciseName = useExerciseName()
  const favorites = useFavorites()
  const toggleFavorite = useFavoritesStore((state) => state.toggleFavorite)
  const bodyweightTerm = t('load.bodyweightTerm')
  const routines = usePlanStore((state) => state.routines)
  const planLoaded = usePlanStore((state) => state.loaded)
  const planFailed = usePlanStore((state) => state.loadFailed)
  const loadPlan = usePlanStore((state) => state.loadPlan)
  // Planning today goes through `planStore` so the Plan page's schedule stays in step; it calls
  // `loadToday()` back into `workoutStore` for us.
  const assignRoutine = usePlanStore((state) => state.assignRoutine)
  const unassignDate = usePlanStore((state) => state.unassignDate)
  const exerciseGroups = useMemo(() => groupSetsByExercise(todaySets), [todaySets])
  const planEntries = todayRoutine?.exercises
  const planState = useMemo(() => planProgress(planEntries ?? [], todaySets), [planEntries, todaySets])

  useDocumentTitle(t('route.log'))

  const [searchParams, setSearchParams] = useSearchParams()
  const requestedExerciseId = searchParams.get('exercise')

  /*
   * `?exercise` is a one-shot instruction from the library, and this page mounts fresh on the
   * navigation that carries it — so it seeds the initial selection rather than being applied by an
   * effect afterwards. An id the catalog doesn't know is dropped, not selected: `lib/backup.ts`
   * doesn't validate ids, so unknown ones are reachable. Absent, the form opens on the first
   * favorite — an instruction outranks a standing preference, not the other way round.
   */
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
    announce,
    selectExercise,
    selectAndFocus,
    handleSubmit,
    handleEditSet,
    handleRemoveSet,
  } = useSetLogger({
    sets: todaySets,
    unit,
    addSet,
    updateSet,
    removeSet,
    initialExerciseId:
      requestedExerciseId && getExercise(requestedExerciseId) ? requestedExerciseId : defaultExerciseId(favorites),
    priorBests: todayPriorBests,
    // Only here, not on the day page: a set typed in from memory afterwards starts no rest.
    onLogged: restEnabled ? startRest : undefined,
  })

  /*
   * What the next set has to beat to be tagged, so it is measured exactly as `markRecords` will
   * measure it — including a record set earlier today. Absent until a day before today has sets:
   * the baseline session has nothing to beat, and says nothing.
   */
  const priorBest = todayPriorBests.get(exerciseTypeId)
  const loadModel = loadModelOf(exerciseTypeId)
  const toBeat = useMemo(
    () =>
      priorBest ? bestOf(todaySets.filter((entry) => entry.exerciseTypeId === exerciseTypeId), priorBest) : null,
    [priorBest, todaySets, exerciseTypeId],
  )
  const typedReps = Number(reps)
  const repMaxBar = toBeat && loadModel === 'external' ? repMaxToBeat(toBeat, priorBest ?? null, typedReps) : null

  /*
   * `done` alone is not enough: it is also true for a prescription-less entry after one set, which
   * would fold a group the moment it opened. The exercise in the form is never folded either — a
   * bonus set past the prescription must not land in a closed group.
   */
  const completedExerciseIds = useMemo(
    () =>
      planState
        .filter((entry) => entry.done && entry.targetSets !== null && entry.exerciseTypeId !== exerciseTypeId)
        .map((entry) => entry.exerciseTypeId),
    [planState, exerciseTypeId],
  )

  function toggleCurrentFavorite() {
    const name = exerciseName(exerciseTypeId)
    const marked = toggleFavorite(exerciseTypeId)
    /* Two literal calls rather than one computed key: `i18n/callSites.test.ts` reads the source for
     * `t('key', { … })` and cannot see a key behind a ternary, and a dropped param there renders a
     * literal `{exercise}` into a screen-reader announcement. */
    announce(marked ? t('exercises.favorited', { exercise: name }) : t('exercises.unfavorited', { exercise: name }))
  }

  useEffect(() => {
    loadToday()
  }, [loadToday])

  useEffect(() => {
    loadPlan()
  }, [loadPlan])

  useEffect(() => {
    loadLastSession(exerciseTypeId)
  }, [exerciseTypeId, loadLastSession])

  // The exercise in the form, before its first set today: the set that turns out to be a record is
  // marked as it lands rather than a read later.
  useEffect(() => {
    loadPriorBests([exerciseTypeId])
  }, [exerciseTypeId, loadPriorBests])

  useEffect(() => {
    function reloadIfDayChanged() {
      if (document.visibilityState !== 'visible') return
      if (useWorkoutStore.getState().todayDate === todayISO()) return
      loadToday()
      loadPlan()
      loadLastSession(exerciseTypeId)
      loadPriorBests([exerciseTypeId])
    }

    document.addEventListener('visibilitychange', reloadIfDayChanged)
    return () => document.removeEventListener('visibilitychange', reloadIfDayChanged)
  }, [exerciseTypeId, loadToday, loadPlan, loadLastSession, loadPriorBests])

  /*
   * Having seeded the selection, drop the key — left in the URL it would start disagreeing with the
   * picker the moment the next selection is made. Only that key: a co-present `?settings` is the
   * drawer's, and wiping the whole query would close it. The focus is the other half of the arrival
   * and mirrors `selectFromPlan`, but a cross-route mount is not a user gesture, so iOS focuses the
   * field without raising the keyboard.
   */
  useEffect(() => {
    if (!requestedExerciseId) return
    setSearchParams(
      (current) => {
        const next = new URLSearchParams(current)
        next.delete('exercise')
        return next
      },
      { replace: true },
    )
    if (getExercise(requestedExerciseId)) weightInput.current?.focus()
    // `weightInput` is a ref from `useSetLogger` and never changes identity, but the rule can't
    // see that across the hook boundary — listing it is free and keeps the check on.
  }, [requestedExerciseId, setSearchParams, weightInput])

  /**
   * The plan's rows, which can carry targets. Fills from the **next unlogged set** rather than one
   * figure for the whole exercise, so a 12/10/8 pyramid hands you 12, then 10, then 8; `nextTarget`
   * holds the last prescribed set past the end, so a bonus set still arrives loaded. Only numbers
   * the routine actually prescribes are written — an absent one leaves whatever was in the box.
   */
  function selectFromPlan(nextId: string) {
    selectExercise(nextId)

    const target = planState.find((entry) => entry.exerciseTypeId === nextId)?.nextTarget
    if (target?.weight !== undefined) {
      setWeight(weightInputValue(target.weight, isBodyweightExercise(nextId), unit))
    }
    if (target?.reps !== undefined) setReps(String(target.reps))

    weightInput.current?.focus()
  }

  return (
    <main className="page" id="main">
      <LiveAnnouncer message={announcement} />

      <div className="page-head">
        <p className="page-eyebrow">{formatPlanDate(todayISO(), locale)}</p>
        <h1>{t('log.heading')}</h1>
      </div>

      <div className="page-columns">
        {/* The form and the record it writes into share a track: the stamp has to land under the
            button that fired it, which is the same reason the day route puts its form first. */}
        <div className="page-column">
          <section className="card">
            <h2>{t('log.title')}</h2>

            <form className="log-form" noValidate onSubmit={handleSubmit}>
              <div className="log-subject">
                <div className="log-field-head">
                  <label className="field-label" htmlFor="log-exercise">
                    {t('log.exercise')}
                  </label>
                  <div className="log-field-actions">
                    <button
                      type="button"
                      className="icon-button log-mark"
                      aria-label={t('exercises.favorite', { exercise: exerciseName(exerciseTypeId) })}
                      aria-pressed={favorites.has(exerciseTypeId)}
                      onClick={toggleCurrentFavorite}
                    >
                      <span className="log-mark-tape" />
                    </button>
                    {/* The dropdown is the fast path for a movement you can name; the library is the one
                        for a movement you have to recognise. */}
                    <Link className="log-browse" to={`/exercises?exercise=${encodeURIComponent(exerciseTypeId)}`}>
                      {t('log.browseAll')}
                      <ChevronRightIcon />
                    </Link>
                  </div>
                </div>

                <div className="exercise-field">
                  <ExerciseImage exerciseTypeId={exerciseTypeId} size="md" />
                  <select
                    id="log-exercise"
                    className="control exercise-select"
                    value={exerciseTypeId}
                    onChange={(event) => selectExercise(event.target.value)}
                  >
                    <ExerciseOptions />
                  </select>
                </div>

                {/* Two readings on one grid, so the figures of last time and of the best start at the
                    same x and can be compared without reading the labels twice. */}
                {((lastSessionSets.length > 0 && lastSessionDate) || toBeat) && (
                  <div className="log-readings">
                    {lastSessionSets.length > 0 && lastSessionDate && (
                      <div className="last-session">
                        <span className="last-session-label">
                          {t('log.lastTime', { date: formatShortDate(lastSessionDate, locale) })}
                        </span>
                        <ul className="last-session-sets">
                          {lastSessionSets.map((workoutSet) => (
                            <li key={workoutSet.id}>
                              {formatLoad(workoutSet.exerciseTypeId, workoutSet.weight, unit, bodyweightTerm)} ×{' '}
                              {workoutSet.reps}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {toBeat && (
                      <div className="last-session">
                        <span className="last-session-label">{t('log.best')}</span>
                        <ul className="last-session-sets">
                          {loadModel === 'bodyweight' ? (
                            <>
                              {toBeat.weight > 0 && (
                                <li>{formatLoad(exerciseTypeId, toBeat.weight, unit, t('load.bodyweightTerm'))}</li>
                              )}
                              <li>{t('session.repCount', { count: toBeat.repsAtHeaviest })}</li>
                            </>
                          ) : loadModel === 'assisted' ? (
                            <>
                              <li>{formatWeight(toBeat.lightest, unit)}</li>
                              <li>{t('session.repCount', { count: toBeat.repsAtLightest })}</li>
                            </>
                          ) : toBeat.weight === 0 ? (
                            <li>{t('session.repCount', { count: toBeat.unloadedReps })}</li>
                          ) : (
                            <>
                              <li>{formatWeight(toBeat.weight, unit)}</li>
                              {toBeat.e1rm > 0 && (
                                <li>
                                  {t('records.e1rmShort')} {formatWeight(toBeat.e1rm, unit)}
                                </li>
                              )}
                              {/* Follows the reps field: the bar at the rep count being typed. */}
                              {repMaxBar !== null && (
                                <li>
                                  {t('records.repMaxShort', { reps: typedReps })} {formatWeight(repMaxBar, unit)}
                                </li>
                              )}
                              {/* Unloaded reps are their own record once earlier days have one to beat. */}
                              {(priorBest?.unloadedReps ?? 0) > 0 && (
                                <li>
                                  {formatWeight(0, unit)} × {toBeat.unloadedReps}
                                </li>
                              )}
                            </>
                          )}
                        </ul>
                      </div>
                    )}
                  </div>
                )}
              </div>

              <div className="log-entry">
                <div className="log-form-row">
                  <label className="log-field">
                    <span className="field-label">{weightFieldTerm(t, isBodyweight)}</span>
                    <input
                      ref={weightInput}
                      className="readout log-field-input"
                      type="number"
                      inputMode="decimal"
                      min="0"
                      step={weightStep(unit)}
                      placeholder="—"
                      value={weight}
                      onChange={(event) => setWeight(event.target.value)}
                      aria-invalid={formError?.field === 'weight' || undefined}
                      aria-describedby={formError?.field === 'weight' ? 'log-error' : undefined}
                    />
                    <span className="log-field-unit">{unit}</span>
                  </label>

                  <label className="log-field">
                    <span className="field-label">{t('session.reps')}</span>
                    <input
                      className="readout log-field-input"
                      type="number"
                      inputMode="numeric"
                      min="1"
                      step="1"
                      placeholder="—"
                      value={reps}
                      onChange={(event) => setReps(event.target.value)}
                      aria-invalid={formError?.field === 'reps' || undefined}
                      aria-describedby={formError?.field === 'reps' ? 'log-error' : undefined}
                    />
                  </label>
                </div>

                {/* One slot: validation refuses the numbers, a write failure refuses to keep
                    them, and only one can be true at a time — the write is only attempted once
                    validation has passed. */}
                {(formError || writeError) && (
                  <p className="field-error" role="alert" id="log-error">
                    {/* The guard above proves one of the two is set. */}
                    {t(formError?.messageKey ?? (writeError as MessageKey))}
                  </p>
                )}

                <button type="submit" className="btn is-primary log-submit">
                  {t('log.addSet')}
                </button>

                <RestTimer onRestOver={() => announce(t('rest.announceOver'))} />
              </div>
            </form>
          </section>

          <section className="card" ref={sessionRef}>
            {/* Waits for the read: "0 sets" on a day that has six is a worse first frame than none. */}
            <h2>
              {t('log.todaysWorkout')}
              {todayLoaded && todaySets.length > 0 && (
                <span className="title-qualifier">· {t('session.setCount', { count: todaySets.length })}</span>
              )}
            </h2>

            {exerciseGroups.length === 0 ? (
              <div className="empty">
                <DumbbellIcon />
                {/* A session still being read and one that is genuinely empty want different sentences. */}
                <p>
                  {!todayLoaded
                    ? t('log.reading')
                    : todayFailed
                      ? t(READ_FAILED)
                      : t('log.empty')}
                </p>
              </div>
            ) : (
              <SessionSets
                exerciseGroups={exerciseGroups}
                onRemoveSet={handleRemoveSet}
                onEditSet={handleEditSet}
                onSelectExercise={selectAndFocus}
                highlightId={flashedSetId}
                completedExerciseIds={completedExerciseIds}
                priorBests={todayPriorBests}
              />
            )}
          </section>
        </div>

        {/* The day's checklist is the one thing you read rather than write, so on a rack it
            stands beside the log instead of under it — and on a phone it stays where it was. */}
        <div className="page-column">
          <div className="section-break">
            <TodayPlan
              routine={todayRoutine}
              routines={routines}
              loaded={planLoaded}
              failed={planFailed}
              progress={planState}
              activeExerciseId={exerciseTypeId}
              onSelect={selectFromPlan}
              onApply={(routineId) => assignRoutine(todayISO(), routineId)}
              onClear={() => unassignDate(todayISO())}
            />
          </div>
        </div>
      </div>
    </main>
  )
}

export default Home
