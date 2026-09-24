import { useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import CustomExercises from '../components/CustomExercises'
import ExerciseImage from '../components/ExerciseImage'
import { ChevronRightIcon } from '../components/icons'
import { equipmentKey, favoriteExercises, getExercise, groupExercisesByMuscle, muscleKey } from '../lib/exerciseCatalog'
import type { ExerciseType, MuscleGroup } from '../types/workout'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import { useAllExercises } from '../store/customExerciseStore'
import { useFavorites, useFavoritesStore } from '../store/favoritesStore'
import { useExerciseName, useT } from '../store/localeStore'
import './Exercises.css'

/*
 * Where the two desktop tracks divide. Split on the number of *movements* rather than on the
 * number of groups: the groups are one line each until you open one, and once one is open its
 * exercises are the whole height of the track. Legs alone is a fifth of the catalog.
 */
function splitIntoTracks(exercises: readonly ExerciseType[]) {
  const groups = [...groupExercisesByMuscle(exercises).entries()]
  const half = exercises.length / 2
  let running = 0
  const cut = groups.findIndex(([, group]) => (running += group.length) >= half)
  return [groups.slice(0, cut + 1), groups.slice(cut + 1)]
}

/*
 * The mark is a sibling of the link, never a child: the whole card is an `<a>`, and interactive
 * content inside an anchor is neither valid nor operable. It sits at the card's foot because the
 * top-right corner it used to occupy is where the apparatus is drawn — 21 of the 91 drawings put
 * ink under a 40px button there, including exactly the pairs the drawings exist to tell apart.
 *
 * Subscribed to its own membership rather than to the whole set, so marking one exercise
 * re-renders one card instead of every mounted one.
 */
function ExerciseLibraryCard({ exercise, faded }: { exercise: ExerciseType; faded?: boolean }) {
  const t = useT()
  const exerciseName = useExerciseName()
  const favorited = useFavoritesStore((state) => state.favorites.has(exercise.id))
  const toggleFavorite = useFavoritesStore((state) => state.toggleFavorite)

  const name = exerciseName(exercise.id)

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
  const exercises = useAllExercises()
  const tracks = useMemo(() => splitIntoTracks(exercises), [exercises])

  useDocumentTitle(t('route.exercises'))

  const [searchParams] = useSearchParams()

  /* `?exercise` names what the Log page is loaded with, so the page opens on the shelf you were
   * already standing at. It seeds the open set and is not read again. */
  const [openGroups, setOpenGroups] = useState<Set<MuscleGroup>>(() => {
    const group = getExercise(searchParams.get('exercise') ?? '')?.muscleGroup
    return new Set(group ? [group] : [])
  })

  /*
   * A shut `<details>` still holds its children in the DOM, and every card here inlines a drawing
   * — so rendering all seven groups up front built ~1,700 SVG nodes to show seven closed rows.
   * Grids are built on the first open and kept from then on.
   */
  const [builtGroups, setBuiltGroups] = useState<Set<MuscleGroup>>(openGroups)

  /* Shut like the groups it sits above: the page opens on its own head and one row per shelf,
   * rather than on a grid of whatever this device happens to have marked. The shortcut that has to
   * cost nothing is the Favorites optgroup in every picker; this is the library's copy of it. */
  const [favoritesOpen, setFavoritesOpen] = useState(false)

  /* Shut, so it gets the groups' lazy build too — a closed `<details>` still holds its children,
   * and every card here inlines a drawing. */
  const [favoritesBuilt, setFavoritesBuilt] = useState(false)

  /*
   * The drawer keeps showing what it held when it opened, so un-marking a card does not pull the
   * grid out from under the next tap — pruning a list is two taps in a row, and the second one
   * used to land on whichever exercise had slid into the gap.
   */
  const [heldFavorites, setHeldFavorites] = useState(favorites)
  const drawerFavorites = favoriteExercises(new Set([...heldFavorites, ...favorites]))

  function toggleFavorites(open: boolean) {
    setFavoritesOpen(open)
    if (open) setFavoritesBuilt(true)
    // Both edges release the hold: an emptied drawer then goes with the gesture that closed it,
    // rather than unmounting under the tap that reopens it.
    setHeldFavorites(favorites)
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
        <p>{t('exercises.intro', { count: exercises.length })}</p>
      </header>

      <div className="page-columns exercise-library-columns">
        {tracks.map((track, index) => (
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

                {favoritesBuilt && (
                  <ul className="exercise-library-grid">
                    {drawerFavorites.map((exercise) => (
                      <ExerciseLibraryCard
                        key={exercise.id}
                        exercise={exercise}
                        faded={!favorites.has(exercise.id)}
                      />
                    ))}
                  </ul>
                )}
              </details>
            )}

            {/* After Favorites and before the shelves: the lifter's own sit between their
                shortcuts and the catalog, which is also where they are made. */}
            {index === 0 && <CustomExercises />}

            {track.map(([group, groupExercises]) => (
              <details
                key={group}
                className="placard exercise-library-group"
                open={openGroups.has(group)}
                onToggle={(event) => toggleGroup(group, event.currentTarget.open)}
              >
                <summary className="exercise-library-summary">
                  <ChevronRightIcon size={16} />
                  <h2>{t(muscleKey(group))}</h2>
                  <span className="exercise-library-count">{groupExercises.length}</span>
                </summary>

                {builtGroups.has(group) && (
                  <ul className="exercise-library-grid">
                    {groupExercises.map((exercise) => (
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
