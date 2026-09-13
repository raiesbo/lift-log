import { Link } from 'react-router'
import { equipmentLabel, exerciseName } from '../lib/exerciseCatalog'
import { planDoneCount, type PlanExerciseProgress } from '../lib/planProgress'
import type { Routine } from '../types/workout'
import ExerciseImage from './ExerciseImage'
import './TodayPlan.css'

function CheckIcon() {
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M20 6L9 17l-5-5" />
    </svg>
  )
}

function RemoveIcon() {
  return (
    <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round">
      <path d="M6 6l12 12M18 6L6 18" />
    </svg>
  )
}

interface TodayPlanProps {
  routine: Routine | null
  routines: Routine[]
  /** False until `planStore` has read. Without it this placard tells a user with six routines
   *  that they have none, on every resume — see `workoutStore.todayLoaded`. */
  loaded: boolean
  /** One entry per routine exercise, in routine order — see `lib/planProgress.ts`. */
  progress: PlanExerciseProgress[]
  onSelect: (exerciseTypeId: string) => void
  onApply: (routineId: string) => void
  onClear: () => void
}

function TodayPlan({ routine, routines, loaded, progress, onSelect, onApply, onClear }: TodayPlanProps) {
  if (!routine) {
    return (
      <section className="placard today-plan">
        {/* Titled like its populated form, so the page keeps three named blocks either way. */}
        <h2>Today&apos;s plan</h2>
        {!loaded ? (
          <p className="today-plan-prompt">Reading today&apos;s plan…</p>
        ) : routines.length === 0 ? (
          <p className="today-plan-prompt">
            No plan for today. <Link to="/plan">Build a routine</Link> and you can start from it here.
          </p>
        ) : (
          <label className="today-plan-start">
            Start from a routine
            <select
              className="control exercise-select"
              value=""
              onChange={(event) => {
                if (event.target.value) onApply(event.target.value)
              }}
            >
              <option value="" disabled>
                Choose a routine…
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

  return (
    <section className="placard today-plan">
      <div className="placard-strip today-plan-header">
        <h2>
          Today&apos;s plan <span className="title-qualifier">· {routine.name}</span>
        </h2>
        <button type="button" className="icon-button" onClick={onClear} aria-label="Clear today's plan">
          <RemoveIcon />
        </button>
      </div>

      {routine.exercises.length === 0 ? (
        <p className="today-plan-prompt">
          This routine has no exercises yet. <Link to={`/plan/routines/${routine.id}`}>Add some</Link>.
        </p>
      ) : (
        <>
          <p className="today-plan-progress">
            {doneCount} of {routine.exercises.length} done
          </p>

          <ul className="today-plan-list">
            {progress.map((entry) => {
              const equipment = equipmentLabel(entry.exerciseTypeId)
              /*
               * "2 of 4" only where the routine actually prescribes a count. Without one there is
               * nothing to be 2 of, and inventing a denominator would turn an unprescribed
               * exercise into one you are behind on.
               */
              const tally =
                entry.targetSets !== null
                  ? `${entry.logged} of ${entry.targetSets} sets`
                  : entry.logged > 0
                    ? `${entry.logged} ${entry.logged === 1 ? 'set' : 'sets'}`
                    : null
              return (
                <li key={entry.exerciseTypeId}>
                  {/* Done rows stay tappable — adding another set to a finished exercise is normal. */}
                  <button
                    type="button"
                    className={`today-plan-row${entry.done ? ' is-done' : ''}`}
                    onClick={() => onSelect(entry.exerciseTypeId)}
                  >
                    <span className="today-plan-check" aria-hidden="true">
                      {entry.done && <CheckIcon />}
                    </span>
                    <ExerciseImage exerciseTypeId={entry.exerciseTypeId} />
                    <span className="today-plan-exercise">
                      {exerciseName(entry.exerciseTypeId)}
                      {equipment && <span className="equipment-badge">{equipment}</span>}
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
