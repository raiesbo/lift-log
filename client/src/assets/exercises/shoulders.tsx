import {
  Barbell,
  Body,
  Dumbbell,
  Floor,
  Frame,
  Ghost,
  Head,
  Highlight,
  Pulley,
  Rig,
  Stack,
  type ExerciseArt,
} from './primitives'

/*
 * Shoulders. Raises are drawn front-on — a lateral raise and a front raise are the same arm
 * travelling in different planes, and a side view flattens one of them into nothing.
 */

export const SHOULDERS_ART: Record<string, ExerciseArt> = {
  'overhead-press': () => (
    <>
      <Floor />
      <Head cx={28} cy={17} r={4} />
      <Body d="M28 21V34" />
      <Body d="M28 34L25 45L24 56" />
      <Body d="M28 34L31 45L32 56" />
      <Body d="M28 22L26 11" />
      <Barbell x={26} y={9} half={15} />
      <Ghost d="M12 20H40" />
      <Highlight d="M26 21L30 23" />
    </>
  ),

  'dumbbell-shoulder-press': () => (
    <>
      <Floor />
      <Head cx={28} cy={17} r={4} />
      <Body d="M28 21V34" />
      <Body d="M28 34L25 45L24 56" />
      <Body d="M28 34L31 45L32 56" />
      <Body d="M27 22L22 13" />
      <Dumbbell x={21} y={11} />
      <Body d="M29 22L34 15" />
      <Dumbbell x={36} y={13} />
      <Highlight d="M26 21L30 23" />
    </>
  ),

  'shoulder-press-machine': () => (
    <>
      <Floor />
      <Stack x={50} y={22} h={28} />
      <Rig>
        <Body d="M14 12V42" />
        <Body d="M14 42H28" />
        <Body d="M16 42V56" />
        <Body d="M42 10V24" />
        <Body d="M42 20H50" />
      </Rig>
      <Head cx={19} cy={19} r={4} />
      <Body d="M19 23V38" />
      <Body d="M19 38L30 42L32 56" />
      <Body d="M20 25L30 14L40 12" />
      <Ghost d="M20 25L28 24" />
      <Highlight d="M18 24L23 25" />
    </>
  ),

  // Front-on: arms out in the frontal plane. The ghost shows them hanging at the start.
  'lateral-raise': () => (
    <>
      <Floor />
      <Head cx={32} cy={13} r={4} />
      <Body d="M26 20H38" />
      <Body d="M32 18V34" />
      <Body d="M32 34L28 46L27 56" />
      <Body d="M32 34L36 46L37 56" />
      <Body d="M26 20L15 22" />
      <Body d="M38 20L49 22" />
      <Dumbbell x={12} y={22} />
      <Dumbbell x={52} y={22} />
      <Ghost d="M26 20L29 34" />
      <Ghost d="M38 20L35 34" />
      <Highlight d="M25 19L29 22" />
      <Highlight d="M39 19L35 22" />
    </>
  ),

  'cable-lateral-raise': () => (
    <>
      <Floor />
      <Frame x1={52} x2={52} top={20} />
      <Pulley x={52} y={50} />
      <Head cx={26} cy={13} r={4} />
      <Body d="M26 17V33" />
      <Body d="M26 33L22 45L21 56" />
      <Body d="M26 33L30 45L31 56" />
      <Body d="M27 20L40 21" />
      <Rig>
        <Body d="M52 50L41 22" />
      </Rig>
      <Ghost d="M27 20L30 33" />
      <Highlight d="M25 19L30 21" />
    </>
  ),

  // Side view: what makes this a *front* raise is that the arm goes out in front of the body.
  'front-raise': () => (
    <>
      <Floor />
      <Head cx={22} cy={13} r={4} />
      <Body d="M22 17V33" />
      <Body d="M22 33L19 45L18 56" />
      <Body d="M22 33L25 45L26 56" />
      <Body d="M23 20L38 21" />
      <Dumbbell x={41} y={21} />
      <Ghost d="M23 20L25 33" />
      <Highlight d="M21 19L26 20" />
    </>
  ),

  'reverse-fly': () => (
    <>
      <Floor />
      <Head cx={32} cy={30} r={4} />
      <Body d="M24 24H40" />
      <Body d="M32 26V38" />
      <Body d="M32 38L28 48L27 56" />
      <Body d="M32 38L36 48L37 56" />
      <Body d="M24 24L13 20" />
      <Body d="M40 24L51 20" />
      <Dumbbell x={10} y={19} />
      <Dumbbell x={54} y={19} />
      <Ghost d="M24 24L27 38" />
      <Ghost d="M40 24L37 38" />
      <Highlight d="M23 23L27 25" />
      <Highlight d="M41 23L37 25" />
    </>
  ),

  'reverse-pec-deck': () => (
    <>
      <Floor />
      <Rig>
        <Body d="M10 12V40" />
        <Body d="M54 12V40" />
        <Body d="M10 14L20 22" />
        <Body d="M54 14L44 22" />
        <Body d="M28 44H40" />
        <Body d="M38 44V56" />
      </Rig>
      <Head cx={32} cy={14} r={4} />
      <Body d="M26 20H38" />
      <Body d="M32 18V36" />
      <Body d="M32 36L28 50" />
      <Body d="M32 36L36 50" />
      <Body d="M26 20L20 22" />
      <Body d="M38 20L44 22" />
      <Ghost d="M26 20L30 26" />
      <Ghost d="M38 20L34 26" />
      <Highlight d="M25 19L29 22" />
      <Highlight d="M39 19L35 22" />
    </>
  ),

  // The rotation is the movement: one dumbbell already turned out overhead, one still facing in.
  'arnold-press': () => (
    <>
      <Floor />
      <Head cx={24} cy={16} r={4} />
      <Body d="M24 20V34" />
      <Body d="M24 34L21 45L20 56" />
      <Body d="M24 34L27 45L28 56" />
      <Body d="M24 21L25 11" />
      <Dumbbell x={25} y={9} />
      <Body d="M25 23L32 23" />
      <Dumbbell x={35} y={23} angle={90} />
      <Ghost d="M25 23L30 15" />
      <Highlight d="M22 21L26 23" />
    </>
  ),

  'shrug': () => (
    <>
      <Floor />
      <Head cx={32} cy={13} r={4} />
      <Body d="M25 19H39" />
      <Body d="M32 18V34" />
      <Body d="M32 34L28 46L27 56" />
      <Body d="M32 34L36 46L37 56" />
      <Body d="M25 19L24 34" />
      <Body d="M39 19L40 34" />
      <Dumbbell x={23} y={38} angle={90} />
      <Dumbbell x={41} y={38} angle={90} />
      <Ghost d="M25 24H39" />
      <Highlight d="M27 18L32 20" />
      <Highlight d="M37 18L32 20" />
    </>
  ),
}
