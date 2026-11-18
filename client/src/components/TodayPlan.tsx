import { Link } from 'react-router'
import { equipmentKeyFor } from '../lib/exerciseCatalog'
import { splitLink } from '../lib/i18n'
import { planDoneCount, type PlanExerciseProgress } from '../lib/planProgress'
import { READ_FAILED } from '../lib/storageError'
import { useExerciseName, useT } from '../store/localeStore'
import type { Routine } from '../types/workout'
import ExerciseImage from './ExerciseImage'
import { CheckIcon, XIcon } from './icons'
import './TodayPlan.css'

interface TodayPlanProps {
  routine: Routine | null
  routines: Routine[]
  /** False until `planStore` has read. Without it this card tells a user with six routines
   *  that they have none, on every resume — see `workoutStore.todayLoaded`. */
  loaded: boolean
  /** The plan read was refused. Distinct from `!loaded`, which is still in progress. */
  failed: boolean
  /** One entry per routine exercise, in routine order — see `lib/planProgress.ts`. */
  progress: PlanExerciseProgress[]
  /* The exercise loaded in the log form, so the checklist shows which step the form is on. */
  activeExerciseId: string
  onSelect: (exerciseTypeId: string) => void
  onApply: (routineId: string) => void
  onClear: () => void
}

function TodayPlan({
  routine,
  routines,
  loaded,
  failed,
  progress,
  activeExerciseId,
  onSelect,
  onApply,
  onClear,
}: TodayPlanProps) {
  const t = useT()
  const exerciseName = useExerciseName()

  if (!routine) {
    const noPlan = splitLink(t, 'today.noPlan')
    return (
      <section className="card today-plan">
        {/* Titled like its populated form, so the page keeps three named blocks either way. */}
        <h2>{t('today.planTitle')}</h2>
        {!loaded ? (
          <p className="today-plan-prompt">{t('today.reading')}</p>
        ) : failed ? (
          <p className="today-plan-prompt">{t(READ_FAILED)}</p>
        ) : routines.length === 0 ? (
          <p className="today-plan-prompt">
            {noPlan.before}
            <Link to="/plan">{t('today.noPlanLink')}</Link>
            {noPlan.after}
          </p>
        ) : (
          <label className="today-plan-start">
            {t('today.startFrom')}
            <select
              className="control exercise-select"
              value=""
              onChange={(event) => {
                if (event.target.value) onApply(event.target.value)
              }}
            >
              <option value="" disabled>
                {t('today.chooseRoutine')}
              </option>
              {routines.map((entry) => (
                <option key={entry.id} value={entry.id}>
                  {entry.name}
                </option>
              ))}
            </select>
          </label>
        )}
      </section>
    )
  }

  const doneCount = planDoneCount(progress)
  const noExercises = splitLink(t, 'today.noExercises')

  return (
    <section className="card today-plan">
      <div className="card-header today-plan-header">
        <h2>
          {t('today.planTitle')} <span className="title-qualifier">· {routine.name}</span>
        </h2>
        <button type="button" className="icon-button" onClick={onClear} aria-label={t('today.clearPlan')}>
          <XIcon />
        </button>
      </div>

      {routine.exercises.length === 0 ? (
        <p className="today-plan-prompt">
          {noExercises.before}
          <Link to={`/plan/routines/${routine.id}`}>{t('today.noExercisesLink')}</Link>
          {noExercises.after}
        </p>
      ) : (
        <>
          <p className="today-plan-progress">
            {t('today.progress', { done: doneCount, total: routine.exercises.length })}
          </p>
          <div className="today-plan-segments" aria-hidden="true">
            {progress.map((entry) => (
              <span
                key={entry.exerciseTypeId}
                className={entry.done ? 'is-done' : entry.exerciseTypeId === activeExerciseId ? 'is-active' : undefined}
              />
            ))}
          </div>

          <ul className="today-plan-list">
            {progress.map((entry) => {
              const equipment = equipmentKeyFor(entry.exerciseTypeId)
              /*
               * "2 of 4" only where the routine actually prescribes a count. Without one there is
               * nothing to be 2 of, and inventing a denominator would turn an unprescribed
               * exercise into one you are behind on.
               */
              const tally =
                entry.targetSets !== null
                  ? t('today.tally', { logged: entry.logged, target: entry.targetSets })
                  : entry.logged > 0
                    ? t('session.setCount', { count: entry.logged })
                    : null
              const active = entry.exerciseTypeId === activeExerciseId
              return (
                <li key={entry.exerciseTypeId}>
                  {/* Done rows stay tappable — adding another set to a finished exercise is normal. */}
                  <button
                    type="button"
                    className={`today-plan-row${entry.done ? ' is-done' : ''}${active ? ' is-active' : ''}`}
                    aria-current={active ? 'step' : undefined}
                    onClick={() => onSelect(entry.exerciseTypeId)}
                  >
                    <span className="today-plan-check" aria-hidden="true">
                      {entry.done && <CheckIcon />}
                    </span>
                    <ExerciseImage exerciseTypeId={entry.exerciseTypeId} />
                    <span className="today-plan-exercise">
                      {exerciseName(entry.exerciseTypeId)}
                      {equipment && <span className="equipment-badge">{t(equipment)}</span>}
                    </span>
                    {tally && <span className="today-plan-tally tabular">{tally}</span>}
                  </button>
                </li>
              )
            })}
          </ul>
        </>
      )}
    </section>
  )
}

export default TodayPlan
