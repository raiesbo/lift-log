import {
  Barbell,
  Body,
  Dumbbell,
  FlatBench,
  Floor,
  Ghost,
  Head,
  Highlight,
  Pulley,
  Rig,
  type ExerciseArt,
} from './primitives'

/*
 * Legs — the biggest group, and the one with the most near-identical machine names.
 *
 * The three knee machines are the sharpest test of whether this feature works at all, so they're
 * drawn to differ on two axes at once, not one:
 *   lying leg curl   — face down, shin folds UP
 *   seated leg curl  — sat upright, shin folds DOWN and back
 *   leg extension    — sat upright, shin swings UP and forward
 * The roller against the ankle is drawn in all three, in the place it actually sits.
 */

export const LEGS_ART: Record<string, ExerciseArt> = {
  'squat': () => (
    <>
      <Floor />
      <Head cx={26} cy={14} r={4} />
      <Body d="M27 19L32 33" />
      <Body d="M32 33L40 39L36 56" />
      <Body d="M28 21L24 27" />
      <Barbell x={28} y={20} half={16} />
      <Ghost d="M27 19L28 34L28 56" />
      <Highlight d="M33 34L39 38" />
    </>
  ),

  'front-squat': () => (
    <>
      <Floor />
      <Head cx={26} cy={14} r={4} />
      <Body d="M26 19L29 33" />
      <Body d="M29 33L38 39L35 56" />
      <Body d="M27 22L31 24" />
      <Barbell x={32} y={23} half={15} />
      <Ghost d="M26 19L27 34L27 56" />
      <Highlight d="M31 34L37 38" />
    </>
  ),

  'smith-machine-squat': () => (
    <>
      <Floor />
      <Body d="M12 6V56" />
      <Body d="M44 6V56" />
      <Head cx={26} cy={14} r={4} />
      <Body d="M27 19L32 33" />
      <Body d="M32 33L40 39L36 56" />
      <Barbell x={28} y={20} half={16} plate={4} />
      <Highlight d="M33 34L39 38" />
    </>
  ),

  // Angled sled: back pad raked the other way from a bench, feet high on a platform.
  'hack-squat': () => (
    <>
      <Floor />
      <Rig>
        <Body d="M12 50L38 18" />
        <Body d="M12 50H24" />
        <Body d="M34 44H52" />
        <Body d="M44 44V54" />
      </Rig>
      <Head cx={38} cy={15} r={4} />
      <Body d="M34 20L23 34" />
      <Body d="M23 34L34 42L44 44" />
      <Ghost d="M23 34L38 32L46 44" />
      <Highlight d="M25 35L33 41" />
    </>
  ),

  'leg-press': () => (
    <>
      <Floor />
      <Rig>
        <Body d="M6 46L22 32" />
        <Body d="M6 46H18" />
        <Body d="M40 18L54 32" />
        <Body d="M44 14L58 28" />
      </Rig>
      <Head cx={11} cy={29} r={4} />
      <Body d="M15 32L25 40" />
      <Body d="M25 40L35 30L45 25" />
      <Ghost d="M25 40L33 26L39 19" />
      <Highlight d="M27 38L34 31" />
    </>
  ),

  'romanian-deadlift': () => (
    <>
      <Floor />
      <Head cx={22} cy={20} r={4} />
      <Body d="M24 24L36 30" />
      <Body d="M36 30L36 44L34 56" />
      <Body d="M26 26V38" />
      <Barbell x={26} y={40} half={15} plate={5} />
      <Ghost d="M12 22H40" />
      <Highlight d="M36 32L35 43" />
    </>
  ),

  'leg-curl': () => (
    <>
      <FlatBench x={10} y={42} w={30} />
      <Head cx={14} cy={36} r={4} />
      <Body d="M18 36H34" />
      <Body d="M34 36H42" />
      <Body d="M42 36L45 26" />
      <Rig>
        <circle cx={46} cy={24} r={3} />
        <Body d="M50 24V44" />
      </Rig>
      <Ghost d="M42 36L52 38" />
      <Highlight d="M35 33H41" />
    </>
  ),

  'seated-leg-curl': () => (
    <>
      <Floor />
      <Rig>
        <Body d="M12 16V40" />
        <Body d="M12 40H26" />
        <Body d="M14 40V56" />
        <Body d="M30 30H40" />
        <Body d="M38 48V56" />
      </Rig>
      <Head cx={17} cy={20} r={4} />
      <Body d="M17 24V36" />
      <Body d="M17 36H32" />
      <Body d="M32 36L35 48" />
      <Rig>
        <circle cx={36} cy={50} r={3} />
      </Rig>
      <Ghost d="M32 36L44 38" />
      <Highlight d="M20 39H30" />
    </>
  ),

  'leg-extension': () => (
    <>
      <Floor />
      <Rig>
        <Body d="M12 16V40" />
        <Body d="M12 40H26" />
        <Body d="M14 40V56" />
        <Body d="M44 28V50" />
      </Rig>
      <Head cx={17} cy={20} r={4} />
      <Body d="M17 24V36" />
      <Body d="M17 36H32" />
      <Body d="M32 36L42 30" />
      <Rig>
        <circle cx={44} cy={29} r={3} />
      </Rig>
      <Ghost d="M32 36L35 48" />
      <Highlight d="M20 33H30" />
    </>
  ),

  'walking-lunge': () => (
    <>
      <Floor />
      <Head cx={26} cy={13} r={4} />
      <Body d="M26 17V31" />
      <Body d="M26 31L38 40L36 56" />
      <Body d="M26 31L18 44L22 54" />
      <Body d="M22 20L20 33" />
      <Body d="M30 20L32 33" />
      <Dumbbell x={19} y={37} angle={90} />
      <Dumbbell x={33} y={37} angle={90} />
      <Highlight d="M28 33L37 39" />
    </>
  ),

  'calf-raise': () => (
    <>
      <Floor />
      <Rig>
        <Body d="M20 21H40" />
        <Body d="M46 10V52" />
        <Body d="M22 50H42" />
        <Body d="M24 50V56" />
      </Rig>
      <Head cx={30} cy={13} r={4} />
      <Body d="M30 17V33" />
      <Body d="M30 33L29 44L31 48" />
      <Body d="M31 48H37" />
      <Ghost d="M29 52H37" />
      <Highlight d="M28 40L30 47" />
    </>
  ),

  'seated-calf-raise': () => (
    <>
      <Floor />
      <Rig>
        <Body d="M10 38H26" />
        <Body d="M12 38V56" />
        <Body d="M30 28H42" />
        <Body d="M36 28V34" />
        <Body d="M34 52H46" />
      </Rig>
      <Head cx={15} cy={20} r={4} />
      <Body d="M15 24V34" />
      <Body d="M15 34H34" />
      <Body d="M34 34L36 46" />
      <Body d="M36 46H42" />
      <Ghost d="M35 50H43" />
      <Highlight d="M35 40L36 45" />
    </>
  ),

  'hip-thrust': () => (
    <>
      <FlatBench x={8} y={34} w={20} />
      <Floor />
      <Head cx={12} cy={28} r={4} />
      <Body d="M16 30L30 32" />
      <Body d="M30 32L40 40L38 56" />
      <Barbell x={31} y={30} half={13} plate={5} />
      <Ghost d="M30 40L40 44" />
      <Highlight d="M27 33H33" />
    </>
  ),

  // Front-on: abduction and adduction are the same machine, told apart only by which side of the
  // knees the pads sit on and which way the ghost legs go.
  'hip-abduction': () => (
    <>
      <Floor />
      <Rig>
        <Body d="M26 12V32" />
        <Body d="M20 42H44" />
        <Body d="M22 42V56" />
      </Rig>
      <Head cx={32} cy={16} r={4} />
      <Body d="M32 20V32" />
      <Body d="M32 32L20 40L18 52" />
      <Body d="M32 32L44 40L46 52" />
      <Rig>
        <Body d="M14 36V48" />
        <Body d="M50 36V48" />
      </Rig>
      <Ghost d="M32 32L28 44L27 54" />
      <Ghost d="M32 32L36 44L37 54" />
      <Highlight d="M22 39L20 48" />
      <Highlight d="M42 39L44 48" />
    </>
  ),

  'hip-adduction': () => (
    <>
      <Floor />
      <Rig>
        <Body d="M26 12V32" />
        <Body d="M20 42H44" />
        <Body d="M22 42V56" />
      </Rig>
      <Head cx={32} cy={16} r={4} />
      <Body d="M32 20V32" />
      <Body d="M32 32L29 44L28 54" />
      <Body d="M32 32L35 44L36 54" />
      <Rig>
        <Body d="M24 36V48" />
        <Body d="M40 36V48" />
      </Rig>
      <Ghost d="M32 32L20 40L18 52" />
      <Ghost d="M32 32L44 40L46 52" />
      <Highlight d="M30 38L29 47" />
      <Highlight d="M34 38L35 47" />
    </>
  ),

  'glute-kickback': () => (
    <>
      <Floor />
      <Rig>
        <Body d="M54 24V52" />
        <Body d="M50 52H58" />
      </Rig>
      <Pulley x={54} y={50} />
      <Head cx={24} cy={14} r={4} />
      <Body d="M24 18V32" />
      <Body d="M24 32L23 44L22 56" />
      <Body d="M24 32L35 38L45 45" />
      <Rig>
        <Body d="M45 45L54 50" />
      </Rig>
      <Ghost d="M24 32L28 43L28 56" />
      <Highlight d="M25 33L33 37" />
    </>
  ),

  'back-extension': () => (
    <>
      <Floor />
      <Rig>
        <Body d="M42 28L26 44" />
        <Body d="M34 36V56" />
        <Body d="M18 48H30" />
        <Body d="M22 44V50" />
      </Rig>
      <Head cx={50} cy={19} r={4} />
      <Body d="M47 22L35 34" />
      <Body d="M35 34L27 42L22 47" />
      <Ghost d="M35 34L43 44" />
      <Highlight d="M37 32L44 26" />
    </>
  ),

  'bulgarian-split-squat': () => (
    <>
      <FlatBench x={38} y={40} w={20} />
      <Floor />
      <Head cx={22} cy={14} r={4} />
      <Body d="M22 18V32" />
      <Body d="M22 32L18 44L18 56" />
      <Body d="M22 32L34 40L42 38" />
      <Dumbbell x={17} y={34} angle={90} />
      <Dumbbell x={27} y={34} angle={90} />
      <Highlight d="M20 34L18 44" />
    </>
  ),
}
