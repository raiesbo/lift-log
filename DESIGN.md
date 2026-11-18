---
name: Lift Log
description: Signal Glass — native chrome, instrument content, one yellow — as a set logger.
colors:
  neutral-1000: "#0c0b0a"
  neutral-950: "#131211"
  neutral-900: "#1a1917"
  neutral-850: "#232120"
  neutral-800: "#2d2a28"
  neutral-700: "#403c39"
  neutral-600: "#55504b"
  neutral-550: "#6b655e"
  neutral-500: "#9a938b"
  neutral-400: "#b0a9a1"
  neutral-300: "#b8b4aa"
  neutral-200: "#d5d2ca"
  neutral-150: "#e6e3db"
  neutral-100: "#f2f0ea"
  neutral-50: "#fdfcfa"
  bone: "#eceae4"
  pitch: "#1a1815"
  ink-2-light: "#4a463f"
  ink-3-light: "#5c5852"
  rule-strong-dark: "#7e7871"
  rule-strong-light: "#767165"
  signal-400: "#f7d24e"
  signal-500: "#f5c518"
  signal-600: "#d4a800"
  signal-700: "#b58900"
  signal-800: "#8a6800"
  signal-ink: "#1a1a14"
  signal-wash-dark: "rgba(245, 197, 24, 0.15)"
  signal-wash-light: "rgba(181, 137, 0, 0.16)"
  hazard-400: "#f2705a"
  hazard-500: "#d9432c"
  hazard-600: "#c0392b"
  hazard-700: "#9c2c20"
  heat-1-dark: "#474543"
  heat-2-dark: "#63615f"
  heat-3-dark: "#83817e"
  heat-4-dark: "#acaaa5"
  heat-1-light: "#989690"
  heat-2-light: "#84827c"
  heat-3-light: "#575550"
  heat-4-light: "#2e2c29"
  glass-dark: "rgba(26, 25, 23, 0.78)"
  glass-light: "rgba(253, 252, 250, 0.78)"
  glass-edge-dark: "rgba(255, 246, 235, 0.12)"
  glass-edge-light: "rgba(40, 30, 20, 0.1)"
  backdrop-dark: "rgba(5, 4, 3, 0.6)"
  backdrop-light: "rgba(40, 36, 28, 0.32)"
  shadow-dark: "rgba(0, 0, 0, 0.45)"
  shadow-light: "rgba(40, 36, 28, 0.16)"
typography:
  readout:
    fontFamily: "Geist, -apple-system, BlinkMacSystemFont, 'Segoe UI', system-ui, sans-serif"
    fontSize: "40px"
    fontWeight: 600
    lineHeight: 1
    letterSpacing: "-0.035em"
    fontFeature: "'tnum' 1"
  display:
    fontFamily: "Geist, -apple-system, BlinkMacSystemFont, 'Segoe UI', system-ui, sans-serif"
    fontSize: "32px"
    fontWeight: 650
    lineHeight: 1.05
    letterSpacing: "-0.035em"
  headline:
    fontFamily: "Geist, -apple-system, BlinkMacSystemFont, 'Segoe UI', system-ui, sans-serif"
    fontSize: "22px"
    fontWeight: 600
    lineHeight: 1.15
    letterSpacing: "-0.02em"
  title:
    fontFamily: "Geist, -apple-system, BlinkMacSystemFont, 'Segoe UI', system-ui, sans-serif"
    fontSize: "17px"
    fontWeight: 600
    lineHeight: 1.25
    letterSpacing: "-0.02em"
  body:
    fontFamily: "Geist, -apple-system, BlinkMacSystemFont, 'Segoe UI', system-ui, sans-serif"
    fontSize: "16px"
    fontWeight: 400
    lineHeight: 1.45
    letterSpacing: "normal"
  label:
    fontFamily: "'Geist Mono', ui-monospace, 'SF Mono', Menlo, monospace"
    fontSize: "12px"
    fontWeight: 500
    lineHeight: 1.2
    letterSpacing: "normal"
rounded:
  sm: "6px"
  md: "10px"
  lg: "16px"
  full: "999px"
spacing:
  1: "4px"
  2: "8px"
  3: "12px"
  4: "16px"
  5: "20px"
  6: "24px"
  8: "32px"
  10: "40px"
  12: "48px"
components:
  card:
    backgroundColor: "{colors.neutral-900}"
    textColor: "{colors.bone}"
    rounded: "{rounded.lg}"
    padding: "{spacing.5}"
  card-title:
    textColor: "{colors.bone}"
    typography: "{typography.title}"
  button:
    backgroundColor: "{colors.neutral-850}"
    textColor: "{colors.bone}"
    typography: "{typography.body}"
    rounded: "{rounded.full}"
    padding: "8px 18px"
    height: "40px"
  button-primary:
    backgroundColor: "{colors.signal-500}"
    textColor: "{colors.signal-ink}"
    rounded: "{rounded.full}"
    height: "52px"
  button-danger:
    backgroundColor: "{colors.hazard-600}"
    textColor: "{colors.bone}"
    rounded: "{rounded.full}"
    height: "40px"
  control:
    backgroundColor: "{colors.neutral-1000}"
    textColor: "{colors.bone}"
    typography: "{typography.body}"
    rounded: "{rounded.md}"
    padding: "8px 12px"
    height: "44px"
  readout-field:
    backgroundColor: "{colors.neutral-850}"
    textColor: "{colors.bone}"
    typography: "{typography.readout}"
    rounded: "{rounded.md}"
    height: "64px"
  segmented:
    backgroundColor: "{colors.neutral-850}"
    rounded: "{rounded.full}"
  segmented-active:
    backgroundColor: "{colors.neutral-600}"
    textColor: "{colors.bone}"
    rounded: "{rounded.full}"
  equipment-badge:
    backgroundColor: "{colors.neutral-850}"
    textColor: "{colors.neutral-400}"
    typography: "{typography.label}"
    rounded: "{rounded.full}"
  tab-bar:
    backgroundColor: "{colors.glass-dark}"
    rounded: "{rounded.full}"
    height: "64px"
  tab-active:
    textColor: "{colors.bone}"
    rounded: "{rounded.full}"
---

# Design System: Lift Log

## Overview

**Creative North Star: "Signal Glass"** — native chrome, instrument content, one yellow.

Lift Log is an instrument used standing up, between sets, in a dim room. The redesign of November 2026 takes
Apple's **structure** (large page titles, a floating tab bar in thumb reach, capsule and rounded shapes, glass
only on floating chrome), Vercel's Geist **precision** for content (Geist and Geist Mono, hairlines, mono
metadata, colour only for state) and keeps the **laws** the previous "Rack Placard" world established: one
safety yellow that is always a filled state mark, an achromatic field, one warm illuminant, and the 2.6-second
stamp on a logged set.

It replaced Rack Placard (September 2026), which had itself replaced an Apple-HIG/Geist neutral look. The
distinction from that earlier neutral look is deliberate and is what keeps this from being a generic dark
tracker: the warm ramp, the signal-as-fill rule, the schematic exercise drawings and the stamp all survived.

**Key characteristics:**
- Warm near-black ground, warm-neutral surfaces; one saturated colour, used only where it encodes state
- 16px cards, 10px fields, 6px small marks, capsules for anything that floats or is pressed
- Geist for every word and figure, Geist Mono for labels, dates and counts
- One container level: a card is the container; regions inside are divided by hairlines
- Glass on exactly two floating elements — the tab bar and the rest timer — with a solid fallback
- 480px single column, 320px supported, 40px+ thumb targets

## Colors

### Primary
- **Safety Yellow** (`signal-500`): the signal. Always a filled area with **Signal Ink** on it: the Add set
  button, the PR tag, the freshly stamped set, today's scheduled day, the rest timer once its target is
  reached. One value in both themes. `signal-700` (light) / `signal-500` (dark) is `--signal-line`, the only
  yellow drawn as a line or mark — the plan's active segment and step ring, the current tab's bar, drawing
  accents, the favourite mark. A mark with no ink on it is a line: raw signal reads 1.6:1 on the light card.
  Today's heat cell is ringed in signal in dark and in ink in light, where yellow cannot clear 3:1 on the ramp.
  `signal-800` is the light theme's focus ring.

### Secondary
- **Hazard Red**: destructive actions only. `hazard-600` fills the commit button; `hazard-400` (dark) /
  `hazard-700` (light) writes warnings and field errors.

### Neutral
- **Ground** (`neutral-1000` dark / `neutral-100` light): the page. Darker than every surface so cards separate
  from it — the previous ground sat only 3.5 lightness points under its panels.
- **Surface** (`neutral-900` / `neutral-50`): cards, the drawer, sheets. **Surface Raised** (`neutral-850` /
  `neutral-150`): readout fields, secondary buttons, badges, segmented tracks, hover fills.
- **Rule** (`neutral-800` / `neutral-200`): a boundary you feel — card edges, section rules.
  **Row Rule** (`neutral-600` / `neutral-300`): row dividers inside a card.
  **Rule Strong** (`#7e7871` / `#767165`): control edges, the one boundary WCAG 1.4.11 gives a number (3:1).
- **Ink** (`bone` / `pitch`), **Ink 2** (`neutral-400` / `#4a463f`), **Ink 3** (`neutral-500` / `#5c5852`).

### Named Rules
**The Palette Law.** Every state is a fixed assignment — pending, active, done, destructive. A component that
needs a new colour needs a new state token in `index.css` first.

**The Signal-Is-A-Fill Rule.** Yellow is a filled area with dark ink on it, never coloured text. Apple's own
colour guidance for glass says the same thing: colour sparingly, for status or the primary action, on the
background rather than on text. A *choice* is not a state: segmented controls select with a neutral `--thumb`
(`neutral-600` in dark, the surface in light), which must stand off its track rather than match it.

**The Achromatic Field Rule.** Charts, the heatmap and lists are drawn in ink. Yellow appears on a chart only on
the selected point and on the calendar only as today's ring.

**The One Illuminant Rule.** Every step of the `neutral-*` ramp holds R ≥ B. Geist's grays are untinted and
Apple's are slightly blue (`#1C1C1E` is 28/28/30); neither is used.

**The Three Weights Rule.** `--rule`, `--rule-row` and `--rule-strong` are feel, divide, hit — not
interchangeable.

**The Measured Contrast Rule.** Every token that sets text clears 4.5:1 on ground, surface and surface-raised in
both themes. Tightest pairs: dark `--ink-3` on raised 5.28:1; light `--ink-3` on raised 5.4:1. A fill is measured
by the ink on it (signal ink on signal 10.7:1).

## Typography

**Font:** Geist (variable, self-hosted latin subset). **Label font:** Geist Mono (variable, same subset).

- **Display** (Geist 650, 32px, −0.035em): page titles, as a large title under the top bar.
- **Readout** (Geist 600, 40px, −0.035em, tabular): weight and reps on the Log page.
- **Headline** (Geist 600, 22px, −0.02em): second-rank headings.
- **Title** (Geist 600, 17px, −0.02em): a card's own title.
- **Body** (Geist 400, 16px, 1.45): all prose; inputs never go below 16px (iOS zooms them otherwise).
- **Label** (Geist Mono 500, 12px): field labels, units, dates, counts, the "last time" line, equipment badges,
  tab labels' small numerals. Sentence case, no tracking — the mono face carries the distinction caps used to.

**The Two Voices Rule.** Geist sets every number and all prose; Geist Mono is metadata. A value the lifter typed
or will read at arm's length is never mono below 17px.

**The Self-Hosted Lettering Rule.** Both fonts are bundled and precached, never linked from a CDN. Two variable
files cover every weight (52KB together) and both are preloaded.

## Layout

A single 480px column (`--app-width`), widening into a second track of the same measure at 980px. 4px spacing
base. A sticky **top bar** holds the brand mark and the settings button; each page opens with a **large title**
(`.page-head > h1`) and its intro. A floating **tab bar** sits above the home indicator; every page pads its
foot by `--tabbar-clearance` so nothing ends underneath it.

Touch targets: 40px minimum, 44px for tabs, 48–52px for primary actions. The calendar's day cells are the one
geometric exception (~37px at 320px). **320px is a supported width.**

Themes are defined three times — bare `:root` (dark), `prefers-color-scheme: light` guarded against an explicit
dark choice, and `:root[data-theme='light']` — keep all three in step.

## Elevation & Depth

Depth is tonal first: ground → surface → surface-raised. Cards carry a 1px `--rule` edge and **no shadow** —
iOS 27 replaced shadows with defined borders and Geist draws containers with hairlines. One shadow exists,
`--shadow`, and it belongs to floating chrome only: the tab bar, the rest timer, the drawer.

**Glass** (`--glass`, `--glass-edge`) is `backdrop-filter: blur(16px) saturate(160%)` on a 78% surface fill. It is
used on the tab bar and the rest timer and nowhere else, because every blurred layer is recomposited on scroll
and glass over content is the legibility failure iOS 26 was criticised for. `prefers-reduced-transparency`
drops it to the solid surface.

**The One Container Rule.** A card is the container. A bordered box inside one is a second container doing the
same job; fields and readouts are controls, not containers, and may be filled.

## Shapes

`--radius-lg` 16px for cards and the drawer; `--radius-md` 10px for fields, readouts and the hazard zone;
`--radius-sm` 6px for set indices, heat cells and small marks; `--radius-full` for buttons, chips, segmented
controls, badges, icon buttons and the tab bar. Floating chrome is concentric: the tab bar is a capsule and its
selected pill is a capsule inset by the bar's padding.

## Components

- **Card** (`.card`): surface fill, 1px rule edge, 16px radius, 20px padding. `.card > :is(h1,h2):first-child`
  becomes its title (17px semibold, no rule). `.card-header` is the hand-built variant for a title with an
  action beside it; `.card-footer` closes a card with a hairline.
- **Buttons** (`.btn`): capsules, Geist 600 in sentence case. Default is the raised fill; **primary is the
  signal fill — the one saturated element on a screen.** `is-danger-quiet` arms, `is-danger` commits; there are
  no dialogs. `:active` scales to 0.98.
- **Controls** (`.control`): 44px, 10px radius, ground fill, `--rule-strong` edge; focus is a focus-ring border
  plus a signal-wash halo.
- **Readout fields** (Log page): raised fill, 40px tabular numerals, mono unit, em-dash placeholder.
- **Segmented** (`.segmented`): a capsule track with a neutral `--thumb`.
- **Tab bar** (`TabBar.tsx`): glass capsule, four tabs with icon and label; the current one sits on a
  `--thumb` pill with a `--signal-line` bar under its label.
- **Top bar** (`Header.tsx`): brand mark left, glass-free round settings button right, a soft fade below.
- **Rest timer**: a glass capsule floating above the tab bar on the Log page, a signal progress line inside it.
- **Hazard zone** (`.hazard-zone`): the 6px diagonal yellow/black band across the head of an armed destructive
  confirmation — the one piece of gym signage the system keeps.
- **The stamp** (signature): a logged set lands washed in signal with its index filled, **holds 2.6s**, then
  releases. A PWA cannot vibrate, so this is the haptic. `Home.tsx`'s `justAddedId` runs the same 2600ms.

## Motion

Short and standard-curve. Colour and transform responses 120–200ms on `cubic-bezier(0.4, 0, 0.2, 1)`; the drawer
slides 250ms on `cubic-bezier(0.32, 0.72, 0, 1)`. The stamp is the one long gesture. Animate only transform,
opacity and colour; never `transition: all`. Every animation has a `prefers-reduced-motion` branch that keeps the
information and drops the movement.

## The Brand Mark

A loaded bar drawn as rounded rectangles, generated from `client/scripts/brand.ts`. **It carries no yellow** —
yellow encodes state and a brand that spends it on decoration spends the signal. The home-screen tile is the
app's own ground with the mark in bone. The maskable safe zone is a circle (radius 204.8 on 512); measure corner
distance, not the bounding box.

## Do's and Don'ts

**Do**
- Check R ≥ B on any new neutral, and re-run the 4.5:1 check on all three grounds in both themes.
- Make yellow a filled area with signal ink on it.
- Use `--rule` to feel a boundary, `--rule-row` to divide rows, `--rule-strong` for an edge you must hit.
- Keep glass on the tab bar and the rest timer only.
- Re-solve the heat constraints together: the 0→1 step widest, the numeral at 4.5:1 on every fill (levels 1–2
  take `--heat-ink-low`, 3–4 `--heat-ink-high`; the ramp skips the band where neither ink passes), and
  `--heat-today`'s ring at 3:1 on every level it can land on.
- Reuse the shared primitives in `index.css` rather than redefining borders, radii, shadows or focus rings.

**Don't**
- Nest a bordered box inside a card.
- Use yellow as decoration, a brand accent, a chart series or a selection highlight for a mere choice.
- Introduce a cool grey, a second accent, gradients, glows or grid backgrounds.
- Put glass on rows, cards or anything that holds content.
- Add a confirmation dialog, a celebratory overlay, streaks or badges.
- Link fonts, icons or art from the network or `public/` — anything not bundled and precached is missing in the
  basement.
