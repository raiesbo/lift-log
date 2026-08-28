/**
 * The routines every database starts with. `seedStarterRoutines` in `db.ts` writes these once per
 * database and nothing reads them afterwards — from the app's point of view they're ordinary
 * routines the moment they land, with no template-ness to explain in the UI.
 *
 * A template's `id` becomes the routine's primary key, which is what lets the seed skip ones a
 * database already has without a provenance field on every routine. So ids are stable and
 * human-readable, and a later build must *add* entries rather than renumber them.
 *
 * Every `exerciseTypeId` must exist in `EXERCISE_CATALOG` and appear at most once per template —
 * the same one-entry-per-exercise rule a `Routine` has (see client/CLAUDE.md, "Planning").
 */
export interface RoutineTemplate {
  id: string
  name: string
  exerciseTypeIds: string[]
}

export const ROUTINE_TEMPLATES: RoutineTemplate[] = [
  {
    id: 'full-body',
    name: 'Full Body',
    exerciseTypeIds: [
      'squat',
      'bench-press',
      'barbell-row',
      'overhead-press',
      'romanian-deadlift',
      'dumbbell-curl',
      'tricep-pushdown',
      'plank',
    ],
  },
  {
    id: 'chest-triceps',
    name: 'Chest & Triceps',
    exerciseTypeIds: [
      'bench-press',
      'incline-dumbbell-press',
      'chest-press-machine',
      'pec-deck',
      'cable-crossover',
      'tricep-pushdown',
      'skull-crusher',
    ],
  },
  {
    id: 'back-biceps',
    name: 'Back & Biceps',
    exerciseTypeIds: [
      'pull-up',
      'barbell-row',
      'lat-pulldown',
      'seated-cable-row',
      'face-pull',
      'barbell-curl',
      'hammer-curl',
    ],
  },
  {
    id: 'legs-glutes',
    name: 'Legs & Glutes',
    exerciseTypeIds: [
      'squat',
      'leg-press',
      'romanian-deadlift',
      'leg-extension',
      'seated-leg-curl',
      'hip-thrust',
      'calf-raise',
    ],
  },
  {
    id: 'shoulders-arms',
    name: 'Shoulders & Arms',
    exerciseTypeIds: [
      'overhead-press',
      'lateral-raise',
      'reverse-pec-deck',
      'shrug',
      'dumbbell-curl',
      'rope-hammer-curl',
      'overhead-tricep-extension',
    ],
  },
  {
    id: 'core',
    name: 'Core',
    exerciseTypeIds: [
      'hanging-leg-raise',
      'cable-crunch',
      'ab-crunch-machine',
      'russian-twist',
      'ab-wheel-rollout',
      'plank',
    ],
  },
]
