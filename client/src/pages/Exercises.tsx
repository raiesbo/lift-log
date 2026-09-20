import { useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import ExerciseImage from '../components/ExerciseImage'
import { ChevronRightIcon } from '../components/icons'
import { EXERCISE_CATALOG } from '../data/exercises'
import { equipmentKey, getExercise, groupExercisesByMuscle, muscleKey } from '../lib/exerciseCatalog'
import type { MuscleGroup } from '../types/workout'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import { useExerciseName, useT } from '../store/localeStore'
import './Exercises.css'

const CATALOG_GROUPS = [...groupExercisesByMuscle().entries()]

/*
 * Where the two desktop tracks divide. Split on the number of *movements* rather than on the
 * number of groups: the groups are one line each until you open one, and once one is open its
 * exercises are the whole height of the track. Legs alone is a fifth of the catalog.
 */
const CATALOG_TRACKS = (() => {
  const half = EXERCISE_CATALOG.length / 2
  let running = 0
  const cut = CATALOG_GROUPS.findIndex(([, exercises]) => (running += exercises.length) >= half)
  return [CATALOG_GROUPS.slice(0, cut + 1), CATALOG_GROUPS.slice(cut + 1)]
})()

function Exercises() {
  const t = useT()
  const exerciseName = useExerciseName()

  useDocumentTitle(t('route.exercises'))

  const [searchParams] = useSearchParams()

  /*
   * `?exercise` names what the Log page is currently loaded with, so the page opens on the shelf
   * you were already standing at rather than on seven shut drawers. It seeds the open set and is
   * not read again: from here on the drawers are yours to open and close.
   */
  const [openGroups, setOpenGroups] = useState<Set<MuscleGroup>>(() => {
    const group = getExercise(searchParams.get('exercise') ?? '')?.muscleGroup
    return new Set(group ? [group] : [])
  })

  /*
   * A shut `<details>` still holds its children in the DOM, and every card here inlines a drawing
   * — so rendering all seven groups up front built ~1,700 SVG nodes to show seven closed rows.
   * Grids are built on the first open and kept from then on: opening costs one group, reopening
   * costs nothing, and the group the arrival seeds is mounted before the first paint.
   */
  const [builtGroups, setBuiltGroups] = useState<Set<MuscleGroup>>(openGroups)

  function toggleGroup(group: MuscleGroup, open: boolean) {
    setOpenGroups((current) => {
      const next = new Set(current)
      if (open) next.add(group)
      else next.delete(group)
      return next
    })
    if (open) setBuiltGroups((current) => (current.has(group) ? current : new Set(current).add(group)))
  }

  return (
    <main className="page" id="main">
      <header className="page-head">
        <h1>{t('exercises.title')}</h1>
        <p>{t('exercises.intro', { count: EXERCISE_CATALOG.length })}</p>
      </header>

      <div className="page-columns exercise-library-columns">
        {CATALOG_TRACKS.map((track, index) => (
          <div className="page-column" key={index}>
            {track.map(([group, exercises]) => (
              <details
                key={group}
                className="placard exercise-library-group"
                open={openGroups.has(group)}
                onToggle={(event) => toggleGroup(group, event.currentTarget.open)}
              >
                <summary className="exercise-library-summary">
                  <ChevronRightIcon size={16} />
                  <h2>{t(muscleKey(group))}</h2>
                  <span className="exercise-library-count">{exercises.length}</span>
                </summary>

                {/* The library selects and navigates; it never logs — which is what keeps
                    `getOrCreateWorkoutForDate` down to a single caller. */}
                {builtGroups.has(group) && (
                  <ul className="exercise-library-grid">
                    {exercises.map((exercise) => (
                      <li key={exercise.id}>
                        <Link className="exercise-library-card" to={`/?exercise=${encodeURIComponent(exercise.id)}`}>
                          <ExerciseImage exerciseTypeId={exercise.id} size="lg" />
                          <span className="exercise-library-name">{exerciseName(exercise.id)}</span>
                          <span className="equipment-badge">{t(equipmentKey(exercise.equipment))}</span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </details>
            ))}
          </div>
        ))}
      </div>

    </main>
  )
}

export default Exercises
