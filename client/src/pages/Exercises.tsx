import { useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import ExerciseImage from '../components/ExerciseImage'
import { ChevronRightIcon } from '../components/icons'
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
 * A favourite is *taped*, not starred: the mark is the same floor-tape stub that heads a placard's
 * rule, drawn full-bleed across the cell. A five-point star is rating iconography, which is the one
 * metaphor a bolted gym placard never carries — and the tape reads across the grid at a glance,
 * which a tone-step on an 18px glyph does not.
 *
 * The control is a sibling of the link, never a child: the whole card is an `<a>`, and interactive
 * content inside an anchor is neither valid nor operable. It sits at the card's foot, beside the
 * badge, because the top-right corner it used to occupy is where the apparatus is drawn — the rig
 * is what tells a lat pulldown from a straight-arm pulldown, and 21 of the 91 drawings put ink
 * under a 40px button there. `aria-pressed` carries the state, so the label stays one stable name.
 */
function ExerciseLibraryCard({ exercise, faded }: { exercise: ExerciseType; faded?: boolean }) {
  const t = useT()
  const exerciseName = useExerciseName()
  const favorites = useFavorites()
  const toggleFavorite = useFavoritesStore((state) => state.toggleFavorite)

  const name = exerciseName(exercise.id)
  const favorited = favorites.has(exercise.id)

  return (
    <li className="exercise-library-cell" data-favorite={favorited || undefined} data-faded={faded || undefined}>
      {/* The library selects and navigates; it never logs — which is what keeps
          `getOrCreateWorkoutForDate` down to a single caller. */}
      <Link className="exercise-library-card" to={`/?exercise=${encodeURIComponent(exercise.id)}`}>
        <ExerciseImage exerciseTypeId={exercise.id} size="lg" />
        <span className="exercise-library-name">{name}</span>
      </Link>
      <div className="exercise-library-foot">
        <span className="equipment-badge">{t(equipmentKey(exercise.equipment))}</span>
        <button
          type="button"
          className="icon-button exercise-library-mark"
          aria-label={t('exercises.favorite', { exercise: name })}
          aria-pressed={favorited}
          onClick={() => toggleFavorite(exercise.id)}
        >
          <span className="exercise-library-mark-tape" />
        </button>
      </div>
    </li>
  )
}

function Exercises() {
  const t = useT()
  const favorites = useFavorites()
  const favorited = favoriteExercises(favorites)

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

  /*
   * The drawer keeps showing what it held when it opened, so un-marking a card does not pull the
   * grid out from under the next tap — pruning a list is two taps in a row, and the second one
   * used to land on whichever exercise had slid into the gap. An un-marked card stays in place,
   * faded, until the drawer is closed and reopened; the control survives to announce itself
   * instead of unmounting mid-press. New marks still appear immediately.
   */
  const [heldFavorites, setHeldFavorites] = useState(favorites)
  const drawerFavorites = favoriteExercises(new Set([...heldFavorites, ...favorites]))

  function toggleFavorites(open: boolean) {
    setFavoritesOpen(open)
    if (open) setHeldFavorites(favorites)
  }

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
            {index === 0 && drawerFavorites.length > 0 && (
              <details
                className="placard exercise-library-group"
                open={favoritesOpen}
                onToggle={(event) => toggleFavorites(event.currentTarget.open)}
              >
                <summary className="exercise-library-summary">
                  <ChevronRightIcon size={16} />
                  <h2>{t('exercises.favorites')}</h2>
                  <span className="exercise-library-count">{favorited.length}</span>
                </summary>

                <ul className="exercise-library-grid">
                  {drawerFavorites.map((exercise) => (
                    <ExerciseLibraryCard
                      key={exercise.id}
                      exercise={exercise}
                      faded={!favorites.has(exercise.id)}
                    />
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
