import {
  Barbell,
  Body,
  Floor,
  Ghost,
  Head,
  Highlight,
  Kettlebell,
  Rig,
  type ExerciseArt,
} from './primitives'

/*
 * Full body. These are movements, not positions, so the ghost is doing more work here than
 * anywhere else — a power clean and a thruster share a catch position and are told apart only by
 * where the bar came from and where it's going.
 */

export const FULL_BODY_ART: Record<string, ExerciseArt> = {
  // Caught at the shoulders, elbows driven high. The ghost is the pull from the floor.
  'power-clean': () => (
    <>
      <Floor />
      <Head cx={26} cy={15} r={4} />
      <Body d="M26 19V33" />
      <Body d="M26 33L22 44L21 56" />
      <Body d="M26 33L31 44L32 56" />
      <Body d="M27 21L34 19L30 24" />
      <Barbell x={30} y={23} half={15} />
      <Ghost d="M14 48H44" />
      <Ghost d="M27 21L28 40" />
      <Highlight d="M25 22L27 32" />
    </>
  ),

  'thruster': () => (
    <>
      <Floor />
      <Head cx={26} cy={16} r={4} />
      <Body d="M26 20L29 32" />
      <Body d="M29 32L37 38L34 56" />
      <Body d="M27 21L26 10" />
      <Barbell x={26} y={8} half={15} />
      <Ghost d="M12 24H40" />
      <Ghost d="M29 32L30 44L30 56" />
      <Highlight d="M30 33L36 37" />
    </>
  ),

  'burpee': () => (
    <>
      <Floor />
      <Head cx={14} cy={34} r={4} />
      <Body d="M18 37L32 43L46 51" />
      <Body d="M18 37L17 50" />
      <Body d="M17 50H25" />
      {/* The jump the rep ends on. A ghost head too, or the outline reads as a broken figure. */}
      <circle className="exercise-art-ghost" cx={34} cy={13} r={3.5} />
      <Ghost d="M34 17V30" />
      <Ghost d="M34 30L31 42L30 52" />
      <Ghost d="M34 30L38 42L39 52" />
      <Ghost d="M34 19L28 12" />
      <Ghost d="M34 19L40 12" />
      <Highlight d="M26 41L36 45" />
    </>
  ),

  'kettlebell-swing': () => (
    <>
      <Floor />
      <Head cx={22} cy={19} r={4} />
      <Body d="M24 23L34 30" />
      <Body d="M34 30L35 44L33 56" />
      <Body d="M25 25L40 22" />
      <Kettlebell x={45} y={21} r={4} />
      <Ghost d="M25 25L28 40" />
      <Ghost d="M30 44H36" />
      <Highlight d="M34 32L34 43" />
    </>
  ),

  // Half-kneeling with the bell locked out overhead — the position the lift is named for.
  'turkish-get-up': () => (
    <>
      <Floor />
      <Head cx={26} cy={24} r={4} />
      <Body d="M26 28V40" />
      <Body d="M26 40L36 46L38 56" />
      <Body d="M26 40L20 50H30" />
      <Body d="M27 29L30 14" />
      <Kettlebell x={31} y={10} r={4} />
      <Highlight d="M29 26L31 16" />
    </>
  ),

  'box-jump': () => (
    <>
      <Floor />
      <Rig>
        <Body d="M38 42H58" />
        <Body d="M38 42V56" />
        <Body d="M58 42V56" />
        <Body d="M38 56H58" />
      </Rig>
      <Head cx={24} cy={16} r={4} />
      <Body d="M24 20L27 32" />
      <Body d="M27 32L34 37L31 44" />
      <Body d="M25 21L18 15" />
      <Ghost d="M24 20L24 40V56" />
      <Highlight d="M28 33L34 37" />
    </>
  ),
}
