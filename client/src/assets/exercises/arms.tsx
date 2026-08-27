import {
  Barbell,
  Body,
  DipBars,
  Dumbbell,
  FlatBench,
  Floor,
  Ghost,
  Head,
  Highlight,
  Pulley,
  Rig,
  Stack,
  type ExerciseArt,
} from './primitives'

/*
 * Arms. Curls and extensions are all "elbow bends", so the readable differences are: where the
 * elbow is anchored (free at the side, on a preacher pad, overhead), and which way the forearm
 * travels. The highlight does real work here — biceps on the front of the upper arm, triceps on
 * the back — because the poses themselves are so close.
 */

export const ARMS_ART: Record<string, ExerciseArt> = {
  'barbell-curl': () => (
    <>
      <Floor />
      <Head cx={24} cy={13} r={4} />
      <Body d="M24 17V33" />
      <Body d="M24 33L21 45L20 56" />
      <Body d="M24 33L27 45L28 56" />
      <Body d="M25 20L26 28L32 24" />
      <Barbell x={34} y={23} half={13} />
      <Ghost d="M26 28L30 38" />
      <Highlight d="M27 21L28 27" />
    </>
  ),

  'dumbbell-curl': () => (
    <>
      <Floor />
      <Head cx={24} cy={13} r={4} />
      <Body d="M24 17V33" />
      <Body d="M24 33L21 45L20 56" />
      <Body d="M24 33L27 45L28 56" />
      <Body d="M25 20L26 28L32 24" />
      <Dumbbell x={35} y={23} />
      <Ghost d="M26 28L30 38" />
      <Highlight d="M27 21L28 27" />
    </>
  ),

  // Neutral grip is the whole difference from a dumbbell curl — the bell hangs vertically.
  'hammer-curl': () => (
    <>
      <Floor />
      <Head cx={24} cy={13} r={4} />
      <Body d="M24 17V33" />
      <Body d="M24 33L21 45L20 56" />
      <Body d="M24 33L27 45L28 56" />
      <Body d="M25 20L26 28L32 24" />
      <Dumbbell x={34} y={23} angle={90} />
      <Ghost d="M26 28L30 38" />
      <Highlight d="M27 21L28 27" />
    </>
  ),

  'cable-curl': () => (
    <>
      <Floor />
      <Stack x={50} y={30} h={20} />
      <Rig>
        <Body d="M54 30V14" />
        <Body d="M46 50H50" />
      </Rig>
      <Pulley x={46} y={50} />
      <Head cx={22} cy={13} r={4} />
      <Body d="M22 17V33" />
      <Body d="M22 33L19 45L18 56" />
      <Body d="M22 33L25 45L26 56" />
      <Body d="M23 20L24 28L31 25" />
      <Rig>
        <Body d="M46 50L32 26" />
      </Rig>
      <Ghost d="M24 28L28 38" />
      <Highlight d="M25 21L26 27" />
    </>
  ),

  'rope-hammer-curl': () => (
    <>
      <Floor />
      <Stack x={50} y={30} h={20} />
      <Pulley x={46} y={50} />
      <Head cx={22} cy={13} r={4} />
      <Body d="M22 17V33" />
      <Body d="M22 33L19 45L18 56" />
      <Body d="M22 33L25 45L26 56" />
      <Body d="M23 20L24 28L30 25" />
      <Body d="M30 22V29" />
      <Rig>
        <Body d="M46 50L31 27" />
      </Rig>
      <Ghost d="M24 28L28 38" />
      <Highlight d="M25 21L26 27" />
    </>
  ),

  // The angled pad under the upper arm is what pins the elbow — draw it large.
  'preacher-curl': () => (
    <>
      <Floor />
      <Rig>
        <Body d="M24 26L40 38" />
        <Body d="M32 32V56" />
        <Body d="M18 44H30" />
        <Body d="M20 44V56" />
      </Rig>
      <Head cx={16} cy={22} r={4} />
      <Body d="M16 26V42" />
      <Body d="M18 28L26 30L34 26" />
      <Barbell x={37} y={25} half={11} plate={4} />
      <Ghost d="M26 30L36 36" />
      <Highlight d="M19 29L25 30" />
    </>
  ),

  'preacher-curl-machine': () => (
    <>
      <Floor />
      <Stack x={50} y={26} h={24} />
      <Rig>
        <Body d="M24 26L42 34" />
        <Body d="M34 30V56" />
        <Body d="M18 44H30" />
        <Body d="M20 44V56" />
        <Body d="M44 24V50" />
        <Body d="M44 30H50" />
      </Rig>
      <Head cx={16} cy={22} r={4} />
      <Body d="M16 26V42" />
      <Body d="M18 28L26 30L36 26" />
      <Ghost d="M26 30L38 34" />
      <Highlight d="M19 29L25 30" />
    </>
  ),

  'tricep-pushdown': () => (
    <>
      <Floor />
      <Stack x={50} y={16} h={24} />
      <Rig>
        <Body d="M46 10V48" />
        <Body d="M46 10H50" />
      </Rig>
      <Pulley x={46} y={12} />
      <Head cx={22} cy={13} r={4} />
      <Body d="M22 17V33" />
      <Body d="M22 33L19 45L18 56" />
      <Body d="M22 33L25 45L26 56" />
      <Body d="M23 20L26 27L28 34" />
      <Body d="M25 34H32" />
      <Rig>
        <Body d="M46 12L29 33" />
      </Rig>
      <Ghost d="M26 27L33 24" />
      <Highlight d="M25 21L28 27" />
    </>
  ),

  'skull-crusher': () => (
    <>
      <FlatBench x={12} y={42} w={32} />
      <Head cx={16} cy={36} r={4} />
      <Body d="M20 36H33" />
      <Body d="M33 36L39 45V56" />
      <Body d="M22 36L24 26L18 22" />
      <Barbell x={16} y={21} half={10} plate={4} />
      <Ghost d="M24 26L26 16" />
      <Highlight d="M23 35L25 27" />
    </>
  ),

  'overhead-tricep-extension': () => (
    <>
      <Floor />
      <Head cx={26} cy={15} r={4} />
      <Body d="M26 19V34" />
      <Body d="M26 34L23 46L22 56" />
      <Body d="M26 34L29 46L30 56" />
      <Body d="M27 21L28 10L20 12" />
      <Dumbbell x={17} y={13} angle={90} />
      <Ghost d="M28 10L36 12" />
      <Highlight d="M28 20L29 12" />
    </>
  ),

  'overhead-cable-tricep-extension': () => (
    <>
      <Floor />
      <Stack x={4} y={16} h={26} />
      <Rig>
        <Body d="M8 16V10" />
        <Body d="M8 10H14" />
      </Rig>
      <Pulley x={12} y={12} />
      <Head cx={30} cy={15} r={4} />
      <Body d="M30 19V34" />
      <Body d="M30 34L27 46L26 56" />
      <Body d="M30 34L33 46L34 56" />
      <Body d="M31 21L34 10L26 12" />
      <Rig>
        <Body d="M12 12L25 12" />
      </Rig>
      <Ghost d="M34 10L42 14" />
      <Highlight d="M32 20L34 12" />
    </>
  ),

  'tricep-extension-machine': () => (
    <>
      <Floor />
      <Stack x={50} y={22} h={26} />
      <Rig>
        <Body d="M14 14V42" />
        <Body d="M14 42H28" />
        <Body d="M16 42V56" />
        <Body d="M40 20V40" />
        <Body d="M40 26H50" />
        <Body d="M26 28H36" />
      </Rig>
      <Head cx={19} cy={20} r={4} />
      <Body d="M19 24V38" />
      <Body d="M19 38L30 42L32 56" />
      <Body d="M20 26L27 28L36 34" />
      <Ghost d="M27 28L34 22" />
      <Highlight d="M21 26L26 28" />
    </>
  ),

  // Upright torso, elbows straight back — the opposite of the forward lean in a chest dip.
  'tricep-dip': () => (
    <>
      <DipBars y={32} />
      <Head cx={31} cy={14} r={4} />
      <Body d="M31 18V38" />
      <Body d="M31 21L27 27L30 32" />
      <Body d="M31 38L29 48L34 52" />
      <Ghost d="M31 21L25 25L30 32" />
      <Highlight d="M30 22L27 27" />
    </>
  ),
}
