---
name: Lift Log
description: The gym's own signage — bolted placards, floor tape and hazard striping — as a set logger.
colors:
  mat-950: "#131211"
  mat-900: "#1a1917"
  mat-850: "#232120"
  mat-800: "#2d2a28"
  mat-700: "#403c39"
  mat-600: "#55504b"
  mat-550: "#6b655e"
  mat-500: "#9a938b"
  mat-400: "#b0a9a1"
  mat-300: "#b8b4aa"
  mat-200: "#d5d2ca"
  mat-150: "#e6e3db"
  mat-100: "#f2f0ea"
  bone: "#eceae4"
  pitch: "#1a1815"
  signal-400: "#f7d24e"
  signal-500: "#f5c518"
  signal-600: "#d4a800"
  signal-700: "#b58900"
  signal-ink: "#1a1a14"
  signal-wash: "rgba(245, 197, 24, 0.14)"
  hazard-400: "#f2705a"
  hazard-500: "#d9432c"
  hazard-600: "#c0392b"
  hazard-700: "#9c2c20"
typography:
  readout:
    fontFamily: "Barlow, -apple-system, BlinkMacSystemFont, 'Segoe UI', system-ui, sans-serif"
    fontSize: "40px"
    fontWeight: 600
    lineHeight: 1
    letterSpacing: "-0.02em"
    fontFeature: "'tnum' 1"
  display:
    fontFamily: "Barlow, -apple-system, BlinkMacSystemFont, 'Segoe UI', system-ui, sans-serif"
    fontSize: "30px"
    fontWeight: 600
    lineHeight: 1.1
    letterSpacing: "-0.01em"
  headline:
    fontFamily: "Barlow, -apple-system, BlinkMacSystemFont, 'Segoe UI', system-ui, sans-serif"
    fontSize: "22px"
    fontWeight: 600
    lineHeight: 1.15
    letterSpacing: "-0.01em"
  title:
    fontFamily: "Barlow Condensed, Barlow, -apple-system, system-ui, sans-serif"
    fontSize: "18px"
    fontWeight: 700
    lineHeight: 1.1
    letterSpacing: "0.09em"
  body:
    fontFamily: "Barlow, -apple-system, BlinkMacSystemFont, 'Segoe UI', system-ui, sans-serif"
    fontSize: "16px"
    fontWeight: 400
    lineHeight: 1.45
    letterSpacing: "normal"
  label:
    fontFamily: "Barlow Condensed, Barlow, -apple-system, system-ui, sans-serif"
    fontSize: "11px"
    fontWeight: 700
    lineHeight: 1.1
    letterSpacing: "0.09em"
rounded:
  sm: "2px"
  md: "3px"
  lg: "4px"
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
  placard:
    backgroundColor: "{colors.mat-850}"
    textColor: "{colors.bone}"
    rounded: "{rounded.lg}"
    padding: "{spacing.5}"
  placard-head-strip:
    backgroundColor: "{colors.mat-850}"
    textColor: "{colors.bone}"
    typography: "{typography.title}"
    padding: "12px 20px"
  button:
    backgroundColor: "{colors.mat-800}"
    textColor: "{colors.bone}"
    typography: "{typography.body}"
    rounded: "{rounded.md}"
    padding: "8px 16px"
    height: "40px"
  button-hover:
    backgroundColor: "{colors.mat-700}"
  button-primary:
    backgroundColor: "{colors.signal-500}"
    textColor: "{colors.signal-ink}"
    rounded: "{rounded.md}"
    padding: "8px 16px"
    height: "48px"
  button-primary-hover:
    backgroundColor: "{colors.signal-400}"
  button-danger:
    backgroundColor: "{colors.hazard-600}"
    textColor: "{colors.bone}"
    rounded: "{rounded.md}"
    padding: "8px 16px"
    height: "40px"
  button-danger-quiet:
    backgroundColor: "transparent"
    textColor: "{colors.hazard-400}"
    rounded: "{rounded.md}"
    padding: "8px 16px"
    height: "40px"
  button-quiet:
    backgroundColor: "transparent"
    textColor: "{colors.mat-400}"
    rounded: "{rounded.md}"
    padding: "8px 16px"
    height: "40px"
  control:
    backgroundColor: "{colors.mat-900}"
    textColor: "{colors.bone}"
    typography: "{typography.body}"
    rounded: "{rounded.md}"
    padding: "8px 12px"
    height: "40px"
  readout-field:
    backgroundColor: "{colors.mat-900}"
    textColor: "{colors.bone}"
    typography: "{typography.readout}"
    rounded: "{rounded.md}"
    padding: "8px 12px"
    height: "48px"
  icon-button:
    backgroundColor: "transparent"
    textColor: "{colors.mat-400}"
    rounded: "{rounded.md}"
    size: "40px"
  equipment-badge:
    backgroundColor: "{colors.mat-800}"
    textColor: "{colors.mat-400}"
    rounded: "{rounded.sm}"
    padding: "1px 8px"
  nav-link:
    backgroundColor: "transparent"
    textColor: "{colors.mat-400}"
    typography: "{typography.title}"
    padding: "0 4px"
    height: "40px"
  nav-link-active:
    textColor: "{colors.bone}"
---

# Design System: Lift Log

## Overview

**Creative North Star: "The Rack Placard"**

The world is the gym's own graphic surface, not a fitness app's idea of one: bolted instruction placards, floor-tape rules, hazard striping, vinyl-cut lettering. A rubber-mat charcoal ground carries raised placard panels in bone ink; safety yellow is the sole signal and it never decorates. Dark leads, and not as a category default — the scene is a dim room in the evening and one warm lamp lights every surface in it.

Density is operational rather than editorial. There is one container level: a placard is the container, and a bordered box inside one is a second container doing the same job. Regions inside a placard are divided by floor-tape rules — a hairline, sometimes with a short signal stub at its head — never by nesting a card. Numbers are the content, so they are set in the regular grotesque at instrument scale on recessed panels, while the condensed cut is reserved for signage: head strips, field labels, nav tabs, buttons, badges.

Confirmed rejection: the rounded-card dark tracker with its hero metric. The 14px radius that world runs on was replaced by a machined 2/3/4px set, and the app's one big number is not a vanity score but the two figures you are about to type.

**Key Characteristics:**
- Warm-neutral achromatic field; one saturated colour, used only where it encodes state
- Machined corners (2-4px) and hairline rules; no soft cards
- Two type voices with a load-bearing split: condensed for signage, regular for every number and all body text
- One container level — placards, divided by tape rules, never nested boxes
- Motion is stamp and tape-pull only; the signature confirmation *holds* rather than flashes
- 480px single column, 320px supported, 44px thumb targets throughout

## Colors

One warm-neutral ramp lit by a single lamp, with exactly one saturated hue for state and one red reserved for destruction.

### Primary
- **Safety Yellow** (`signal-500`): the signal. It appears as a filled area — the ADD SET bar, a done checkbox, the active nav stub, the filled set index, the top fill of the activity heat scale — always with **Signal Ink** on it. It is the same value in both themes. **Signal Amber** (`signal-700`) exists only as the light theme's `--signal-line`, for a rule or mark drawn in yellow, and **Signal Light** (`signal-400`) is the primary button's hover fill.
- **Signal Ink** (`signal-ink`): the near-black that sits on every yellow fill, and the dark band of the hazard stripe.

### Secondary
- **Hazard Red** (`hazard-600` solid / `hazard-400` in dark): destructive actions only. `hazard-600` fills the commit button; `hazard-400` is the dark theme's warning text and quiet-danger outline; `hazard-700` is the commit button's hover. The red is subordinate to the striping — the stripe marks the zone, the button takes the action.

### Neutral
- **Rubber Mat** (`mat-900` dark / `mat-200` light): the page ground and the recessed field of every input.
- **Placard** (`mat-850` dark / `mat-100` light): the panel a region is printed on. **Placard Raised** (`mat-800` / `mat-150`) is the secondary button fill, badge fill and hover ground.
- **Rule** (`mat-700` dark / `mat-300` light): the boundary you feel — placard borders, the app frame, section breaks.
- **Row Rule** (`mat-550` dark / `mat-300` light): row dividers only, the third and heaviest tape weight, reading 2.79:1 on the placard in dark.
- **Rule Strong** (`mat-600` dark / `#9d988c` light): control and drawer edges — a boundary you are meant to see and hit.
- **Bone** (`bone` dark ink / `pitch` light ink): body ink. **Ink 2** (`mat-400` / `#4a463f`) is secondary prose, **Ink 3** (`mat-500` / `#5c5852`) carries 11px field labels.

### Named Rules
**The Palette Law.** Every state is a fixed assignment — pending, active, done, destructive. There is no ad-hoc colour anywhere; a component that needs a new colour needs a new state token first.

**The Signal-Is-A-Fill Rule.** Safety yellow is a filled area with dark ink on it, never coloured text. That is why one yellow serves both themes, and it sidesteps the contrast trap a yellow *tint* falls into on a light ground. The single exception is `--signal-line` — a rule or drawn mark in yellow — which does remap per theme.

**The Achromatic Field Rule.** The body of the log is bone on charcoal. Yellow appears only where it encodes state, never as decoration or a brand sprinkle. The trend charts are drawn in ink for exactly this reason.

**The One Illuminant Rule.** Every surface is lit as if by a single warm source. **Every step of the `mat-*` ramp holds R ≥ B** — check that before adding a step. No cool grey may sit next to a warm one; no blue-white on bone.

**The Three Weights Rule.** `--rule`, `--rule-row` and `--rule-strong` are not interchangeable. Feel, divide, hit. Promoting one to another's job is a defect, not a shortcut.

**The Measured Contrast Rule.** Every token that sets *text* must clear 4.5:1 against *three* grounds — mat, placard and placard-raised — in *both* themes. `--ink-3` is the one it was written for: it carries 11px field labels, the raised fill fails it first, and the tightest pair sits at 4.68:1. `--hazard` is the one it was written *without*, and that omission shipped — it renders warnings and field errors, and in light it read 3.60:1 on `--mat`, which is the hazard zone's own fill, so the lowest-contrast text in the app was the sentence naming what an armed delete would destroy. It is `--hazard-700` in light now and clears 4.97:1 there. A token that fills rather than writes — `--hazard-solid`, `--signal` — is measured by the ink that lands on it instead.

## Typography

**Display / Body Font:** Barlow (self-hosted, latin subset, weights 400/500/600/700)
**Label / Signage Font:** Barlow Condensed (self-hosted, weights 600/700)

**Character:** Barlow is a DIN-lineage grotesque — the lettering tradition of machine placards, hazard labels and equipment marking. The condensed cut is the vinyl-cut voice; the regular cut is the instrument's own numerals. Tabular figures are on everywhere a number appears.

### Hierarchy
- **Readout** (Barlow 600, 40px, line-height 1, -0.02em, tabular): weight and reps — the two figures the app exists to capture, on their own recessed panel. Also the size of their em-dash placeholder, so a resting field still reads as an instrument.
- **Display** (Barlow 600, 30px, 1.1, -0.01em): page titles.
- **Headline** (Barlow 600, 22px, 1.15): second-rank titles; when it is a placard's first child it converts to the condensed head strip instead.
- **Title / Head Strip** (Barlow Condensed 700, 18px, uppercase, 0.09em): placard head strips, brand mark, section marks.
- **Body** (Barlow 400, 16px, 1.45): all prose. Page-head prose caps at 46ch; empty-state prose at 32ch.
- **Label** (Barlow Condensed 700, 11-14px, uppercase, 0.09em): field labels, nav tabs, buttons, back links, unit marks, badges (13px, 0.05em).

### Named Rules
**The Two Voices Rule.** Condensed is signage — head strips, labels, nav, buttons, badges. Regular sets **every number and all body text**, because a condensed face makes figures harder to read at arm's length, not easier. A number never wears the condensed cut, with one deliberate exception: the set-index badge and the plan progress count, which are ordinals rather than values.

**The Not-A-Stencil Rule.** `.stencil` names a condensed grotesque in caps, not a broken-counter stencil face. Stencil counters degrade in bad light, which is the entire use scene.

**The Fixed-Scale Registration Rule.** Every figure carries `tabular-nums` and `'tnum' 1`, so a run of sets stacks into readable columns and progression is visible before it is read.

**The Self-Hosted Lettering Rule.** Fonts are bundled and precached, never linked from a CDN. The widened workbox glob is what makes the lettering survive offline; a font that only loads online is not part of this system.

## Layout

A single centred column of **480px** (`--app-width`), which is simultaneously the app frame's width, every page's `max-width`, and the anchor for the settings drawer's right edge — so on a desktop the frame, the header and every placard share one edge. The frame is drawn with `border-inline: 1px solid var(--rule)`; the scrollbar gutter is reserved permanently so opening the drawer cannot shift the column sideways.

Spacing runs on a 4px base (4/8/12/16/20/24/32/40/48). Page padding is 20px with a 48px foot; page-level gaps are 20px, group gaps 16px, in-component gaps 8-12px. **Placards are deliberately identical, so vertical space is the only thing that can rank them**: `.section-break` doubles the interval where a page changes register, and `.page-group` tightens a run of readings that belong to one region.

Touch targets: 40px (`space-10`) minimum for icon buttons, nav tabs and set rows; 48px (`space-12`) for primary submits, plan rows and month paging. Nothing smaller than 32px.

Responsive behaviour is a phone-tightening sequence, not a grid change. At 460px the header drops its wordmark and keeps the mark. At 430px History's day grid runs out into its placard's padding so heat cells stay thumb-sized — the placard itself keeps the page's edges, like every other panel. At 360px the header gutters and nav gaps give way before the tabs do, because each tab must keep its own 40px target. **320px is a supported width.**

Both themes are first-class and defined three times — bare `:root` (dark), a `prefers-color-scheme: light` block guarded against an explicit dark override, and `:root[data-theme='light']` — so the pre-JS fallback and the in-app override both work. Light is not an inversion of convenience: the placard becomes bone aluminium, the ground becomes concrete, and the signal keeps its one value.

## Elevation & Depth

Depth is tonal and material, with one small literal shadow. A placard is a panel bolted to a wall: it sits on `--placard` against the `--mat` ground, is outlined by a hairline rule, and carries a single low shadow (`0 2px 6px rgba(10, 8, 6, 0.5)` dark / `rgba(40, 36, 28, 0.18)` light) that offsets *and* blurs, because a real placard stands off the wall it is bolted to. Recession is the other direction: input fields and the readout panels drop to `--mat`, darker than the placard, so a figure inside reads as a value shown rather than a box to fill.

### Shadow Vocabulary
- **Placard shadow** (`box-shadow: var(--shadow)`): the only shadow in the system. Placards and the settings drawer and the native picker popover use it; nothing else does.
- **Focus wash** (`box-shadow: 0 0 0 2px var(--signal-wash)`): paired with a `--signal` border on focused inputs. Not elevation — a focus ring drawn as a soft signal halo.

### Named Rules
**The One Container Rule.** The placard is the container. A bordered box inside one is a second container doing the same job. Group within a placard by proximity, a label, and at most a floor-tape rule.

**The One Shadow Rule.** There is exactly one shadow value, and it is a token. No hover lifts, no stacked elevation scale, no shadow on a button or a row.

## Shapes

Machined, not soft: 2px (`sm`, badges, set indices, checkboxes, heat cells), 3px (`md`, controls, buttons, icon buttons, the hazard zone), 4px (`lg`, placards). `--radius-full` survives only for genuinely circular marks. The 14px radius this replaced was the rounded-card tracker the direction refuses.

Borders are 1px hairlines in one of the three rule weights. Full-bleed is a recurring silhouette: a placard's head strip and its taped rows extend to the panel edges on negative margins so the rule meets both sides, which is what makes a panel read as stamped rather than as a div with a heading in it. The one repeating pattern in the system is the hazard stripe — a 6px band of -45° yellow-and-black painted into the top of a destructive zone's own background.

## Components

### Buttons
- **Shape:** near-square (3px radius), 40px minimum height, condensed uppercase caps at 0.09em.
- **Default:** raised-placard fill with a strong-rule edge, ink label; hover deepens the fill to `--rule`.
- **Primary:** the signal fill with signal ink — **the one saturated element on a screen, the action you came here to take.** On the Log page it is a full-width 48px bar at thumb height.
- **Danger quiet / Danger:** `is-danger-quiet` arms a destructive action (red label, no fill), `is-danger` commits it (solid red, bone label). There are no dialogs; the arm/commit pair replaces them.
- **Quiet:** transparent with ink-2 label, hover reveals the raised fill.
- **States:** `:active` translates 1px down (a key press, not a lift). `:focus-visible` is a 2px signal outline offset 2px, everywhere. Disabled is 0.38 opacity, 0.28 for icon buttons.

### Cards / Containers — the Placard
- **Corner:** 4px. **Background:** `--placard`. **Border:** 1px `--rule`. **Shadow:** the placard shadow. **Padding:** 20px.
- `.placard > :is(h1,h2):first-child` **automatically becomes a head strip**: bleed to the panel edges on negative margins, 12px/20px padding, condensed caps, a rule underneath. That selector cannot reach a heading wrapped in a header row, so a placard whose title needs an action beside it must build its own strip.
- `.placard-footer` closes a placard with the **floor-tape rule**: a hairline across the panel with a 32px × 2px signal stub at its left head. Horizontal only.
- A quiet qualifier beside a head-strip title (`.title-qualifier`) drops out of the signage voice into regular sans at 14px and never wraps mid-phrase.

### Inputs / Fields
- **Style:** recessed `--mat` fill, 1px `--rule-strong` edge, 3px radius, 40px minimum height. The 11px condensed label sits above in ink-3.
- **Focus:** border goes signal, plus a 2px signal-wash ring. No default outline.
- **Readout field:** 48px minimum, 40px numerals, unit stamped in condensed caps at the panel's bottom right like a mark on a gauge. Spinners are stripped. **The placeholder is an em dash at readout scale**, never a dimmed zero — at 40px in a dim room a placeholder "0" is indistinguishable from a logged value, and solving it by dimming solves it by making it invisible.

### Navigation
- Sticky header on the mat ground with a rule beneath, condensed uppercase tabs at 14px, each holding a 40px target. Default ink-2, hover ink.
- **The active tab is marked by a painted floor-tape stub** — a 2px signal bar under the label — not by coloured text, because the signal is a fill and yellow type on the mat fails contrast in light.
- Settings is a right-side drawer anchored to the app column's right edge, sliding 250ms with a backdrop fade; the theme toggle lives inside it, deliberately not in the nav.

### The Hazard Zone
`.hazard-zone` marks an *armed* destructive action — the moment between "delete" and "really delete". Barricade tape is painted into the element's own background (a 6px repeating -45° band of signal and signal-ink across the head, `background-size: 100% 6px`), not laid over it as a pseudo-element, so the striping is a property of the surface rather than a tab stuck to it. It runs across the head, never down the side: a thick coloured bar on the left edge is the side-tab tell this world has no business wearing.

### The Stamp (signature)
The signature interaction. A logged set does not fade in and vanish — it lands washed in signal with its index badge filled solid, **holds 2.6s**, then releases over the last quarter of that span (`cubic-bezier(0.16, 1, 0.3, 1)`, one 3px lateral settle in the first 6%). The hold is the point: mid-set in a dim room, a 200ms confirmation is one you blink through. The JS timer that flags the row runs the identical 2600ms — change one and change the other, or the row goes dark while the state still says it is new. Its reduced-motion branch **drops the travel and keeps the lit state**, because the hold is information, not decoration.

### Motion vocabulary
Two gestures only. **Stamp**: the 2.6s hold above. **Tape-pull**: the 250ms drawer slide. Everything else is a 0.12-0.15s colour or transform tint on hover/focus, which is not motion so much as responsiveness. Every animation has a `prefers-reduced-motion` escape, including the chart series, which read the preference in JS because they animate from mount and know nothing about CSS media queries.

## The Brand Mark

**The mark is ink, and that is the whole decision.** It is a loaded bar — a horizontal bar, a tall plate and a
shorter collar on each side, sleeve ends running past the outermost plate — drawn as machined rectangles at the
same 2-4px radius everything else bolted to this wall carries. Its geometry lives in `client/scripts/brand.ts`
and every shipped rendition is generated from it.

**The Mark-Carries-No-Signal Rule.** The mark was yellow once, and it was the clearest possible breach of the
Signal-Is-A-Fill Rule: a coloured object floating on transparency with no ink on it, which is the one
construction that rule exists to forbid. In the header it sat about 200px from the nav's active floor-tape
stub — two yellows in one 40px strip, one encoding "you are here" and one encoding nothing, the decorative one
four times the area. The mark is bone on charcoal now. Yellow stayed behind, where it means something.

**The Icon Is The App's Own Surface.** The home-screen tile is `--mat-900` full bleed with the mark in `--bone`:
literally what you see when the app opens. It is not a white tile, not a tinted one, and not a coloured field —
it is a placard. This also happens to be what makes the icon correct everywhere at once: bone on charcoal is
10.8:1, which holds on a light wallpaper and a dark one, in a light tab strip and a dark one, and under Android's
themed-icon tint where hue is stripped and only value survives.

**The Small Forms Are Drawn, Not Scaled.** 16px and 32px are authored on their own pixel grids. At 16px a
512-unit bar lands on a fraction of a pixel, antialiases to a grey ghost, and leaves two disconnected blobs —
a mark can have a form and still not have a *small* form. The 16px rendition drops the collars; they are noise
at that size, not detail.

**The Safe Zone Is A Circle.** Android masks crop to a circle of 80% diameter — radius 204.8 on a 512 canvas.
A bounding box cannot see that constraint: a mark whose box measures a reassuring 79% has its corners out at
radius 286. Measure corner distance from centre, and keep it under 204.8. The current mark sits at 175.56.

## Do's and Don'ts

### Do:
- **Do** check `R ≥ B` on any new step of the `mat-*` ramp before adding it. One illuminant is a measurable invariant, not a mood.
- **Do** make yellow a filled area with `signal-ink` on it. If you want yellow type, you want a fill instead.
- **Do** pick the right rule weight: `--rule` to feel a boundary, `--rule-row` to divide rows, `--rule-strong` for an edge you must hit.
- **Do** set numbers in Barlow with tabular figures, and labels in Barlow Condensed caps at 0.09em.
- **Do** divide regions inside a placard with a floor-tape rule and open space; use `.section-break` when a page changes register.
- **Do** give every animation a `prefers-reduced-motion` branch that keeps the *information* and drops only the movement.
- **Do** keep tap targets at 40px minimum, 48px for primary actions, and check the layout at 320px. The calendar's
  day cells are the one forced exception (~37px at 320px): a seven-column grid of fluid squares cannot reach 44px
  on a 320px screen at any gutter.
- **Do** re-solve *both* constraints together when touching the `--heat-*` ramp. It carries two at once: adjacent
  levels must be distinguishable, and the day numeral must clear 4.5:1 on every fill. In dark, bone ink clears
  4.5:1 only up to ~0.40 alpha and the dark signal ink only from ~0.55, so **the ramp has to skip the band between
  them** — a level sitting at 0.5 leaves the numeral at 3.81:1 with no ink that can rescue it. Levels 1-2 stay
  under 0.40 and take `--heat-ink-low`; 3-4 clear 0.55 and take `--heat-ink-high`. Light has no ink constraint
  (both heat inks are dark there) and is spread purely for even steps.
- **Do** reuse the shared primitives in `index.css` rather than redefining borders, radius, shadow or focus rings per component.
- **Do** theme the browser's own surfaces — selection, caret, scrollbar, focus rings, underline offset. Left alone they ship a blue highlight from no world at all.

### Don't:
- **Don't** nest a bordered box inside a placard. That is a second container doing the first one's job.
- **Don't** use yellow as decoration, a brand accent, or a chart series. It encodes state or it does not appear.
- **Don't** introduce a second light temperature — no cool grey beside a warm one, no blue-white on bone.
- **Don't** raise a radius above 4px. Soft cards are the world this direction refuses.
- **Don't** run a coloured bar down the left edge of a panel; hazard striping is a head band, and a side tab is a different, worse idiom.
- **Don't** put a number in the condensed voice, and don't put signage type on body prose.
- **Don't** add a second shadow value or a hover lift. There is one shadow token and it belongs to placards.
- **Don't** ship a confirmation shorter than the stamp's hold for a mid-set action, and don't dim a placeholder into invisibility to solve a legibility problem — change its form instead.
- **Don't** link fonts, icons or art from the network or from `public/`. Anything not bundled and precached is missing in the basement.
- **Don't** add a confirmation dialog. Destruction is armed with a hazard zone and committed with a red button.

## Known gaps

Recorded honestly rather than papered over. This build shipped at the scope of eleven reviewed findings across three rounds, not as whole-surface approval. Two things remain unfunded and are **not** part of the system: the quality-bar world's perforation, print-grain and misregistration devices were never implemented, so no rule here describes them; and the 480px column leaves the desktop margin empty at 1280px, which is the current behaviour rather than a considered desktop layout. A later pass should treat both as open, not as settled decisions to preserve.
