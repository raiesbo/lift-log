---
target: the favourites system (design and implementation)
total_score: 21
max_score: 40
na_heuristics: 
p0_count: 0
p1_count: 3
target_identity: "file:/Users/raiesbo/Projects/lift-log/client/src/pages/Exercises.tsx"
target_fingerprint: "sha256:fd73e08fdbcb671bb742ad14b5829c36e11a48484df35dee0a63643de48cd3ff"
target_path: /Users/raiesbo/Projects/lift-log/client/src/pages/Exercises.tsx
timestamp: 2026-09-20T19-47-30Z
slug: client-src-pages-exercises-tsx
---
**Method: dual-agent** (A: design review, isolated · B: detector + mechanical evidence, isolated). Browser automation unavailable — nothing rendered; pixel figures are arithmetic over tokens and CSS, and the occlusion count is a re-measurement of the SVG geometry in the parent context.

# Critique — the favourites system

## Design Health Score

| # | Heuristic | Score | Key Issue |
|---|-----------|-------|-----------|
| 1 | Visibility of System Status | 2 | Toggle feedback is an untransitioned ink-tone swap (0ms) in an app whose confirmation law is a 2.6s hold; `data.exported` never names favourites |
| 2 | Match System / Real World | 2 | Five-point rating star in a world of bolted placards; Spanish `Marcar Sentadilla como favorito` mis-genders much of the catalog |
| 3 | User Control and Freedom | 2 | Un-starring from the drawer removes the card under the thumb, reflows the grid, kills focus, no undo |
| 4 | Consistency and Standards | 3 | Strong primitive reuse, but the only state encoded by ink tone rather than a fill, and the only one with no motion |
| 5 | Error Prevention | 2 | `.exercise-library-grid` `padding-top: 0` — first-row 40px stars share an edge with the 48px summary; a high miss collapses the drawer |
| 6 | Recognition Rather Than Recall | 2 | Star exists only on library cards inside drawers shut on arrival; the Log page never mentions favourites |
| 7 | Flexibility and Efficiency | 3 | Genuinely the accelerator; loses a point because it cannot be created from the surface it accelerates |
| 8 | Aesthetic and Minimalist Design | 2 | Star lands on ink in 21 of 91 drawings, including every pair the drawings exist to tell apart |
| 9 | Error Recovery | 2 | `backup.badFavorites` is specific; but `applyBackupFavorites` runs after `restoreBackup` and can throw — "Import failed" over a replaced log, no reload |
| 10 | Help and Documentation | 1 | Three strings; `exercises.intro` untouched; nothing says what the star does or where the result appears |
| **Total** | | **21/40** | **Acceptable — significant improvements needed** (bottom of band) |

No heuristic n/a.

## Design Specificity Verdict

Category-interchangeable, with one authored decision inside it. The glyph is a rounded five-point rating star in a system whose law is machined 2/3/4px corners; the one product-specific decision ("bone, not signal") is a subtraction with nothing put in its place — no tape stub, no head strip, no stamp; and the toggle has no motion at all in an app that documents "don't ship a confirmation shorter than the stamp's hold".

Deterministic scan: `detect.mjs` exit 0, zero findings on Exercises.tsx / ExerciseOptions.tsx / icons.tsx and across pages+components. Proven non-vacuous by canary (fired on bounce-easing; ignored hardcoded hex, 11px font-size, 20x20 target) — so `[]` means "no regex-detectable anti-patterns", not "no design defects". Hand-checked token bypass: zero literals introduced. Lint, typecheck, 204 tests pass.

Visual overlays: none — no browser available. The CSS comment claiming the card corner is "empty ink-wise" was never verified by rendering, and is false by geometry.

## Overall Impression

The plumbing is better than the product. Persistence contract, ordering rule and duplicate-option reasoning are considered and durable. The feature is a star bolted onto a page the target user rarely opens, that cannot be created where it is needed, confirms nothing, and sits on the one thing the library page exists to show. Biggest opportunity: put the toggle in the Log page's picker head.

## What's Working

1. `favoriteExercises` orders by the catalog, not by recency, and both surfaces go through the one function; filtering the catalog is also what drops unknown ids for free.
2. The duplicate-listing decision — favourite emitted in both groups, leaning on native `<select>` resolving a duplicate value to the first match — keeps browse-by-muscle complete.
3. `currentFavorites` / `applyBackupFavorites` as a pair with `undefined != []`, both backup paths calling both halves, format version correctly held at 2.

## Priority Issues

### [P1] No entry point on the surface it exists to accelerate
The only moment a lifter knows "this is one of my five lifts" is mid-set on the Log page. From there favouriting costs: leave Log, go to Exercises, recall the muscle group, open the drawer, scan 17 tiles, hit a 40px corner. The friction the feature removes, charged as its entry fee.
Fix: a star `.icon-button` in the Log page's existing field-head row toggling the selected `exerciseTypeId`; name the star in `exercises.intro`.
Suggested command: /impeccable onboard

### [P1] The star sits on the ink that distinguishes near-identical exercises
Mapped through both 8px paddings the button occludes roughly canvas x 97-128, y 0-31. A segment-level scan of all 91 drawings finds 21 with ink under it: pull-up AND assisted-pull-up; lat-pulldown AND straight-arm-pulldown; all four smith-machine variants; overhead-press, face-pull, cable-crossover, tricep-pushdown. (A looser box gives 38-43.) The drawings exist so near-identical names are distinguishable; the differentiator is the apparatus, drawn at the top.
Fix: move the star to the card's bottom-left beside `.equipment-badge` (empty across all 91), or replace the glyph with the system's tape stub full-bleed across the cell head. Delete the false comment.
Suggested command: /impeccable layout

### [P1] Un-starring reflows the grid under the thumb, kills focus, has no undo
(a) grid `padding-top: 0` puts first-row stars flush against the summary hit area — a high miss collapses the drawer. (b) the card unmounts instantly, so the second of two consecutive taps lands on a different exercise. (c) the activated button unmounts; focus falls to body and the aria-pressed change is never announced.
Fix: `padding-top: var(--space-2)`; keep an un-starred card in place (dimmed, hollow star) until the drawer collapses or the route changes.
Suggested command: /impeccable harden

### [P2] Copy and status reporting
`Marcar {exercise} como favorito` mis-genders feminine catalog entries and is an imperative on a control reporting aria-pressed. Export and sync enumerate workouts/sets/routines and never name favourites — the app's one "here is what travelled" moment, silent about a new data class.
Fix: `Marcar como favorito: {exercise}` and the same noun-form shift in English; add favourites to both count strings.
Suggested command: /impeccable clarify

### [P2] Nothing confirms the toggle
`--ink-3` outline to `--ink` fill on an 18px glyph, 0ms, in a dim room at arm's length is a change you can miss — so you tap again and turn it off. The app owns a 2.6s stamp and a LiveAnnouncer; neither is used.
Suggested command: /impeccable animate

## Persona Red Flags

Casey (Distracted Mobile): favouriting lives at the top of a second page, behind a closed drawer, on a 40px corner in the hardest one-handed quadrant; the first favourite mounts a ~180px placard above the scroll position; two consecutive un-stars hit the wrong second item; confirmation has no duration.

Sam (Accessibility-Dependent): un-starring destroys the focused element and announces nothing; Spanish VoiceOver reads an instruction contradicting the state; every favourite is announced twice in a 166-option picker. Plus: `.icon-button:focus-visible` uses `outline-offset: 2px` and the grid's column-gap is 0, so a focused star in the left column paints ~4px onto its neighbour — the hazard the file already solves for the card with `outline-offset: -2px`.

Riley (Stress Tester): 91 favourites eagerly inline a second copy of the art on a page whose lazy-build exists to prevent that; a restore on a full disk replaces the log, throws on the favourites write, says "Import failed" and never reloads; two tabs have no `storage` listener.

## Minor Observations

- `...(favorites ? ...)` is truthiness standing in for an `undefined` check on a field whose contract is absent-vs-empty.
- Star colour keys off `[aria-pressed='true']` in CSS; the fill keys off a React prop in icons.tsx — one state, two sources of truth.
- `writeFavorites` is unguarded; `lib/storageError.ts` exists for exactly this. Pre-existing pattern, fourth instance.
- `favoritesOpen` resets to true on every mount; on a constantly-resumed PWA a user's collapse is undone by a remount.
- The Favorites optgroup carries no marker tying it to the control that creates it.
- Disagreement with Assessment A: it claims ExerciseOptions re-reconciles 83-166 options per keystroke for lack of `memo`. The React Compiler is enabled (`reactCompilerPreset()` in vite.config.ts) and memoizes the element; treated as a false positive. The eager grid at high counts is real.
- No test covers the duplicate emission, the ordering, or the empty-means-absent gate.

## Questions to Consider

1. Why is the star not on the Log page?
2. Yellow was rejected because a grid of yellow stars spends the signal — why a grey star rather than a different object (tape stub, head strip, stamp)?
3. Does this product have its own word for "the five things I actually do"?
4. Platform reasoning solved the duplicate `<option>` for the machine. What solved it for the person scrolling past "Bench Press" twice?
5. Is the 2.6s hold the confirmation law or only the Log page's habit?
6. Could the drawer have been cut entirely, leaving the optgroup?
