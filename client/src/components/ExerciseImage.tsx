import { getExerciseArt } from '../lib/exerciseCatalog'
import './ExerciseImage.css'

interface ExerciseImageProps {
  exerciseTypeId: string
  /**
   * `sm` is a list-row thumbnail, `md` sits inline beside the picker at the select's own height,
   * and `lg` is the library card — sized by its container rather than by a fixed width, so no
   * literal dimension is needed here.
   */
  size?: 'sm' | 'md' | 'lg'
}

function ExerciseImage({ exerciseTypeId, size = 'sm' }: ExerciseImageProps) {
  // Called, not rendered as `<Art />`. An art entry is a plain function returning SVG nodes, not a
  // component — rendering it as one would create a new component type on every render.
  const art = getExerciseArt(exerciseTypeId)

  return (
    /*
     * Always decorative. Every place these appear, the exercise name is rendered right next to the
     * drawing — beside the picker it's the select's own value — so labelling the image as well
     * would just make a screen reader say the name twice.
     */
    <svg
      className={`exercise-art is-${size}`}
      viewBox="0 0 64 64"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {art()}
    </svg>
  )
}

export default ExerciseImage
