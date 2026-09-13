---
target: whole app UX, focused on workout logging
total_score: 26
max_score: 40
na_heuristics: 
p0_count: 0
p1_count: 4
target_identity: "file:/Users/raiesbo/Projects/lift-log/client/src/pages/Home.tsx"
target_fingerprint: "sha256:ee108ab0cef445ef82b6133511dde428b69654cac4206bb399946a3d1f2bc92f"
target_path: /Users/raiesbo/Projects/lift-log/client/src/pages/Home.tsx
timestamp: 2026-09-12T19-49-46Z
slug: client-src-pages-home-tsx
closed: true
---
**Method: dual-agent** (A: design review, isolated · B: detector evidence, isolated). Browser automation unavailable — no rendering inspected, no visual overlay. All pixel/contrast figures are arithmetic over tokens and CSS, spot-verified against source.

# Design Health Score

| # | Heuristic | Score | Key Issue |
|---|-----------|-------|-----------|
| 1 | Visibility of System Status | 2 | `workoutStore` has no loading flag — cold start paints "Nothing logged yet" over a session that exists |
| 2 | Match System / Real World | 3 | "BW" and "volume" never defined for the stranger PRODUCT.md requires you to design for |
| 3 | User Control and Freedom | 3 | Edit-in-place everywhere, but zero undo on set removal |
| 4 | Consistency and Standards | 2 | `SessionSets` diverges on its two hosts; 15 focus rules use raw `--signal`, 1 uses the token that fixes them |
| 5 | Error Prevention | 2 | `80` → `8` saves and plays the celebratory stamp; exercise field wrong by default on cold start |
| 6 | Recognition Rather Than Recall | 2 | 83 exercises, no search, no recents; both recognition aids sit below a list that grows all session |
| 7 | Flexibility and Efficiency | 2 | No "repeat last set" — the most common action in lifting costs two number-pad trips |
| 8 | Aesthetic and Minimalist Design | 4 | Zero literal colours or radii in component CSS, one shadow token, one saturated element per screen |
| 9 | Error Recovery | 3 | Inline validation with `aria-invalid` and preserved drafts; past-dated plan assignment fails silently |
| 10 | Help and Documentation | 3 | Good hints; no first-run orientation, nothing marks a logged figure as tappable |
| **Total** | | **26/40** | **Acceptable — significant improvements needed** |

# Design Specificity Verdict

Authored, emphatically — with one generic organ at the exact centre of the product.

Specificity is provable from source: the em-dash placeholder at 40px (a `0` is indistinguishable from a value at readout scale in a dim room); the 2.6s stamp hold inverting the category's 200ms toast, whose reduced-motion branch drops travel and keeps the lit state; the heat ramp skipping a luminance band because no ink clears 4.5:1 at 0.50 alpha.

Category-interchangeable: the exercise picker. The most-repeated decision in the product — one of 83 movements, one-handed, mid-set — is a bare native `<select>` with seven `<optgroup>`s. No search field exists anywhere in the app.

**Deterministic scan: zero findings across all 87 files.** Assessment B verified the null result by planting violations (detector fired, exit 2), confirmed `.tsx`/`.css` traversal, and confirmed no waivers or `impeccable-disable` comments; a `--no-config` run was identically clean.

The halves agree instructively: the clean scan corroborates the 4 on heuristic 8, but the detector caught nothing Assessment A missed, because every real problem here is a state/timing/sequencing problem, not a markup pattern. Blind spots: `client/index.html` scanned degraded (HTML parser modules absent, regex fallback = undercount), and nothing evaluated computed contrast or resolved custom properties — precisely where the sharpest finding lives.

# Overall Impression

A genuinely well-made app whose reasoning is preserved in the code. The failures are not craft failures — they are fixes that shipped to the secondary surface and were never carried to the primary one. That pattern repeats three times: scroll-into-view, the loading guard, and the set tally all exist in `WorkoutDetail.tsx` and are absent from `Home.tsx`. The archived day page tells you more about your session than the live one does.

Biggest opportunity: the Log page already holds every input needed to open at zero interactions and instead opens on bench-press with the plan below the fold.

# What's Working

1. **The stamp is a designed peak with its reasoning preserved.** 2.6s hold, opposite of category default, derived from a specific claim about the use scene; the two timers that must agree carry a warning on each side. A correction takes the same stamp as a new set.
2. **"The value is the control" is PRODUCT principle 3 implemented, not asserted.** `button.set-value-edit` takes the row's own -8px bleed and 2px corner so its hit band is the band the stamp washes.
3. **The units architecture produces its own reassurance.** One storage unit, conversion at two edges, 4-decimal rounding so 225lb round-trips exactly — and `UnitSetting` states the guarantee in plain language.

# Priority Issues

### [P1] The stamp can fire off screen on the Log page
Verified: `scrollIntoView` exists at `WorkoutDetail.tsx:112` and nowhere else. A new set lands inside its exercise group, so the deeper into a session, the further the confirmation from the button pressed. Same defect the prior critique found on `/history/:date`, fixed there, never backported.
**Fix:** lift the `sessionRef` + `scrollIntoView({ block: 'nearest' })` effect into a shared hook, call from both pages.
**Command:** /impeccable polish

### [P1] Cold start paints "Nothing logged yet" over a session that exists
Verified: `workoutStore` exposes `loadToday` but no `loaded` flag; `Home.tsx:318` branches on `exerciseGroups.length === 0` alone. `TodayPlan.tsx:40` does the same on `routines.length === 0` — and `planStore` has a `loaded` flag `TodayPlan` is never given. First frame of the primary surface, dozens of times per session.
**Fix:** add `todayLoaded` to `workoutStore`; pass `planStore.loaded` into `TodayPlan`; fix `Plan.tsx:128` (gates Routines empty state on `loaded`, not Scheduled).
**Command:** /impeccable harden

### [P1] Focus effectively invisible in the light theme, every control, every page
Verified by grep: 15 rules draw `outline: 2px solid var(--signal)`; exactly 1 `focus-visible` rule uses `--signal-line`. Recomputed contrast: `#f5c518` on light field fill `#d5d2ca` = **1.08:1**; WCAG 1.4.11 requires 3:1. `index.css:610` documents this exact problem, cites 1.06:1, and fixes one rule out of sixteen — and `--signal-line` only reaches ~2.12:1.
**Fix:** define a `--focus-ring` token clearing 3:1 against both `--mat` and `--placard` in light; replace all sixteen sites.
**Command:** /impeccable audit

### [P1] An identical set announces once, then goes silent
`LiveAnnouncer` renders into `role="status"` with a deterministic string. 3×5 at 100kg produces the identical string three times; a live region does not re-announce unchanged text. Two of three sets confirmed by nothing, since the stamp is purely visual by design.
**Fix:** include the ordinal — "Logged Bench Press, 100kg by 5 reps. Set 3 today." — more useful and naturally unique.
**Command:** /impeccable audit

### [P2] The Log page opens on the wrong exercise after every resume
`Home.tsx:79` seeds from `EXERCISE_CATALOG[0].id`. Correction to Assessment A: a `?exercise=` search param escape hatch exists and even focuses the weight input, so this is not "every time" — but on cold start and every inter-tab return there is no param, which PRODUCT.md says is the normal way this app is opened.
**Fix:** seed from a chain already in scope at mount: first unfinished plan exercise → most recent set today → last session's exercise → catalog default; route the plan case through `selectFromPlan`.
**Command:** /impeccable shape

# Persona Red Flags

**Casey (Distracted Mobile):** head strip names an exercise she isn't doing; for a frame, a claim she's logged nothing. Right exercise costs scrolling past the whole session or an 83-row wheel. Stamp fires below the fold on exercise four; Home does not scroll.

**Sam (Accessibility-Dependent):** set 1 announces, sets 2 and 3 silent. Light-theme focus border at 1.08:1 against the field's own fill. Counterweight: `aria-invalid` wired, `role="alert"` errors, focus returned to the figure that opened the editor, `inert` drawer, every icon button labelled — above-average a11y work, which makes the two defects worse.

**Jordan (First-Timer):** "BENCH PRESS · Log a set", two em dashes, no page title — Home is the only page with no `.page-head` wall sign. Logs a push-up, row reads `BW × 12`, "BW" defined nowhere. Nothing marks the figure tappable; its only tell is a `:hover` background, which `client/CLAUDE.md` forbids by name.

**Marco (between-sets author, project-specific):** `nextTarget` prefill is excellent, but he must find the plan row to trigger it, beneath a 500px session list. The cheapest path is the hardest to reach. No ending — no tally, no volume, no done.

**Priya (lb + bodyweight, project-specific):** push-ups contribute zero volume until she finds Settings → Bodyweight; nothing on the Log page says so. Cause two taps away, unsignposted.

# Minor Observations

- Two pages, one list, four divergences (loading guard, stamp scroll, tally, title).
- Three Weights Rule collapses in light: `--rule` and `--rule-row` are both `--mat-300`.
- `Plan.tsx:108` past-date assignment fails silently; `assignRoutine` replaces an existing plan with no warning.
- Clear-all-data zone offers no export while the less destructive Import zone says "Export first if unsure."
- A restore never shows what it is about to install, though `parseBackup` has the counts.
- `removeRoutineExercise` destroys a whole set prescription on one unconfirmed tap.
- 2600ms now lives in three places; comments warn about two.
- Prior critique's P0 is fixed. Still standing: offscreen stamp, `80 → 8` celebratory save, no undo on delete, nothing marking a figure tappable.

# Questions to Consider

1. Why does the Log page open on bench-press instead of the next set of the plan it already holds?
2. The plan is the session's agenda and it is the last thing on the page. Should the log grow between the plan and the form?
3. What is the end of a session? There is a designed peak and no designed ending.
4. The no-dialog policy was written for a set logged forty seconds ago. What is the undo story for one logged three weeks ago?
