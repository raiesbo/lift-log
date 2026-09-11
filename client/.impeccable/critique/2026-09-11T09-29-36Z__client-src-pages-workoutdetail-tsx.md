---
target: the new inline set correction and retroactive logging
total_score: 23
max_score: 40
na_heuristics: 
p0_count: 1
p1_count: 3
target_identity: "file:/Users/raiesbo/Projects/lift-log/client/client/src/pages/WorkoutDetail.tsx"
timestamp: 2026-09-11T09-29-36Z
slug: client-src-pages-workoutdetail-tsx
---
**Method: dual-agent** (A: design review · B: detector + measured browser evidence), both isolated, spawned in parallel, neither seeing the other. One deviation: B finished first, so detector evidence entered the synthesis context before A's design read. A itself was unanchored — it never saw B. Not a degraded run; both ran as real sub-agents.

# Critique: inline set correction + retroactive logging

## Design Health Score

| # | Heuristic | Score | Key Issue |
|---|-----------|-------|-----------|
| 1 | Visibility of System Status | 2 | The stamp — the system's entire confirmation vocabulary — fires offscreen on the day page. Measured at `top: -419px` on an 18-set day. No `aria-live` on any mutation. |
| 2 | Match System / Real World | 3 | Strong voice (`· catching up`). But the editor drops `kg`, and in a comma-decimal locale the field reads `142,5` beside a row reading `142.5kg`. |
| 3 | User Control and Freedom | 3 | Escape, cancel, edit-in-place, any past day writable. No undo on delete; focus dumped to `<body>` on all three exits. |
| 4 | Consistency and Standards | 2 | Cancel `✕` is the same glyph, column and colour as the destructive remove `✕` 5px below it. Form above the list on Log, below it on the day page. |
| 5 | Error Prevention | 2 | Typing `80`→`8` saves and plays the 2.6s celebratory stamp. The cancel/delete adjacency is the highest-consequence in the app. |
| 6 | Recognition Rather Than Recall | 2 | Two unlabeled, unitless boxes; "left = weight" is recall from the row that just vanished. |
| 7 | Flexibility and Efficiency | 3 | Tap-the-figure is the fastest correction pattern available; Enter-to-save works. No way to reach a date except paging month by month. |
| 8 | Aesthetic and Minimalist Design | 2 | Token discipline airtight, but the editor drops the world's devices and the empty day page spends ~330px on an empty placard. |
| 9 | Error Recovery | 2 | Validation blocks bad writes and preserves the draft, but every message is Chrome's unthemed native bubble. Tapping a future cell does nothing. |
| 10 | Help and Documentation | 2 | Empty states instruct well. Nothing indicates a figure is tappable or which squares are live. |
| **Total** | | **23/40** | **Acceptable** — significant improvements needed |

## Design Specificity Verdict

Half-authored. The reasoning is unmistakably this product's; the rendering is where any tracker would have landed.

The decisions are Rack Placard decisions: the figure *is* the control, taking the row's own −8px inset and 2px corner so its hover band lands on the rectangle the stamp washes. No pencil icon, no swipe-to-reveal. The route was re-keyed to `:date` because a day you never trained has no row to name. The backfill form deliberately refuses `.readout` with a written reason.

But the editor renders as two unlabeled number boxes, a 14px `×`, a ✓ and a ✕ — the default inline-edit pattern of every CRUD table on the web, dropped into a placard. And the heatmap conversion shipped with zero design applied: `CalendarHeatmap.css` is untouched in the diff.

The prose in the source files is a 4/5. The pixels are a 2/5.

**Deterministic scan:** `detect.mjs` over the five changed TSX files returned 0 findings, exit 0. Verified non-silent via `--no-config`, config inspection, and a synthetic positive control. Co-located CSS also clean; hand-greps confirm zero literal colours and zero literal radii.

**Visual overlays:** none available — headless session, no native browser tool, no human-visible tab to inject into. CLI scan plus measured browser evidence is the fallback signal.

## Overall Impression

The engineering is the best part of this feature and the design is the unfinished part. Every hard problem — route key, write-time row creation, the `dayDate` render guard, the shared parse — is solved with care. Then the two things a user actually touches, the editor row and the calendar, shipped without a design pass.

Biggest opportunity: the release's headline capability is invisible. Nothing says a square is openable or a figure tappable. Both are gated on `:hover`, which `client/CLAUDE.md` forbids by name.

## What's Working

- **The figure is the control, occupying the stamp's own rectangle.** One tap on the thing you're already looking at — the only real implementation of PRODUCT principle 3 seen here.
- **The route key is the feature.** `/history/:date` is the only address that can name a day with no `Workout` row; write-time row creation keeps `hasWorkoutsBefore` honest; the `dayDate === date` guard prevents a wrong frame on the most dangerous screen.
- **Robustness is real.** Blank reps blocked, negative weight blocked, draft preserved when a different row is deleted mid-edit, reduced motion honoured, zero console errors across five routes in both themes, zero horizontal overflow in all twelve width/state combinations.

## Priority Issues

### [P0] The calendar's tappability has no visual affordance
Cells 1–11 are `<button>`, 12–30 are `<div>`, computed styles identical in both themes. Only `cursor: pointer` and a `:hover` outline differ. Light-theme ramp measured at 1.01:1 between unlogged and lightest-logged, leaving a 1.89:1 ink shift to carry "did I train that day".
**Why:** hides the entry point to the entire release. A first-timer taps a future day, gets nothing, concludes the calendar is decorative.
**Fix:** `--rule-strong` hairline on openable level-0 cells, or reduced-opacity fill on future cells; mark today with a signal stub; widen the light heat ramp; label future cells.
**Command:** `/impeccable colorize`, then `/impeccable adapt`

### [P1] The stamp fires offscreen on the day page
18-set day at 390×844: stamped row at `top: -419px` after ADD SET. Structural — form above the list on Log, below it here, so the list grows away from the button.
**Why:** the lifter reconstructing Tuesday on Thursday night gets confirmation for none of six sets. The journey this release exists to serve has no feedback loop.
**Fix:** `scrollIntoView({ block: 'center' })` after `addDaySet`, or move ADD A SET above SESSION on this route.
**Command:** `/impeccable layout`

### [P1] The cancel ✕ sits five pixels from an unconfirmed, irreversible delete ✕
Cancel at `(301, 591, 32×32)`, next row's remove at `(293, 628, 40×40)`. Same glyph, class, colour. One backs out of an edit; the other permanently deletes a different set.
**Why:** a one-handed miss of six pixels destroys a record reconstructed from memory. The no-dialog policy was written for a 40-second-old set and inherited by a three-week-old one without being re-asked.
**Fix:** distinct glyph or condensed-caps text for cancel; clear the neighbouring delete column by `--space-4`.
**Command:** `/impeccable harden`

### [P1] The commit action carries no signal at rest
Computed `.set-edit-confirm` background is `rgba(0,0,0,0)`. Yellow arrives only on `:hover`, which never fires on a phone.
**Fix:** fill confirm `--signal`/`--signal-ink` at rest at 40px; demote cancel to quiet weight. Also resolves the adjacency issue above.
**Command:** `/impeccable bolder`

### [P2] The editor loses the unit and both labels, and clips its own digits at 320px
Inputs are 48.5px at 320px with `scrollWidth > clientWidth` while typing — you cannot see the number you are entering. Focus dumped to `<body>` after save, cancel and Escape.
**Fix:** stamp `KG` into the weight field as `.readout` does; add `--ink-3` micro labels; return focus to the `button.set-value-edit` the editor replaced.
**Command:** `/impeccable clarify`, then `/impeccable audit`

## Where the two assessments disagreed

- A called the 33px heat cell a regression from making cells buttons. B refutes it: `CalendarHeatmap.css` untouched, size is `aspect-ratio`-driven, cells were always that size. Not newly small — newly load-bearing.
- A judged tap targets against 40px, B against 32px. `DESIGN.md` says "40px minimum"; `client/CLAUDE.md` says "never smaller than `--space-8`". The project's own docs disagree; resolve before citing either.
- The light-theme focus ring is a real WCAG 1.4.11 failure (raw `--signal` at 1.06:1 against the field fill) but lives in the shared `.control:focus-visible` primitive and predates this change. `--signal-line` is the system's own answer and isn't used.
- `client/CLAUDE.md` claims "the editor's two actions… the one place in the app". There are three 32px controls in that row, including the trigger.

## Persona Red Flags

- **Casey (distracted mobile):** 33px heat cells at 320px; 32×32 cancel with 5px clearance from a 40×40 delete of the same glyph; no undo, no confirmation.
- **Sam (accessibility-dependent):** focus to `<body>` after every exit; the only `aria-live` in the app is the settings backup hint, so the stamp does not exist for a screen reader; unlabeled future cells; 1.06:1 light focus ring.
- **Jordan (first-timer):** the release is invisible — nothing marks a figure tappable or a square openable.
- **The lifter reconstructing Tuesday on Thursday night:** six sets, zero confirmations, scroll up after each to verify, 83-item select reopened each time, no BROWSE ALL on this page.

## Minor Observations

- Future-day and invalid-date states are both titled "Workout" and never name the date asked for.
- Tapping today's cell lands on a degraded Log page — no readouts, no plan checklist, no last-session card.
- Empty day page spends ~330px on an empty SESSION placard above the form you came for.
- Stray double blank line in `CalendarHeatmap.css`.
- Enter-to-save from the reps field works; nothing surfaces it.
- Tightest passing contrast: light placeholders 4.68, dark `.set-badge` 4.70. Little headroom.
- `· catching up` / `· today` is good voice. Keep it.

## Questions to Consider

1. If the figure is the control, why is the editor a different object from the figure?
2. Is the stamp a confirmation of correctness, or only of receipt? It fired identically for `105 → 110` and `80 → 8`.
3. The no-dialog policy was written for a set logged forty seconds ago. Does it survive one logged three weeks ago?
4. What is "today" on this calendar? It is the writable/plannable boundary and the one unmarked square.
5. Why are the Log page and the day page the same page?
