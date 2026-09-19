import { Link } from 'react-router'
import { equipmentLabel, exerciseName } from '../lib/exerciseCatalog'
import { planDoneCount, type PlanExerciseProgress } from '../lib/planProgress'
import { countLabel } from '../lib/plural'
import { READ_FAILED } from '../lib/storageError'
import type { Routine } from '../types/workout'
import ExerciseImage from './ExerciseImage'
import { CheckIcon, XIcon } from './icons'
import './TodayPlan.css'

interface TodayPlanProps {
  routine: Routine | null
  routines: Routine[]
  /** False until `planStore` has read. Without it this placard tells a user with six routines
   *  that they have none, on every resume — see `workoutStore.todayLoaded`. */
  loaded: boolean
  /** The plan read was refused. Distinct from `!loaded`, which is still in progress. */
  failed: boolean
  /** One entry per routine exercise, in routine order — see `lib/planProgress.ts`. */
  progress: PlanExerciseProgress[]
  onSelect: (exerciseTypeId: string) => void
  onApply: (routineId: string) => void
  onClear: () => void
}

function TodayPlan({ routine, routines, loaded, failed, progress, onSelect, onApply, onClear }: TodayPlanProps) {
  if (!routine) {
    return (
      <section className="placard today-plan">
        {/* Titled like its populated form, so the page keeps three named blocks either way. */}
        <h2>Today&apos;s plan</h2>
        {!loaded ? (
          <p className="today-plan-prompt">Reading today&apos;s plan…</p>
        ) : failed ? (
          <p className="today-plan-prompt">{READ_FAILED}</p>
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
          <XIcon />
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
                    ? countLabel(entry.logged, 'set')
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
