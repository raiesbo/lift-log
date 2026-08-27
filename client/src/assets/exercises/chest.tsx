import {
  Barbell,
  Body,
  DipBars,
  Dumbbell,
  FlatBench,
  Floor,
  Frame,
  Ghost,
  Head,
  Highlight,
  InclineBench,
  Pulley,
  Rig,
  Stack,
  type ExerciseArt,
} from './primitives'

/*
 * Chest. The press variants are the reason this feature exists, so what separates them has to be
 * the most legible thing in each drawing: bench rake (flat vs. angled backrest), implement (one
 * long bar vs. two short dumbbells vs. machine handles), and rails for the Smith machine.
 *
 * Bodies sit a good 5–6 units clear of the pad they're lying on. Drawn closer they merge into the
 * bench at 32px and the person disappears.
 */

export const CHEST_ART: Record<string, ExerciseArt> = {
  'bench-press': () => (
    <>
      <FlatBench x={12} y={42} w={32} />
      <Head cx={16} cy={36} r={4} />
      <Body d="M20 36H33" />
      <Body d="M33 36L39 45V56" />
      <Body d="M22 36L25 30L27 24" />
      <Ghost d="M13 31H41" />
      <Barbell x={27} y={22} half={14} />
      <Highlight d="M20 32H27" />
    </>
  ),

  'incline-bench-press': () => (
    <>
      <InclineBench x={30} y={44} angle={45} seat={12} back={24} />
      <Head cx={14} cy={22} r={4} />
      <Body d="M33 41L17 25" />
      <Body d="M33 41L41 45L44 56" />
      <Body d="M18 26L23 22L26 18" />
      <Ghost d="M12 24H38" />
      <Barbell x={25} y={16} half={13} />
      <Highlight d="M21 25L26 30" />
    </>
  ),

  'dumbbell-bench-press': () => (
    <>
      <FlatBench x={12} y={42} w={32} />
      <Head cx={16} cy={36} r={4} />
      <Body d="M20 36H33" />
      <Body d="M33 36L39 45V56" />
      <Body d="M22 36L22 28" />
      <Dumbbell x={22} y={25} angle={90} />
      <Body d="M27 36L32 30" />
      <Dumbbell x={34} y={28} angle={90} />
      <Highlight d="M20 32H26" />
    </>
  ),

  'incline-dumbbell-press': () => (
    <>
      <InclineBench x={30} y={44} angle={45} seat={12} back={24} />
      <Head cx={14} cy={22} r={4} />
      <Body d="M33 41L17 25" />
      <Body d="M33 41L41 45L44 56" />
      <Body d="M18 26L21 19" />
      <Dumbbell x={22} y={16} />
      <Body d="M23 31L30 28" />
      <Dumbbell x={33} y={27} />
      <Highlight d="M21 25L26 30" />
    </>
  ),

  'chest-press-machine': () => (
    <>
      <Floor />
      <Stack x={50} y={20} h={30} />
      <Rig>
        <Body d="M15 14V42" />
        <Body d="M15 42H29" />
        <Body d="M27 42V56" />
        <Body d="M40 14V36" />
        <Body d="M40 24H50" />
      </Rig>
      <Head cx={20} cy={20} r={4} />
      <Body d="M19 24V38" />
      <Body d="M19 38L29 42L31 56" />
      <Body d="M20 27L29 26L38 25" />
      <Ghost d="M20 27L26 20" />
      <Highlight d="M22 25V31" />
    </>
  ),

  'incline-chest-press-machine': () => (
    <>
      <Floor />
      <Stack x={50} y={20} h={30} />
      <Rig>
        <Body d="M40 12V32" />
        <Body d="M40 22H50" />
      </Rig>
      <InclineBench x={24} y={44} angle={35} seat={12} back={26} />
      <Head cx={11} cy={22} r={4} />
      <Body d="M26 41L15 26" />
      <Body d="M26 41L36 45L39 56" />
      <Body d="M17 29L27 25L38 22" />
      <Ghost d="M17 29L23 21" />
      <Highlight d="M19 28L24 26" />
    </>
  ),

  // The rails are the *only* thing separating this from a plain bench press, so unlike every other
  // frame in this file they stay at full contrast rather than going into a muted <Rig>.
  'smith-machine-bench-press': () => (
    <>
      <Body d="M13 8V56" />
      <Body d="M41 8V56" />
      <FlatBench x={14} y={42} w={30} />
      <Head cx={18} cy={36} r={4} />
      <Body d="M22 36H34" />
      <Body d="M34 36L40 45V56" />
      <Body d="M24 36L26 30L27 24" />
      <Ghost d="M13 31H41" />
      <Barbell x={27} y={22} half={14} plate={4} />
      <Highlight d="M22 32H29" />
    </>
  ),

  // Front-on: in side view the arms-open and arms-closed positions overlap exactly.
  'pec-deck': () => (
    <>
      <Floor />
      <Rig>
        <Body d="M10 12V40" />
        <Body d="M54 12V40" />
        <Body d="M10 14L26 30" />
        <Body d="M54 14L38 30" />
      </Rig>
      <Head cx={32} cy={14} r={4} />
      <Body d="M25 20H39" />
      <Body d="M32 18V36" />
      <Body d="M32 36L27 52" />
      <Body d="M32 36L37 52" />
      <Body d="M25 20L26 30" />
      <Body d="M39 20L38 30" />
      <Ghost d="M25 20L14 22" />
      <Ghost d="M39 20L50 22" />
      <Highlight d="M27 25H37" />
    </>
  ),

  'cable-crossover': () => (
    <>
      <Floor />
      <Frame x1={8} x2={56} top={8} />
      <Pulley x={8} y={11} />
      <Pulley x={56} y={11} />
      <Rig>
        <Body d="M8 11L30 33" />
        <Body d="M56 11L34 33" />
      </Rig>
      <Head cx={32} cy={14} r={4} />
      <Body d="M27 20H37" />
      <Body d="M32 18V34" />
      <Body d="M32 34L28 53" />
      <Body d="M32 34L36 53" />
      <Body d="M27 20L30 33" />
      <Body d="M37 20L34 33" />
      <Ghost d="M27 20L16 22" />
      <Ghost d="M37 20L48 22" />
      <Highlight d="M28 24H36" />
    </>
  ),

  'push-up': () => (
    <>
      <Floor />
      <Head cx={13} cy={30} r={4} />
      <Body d="M17 33L31 40L47 52" />
      <Body d="M17 33L16 45L19 56" />
      <Ghost d="M17 39L31 45L47 55" />
      <Highlight d="M18 30L24 33" />
    </>
  ),

  'chest-dip': () => (
    <>
      <DipBars y={32} />
      <Head cx={35} cy={14} r={4} />
      <Body d="M34 18L28 37" />
      <Body d="M34 21L30 27L32 32" />
      <Body d="M28 37L23 45" />
      <Body d="M23 45L30 49" />
      <Ghost d="M34 21L28 28L32 32" />
      <Highlight d="M34 22L37 27" />
    </>
  ),

  // The assist pad under the knees is the whole difference from a chest dip — draw it big.
  'assisted-dip': () => (
    <>
      <DipBars y={32} />
      <Rig>
        <Body d="M18 42H34" />
        <Body d="M21 42V56" />
      </Rig>
      <Head cx={34} cy={14} r={4} />
      <Body d="M33 18L29 36" />
      <Body d="M33 20L30 27L31 32" />
      <Body d="M29 36L25 42H33" />
      <Highlight d="M33 21L36 26" />
    </>
  ),
}
