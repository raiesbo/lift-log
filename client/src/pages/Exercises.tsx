import ExerciseImage from '../components/ExerciseImage'
import { EXERCISE_CATALOG } from '../data/exercises'
import { EQUIPMENT_LABELS, groupExercisesByMuscle, MUSCLE_GROUP_LABELS } from '../lib/exerciseCatalog'
import './Exercises.css'

/*
 * The catalog is a static module-level array, so the grouping is computed once here rather than
 * re-memoised on every render — same reasoning as `ExerciseOptions`.
 */
const CATALOG_GROUPS = [...groupExercisesByMuscle().entries()]

/*
 * The reference library: every exercise at a size where the drawing is actually readable. This is
 * the one place the pictures are the subject rather than a confirmation, which is why they get a
 * full card here and stay small everywhere else.
 *
 * Deliberately read-only — there's no "log this" action on a card. Logging happens on the Log page
 * against today's workout, and a second entry point into that would be a second way to create a
 * `Workout` row (see "Data model" in CLAUDE.md, `getOrCreateWorkoutForDate`).
 */
function Exercises() {
  return (
    <main className="exercise-library">
      <header className="exercise-library-header">
        <h1>Exercises</h1>
        <p>{EXERCISE_CATALOG.length} movements you can log, grouped by what they train.</p>
      </header>

      {CATALOG_GROUPS.map(([group, exercises]) => (
        <section key={group} className="card exercise-library-group">
          <h2>
            {MUSCLE_GROUP_LABELS[group]}
            <span className="exercise-library-count">{exercises.length}</span>
          </h2>

          <ul className="exercise-library-grid">
            {exercises.map((exercise) => (
              <li key={exercise.id}>
                <ExerciseImage exerciseTypeId={exercise.id} size="lg" />
                <span className="exercise-library-name">{exercise.name}</span>
                <span className="equipment-badge">{EQUIPMENT_LABELS[exercise.equipment]}</span>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </main>
  )
}

export default Exercises
