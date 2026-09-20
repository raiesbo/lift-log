import { useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import ExerciseImage from '../components/ExerciseImage'
import { ChevronRightIcon, StarIcon } from '../components/icons'
import { EXERCISE_CATALOG } from '../data/exercises'
import { equipmentKey, favoriteExercises, getExercise, groupExercisesByMuscle, muscleKey } from '../lib/exerciseCatalog'
import type { ExerciseType, MuscleGroup } from '../types/workout'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import { useFavorites, useFavoritesStore } from '../store/favoritesStore'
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

/*
 * The star is a sibling of the link, not a child of it: the whole card is an `<a>`, and interactive
 * content inside an anchor is neither valid nor operable. It sits at rest rather than on hover —
 * hover does not exist on the device this app is used on — and carries `aria-pressed` with one
 * stable label, so the state is spoken by the control instead of by a name that swaps under you.
 */
function ExerciseLibraryCard({ exercise }: { exercise: ExerciseType }) {
  const t = useT()
  const exerciseName = useExerciseName()
  const favorites = useFavorites()
  const toggleFavorite = useFavoritesStore((state) => state.toggleFavorite)

  const name = exerciseName(exercise.id)
  const favorited = favorites.has(exercise.id)

  return (
    <li>
      {/* The library selects and navigates; it never logs — which is what keeps
          `getOrCreateWorkoutForDate` down to a single caller. */}
      <Link className="exercise-library-card" to={`/?exercise=${encodeURIComponent(exercise.id)}`}>
        <ExerciseImage exerciseTypeId={exercise.id} size="lg" />
        <span className="exercise-library-name">{name}</span>
        <span className="equipment-badge">{t(equipmentKey(exercise.equipment))}</span>
      </Link>
      <button
        type="button"
        className="icon-button exercise-library-star"
        aria-label={t('exercises.favorite', { exercise: name })}
        aria-pressed={favorited}
        onClick={() => toggleFavorite(exercise.id)}
      >
        <StarIcon filled={favorited} />
      </button>
    </li>
  )
}

function Exercises() {
  const t = useT()
  const favorited = favoriteExercises(useFavorites())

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

  /* Open by default — it is the shortcut, so reaching it must not cost a tap — but a drawer like
   * the groups it sits above, because a long favorites list is otherwise a wall between you and
   * them. Not built lazily like a group: the list is short and it is the first thing you came for. */
  const [favoritesOpen, setFavoritesOpen] = useState(true)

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
            {/* First in track 1, so it is also first in the DOM — `.page-column` is `display:
                contents` below `wide`, and that order is the order a phone reads the page in. */}
            {index === 0 && favorited.length > 0 && (
              <details
                className="placard exercise-library-group"
                open={favoritesOpen}
                onToggle={(event) => setFavoritesOpen(event.currentTarget.open)}
              >
                <summary className="exercise-library-summary">
                  <ChevronRightIcon size={16} />
                  <h2>{t('exercises.favorites')}</h2>
                  <span className="exercise-library-count">{favorited.length}</span>
                </summary>

                <ul className="exercise-library-grid">
                  {favorited.map((exercise) => (
                    <ExerciseLibraryCard key={exercise.id} exercise={exercise} />
                  ))}
                </ul>
              </details>
            )}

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

                {builtGroups.has(group) && (
                  <ul className="exercise-library-grid">
                    {exercises.map((exercise) => (
                      <ExerciseLibraryCard key={exercise.id} exercise={exercise} />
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
