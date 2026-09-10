import { getExerciseArt, getExerciseArtImage } from '../lib/exerciseCatalog'
import './ExerciseImage.css'

interface ExerciseImageProps {
  exerciseTypeId: string
  size?: 'sm' | 'md' | 'lg'
}

function ExerciseImage({ exerciseTypeId, size = 'sm' }: ExerciseImageProps) {
  const image = getExerciseArtImage(exerciseTypeId)

  // The illustrations are build-time assets, never user input, and inlining is the point —
  // an `<img>` could not see the theme tokens the drawings are coloured with.
  if (image) {
    return (
      <span
        className={`exercise-art is-${size}`}
        aria-hidden="true"
        dangerouslySetInnerHTML={{ __html: image }}
      />
    )
  }

  // Called, not rendered as `<Art />` — an art entry is a plain function returning SVG nodes, and
  // rendering it as a component creates a new component type on every render.
  const art = getExerciseArt(exerciseTypeId)

  return (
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
