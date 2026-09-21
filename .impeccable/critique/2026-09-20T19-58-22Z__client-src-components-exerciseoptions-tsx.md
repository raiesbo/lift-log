---
target: the exercise dropdown on the Log page
total_score: 23
max_score: 40
na_heuristics: 
p0_count: 0
p1_count: 3
target_identity: "file:/Users/raiesbo/Projects/lift-log/client/src/components/ExerciseOptions.tsx"
target_fingerprint: "sha256:0690739ff1105f4d675a674d7119008d76eb97d7adecfa9567272fbaf7173f60"
target_path: /Users/raiesbo/Projects/lift-log/client/src/components/ExerciseOptions.tsx
timestamp: 2026-09-20T19-58-22Z
slug: client-src-components-exerciseoptions-tsx
---
**Method: dual-agent** (A: design review, isolated · B: detector + mechanical evidence, isolated). Browser automation unavailable — nothing rendered. Pixel, row-count and gesture figures are arithmetic over tokens, CSS and the catalog; platform picker behaviour stated with confidence levels, not tested.

# Critique — the exercise dropdown, Log page

## Design Health Score

| # | Heuristic | Score | Key Issue |
|---|-----------|-------|-----------|
| 1 | Visibility of System Status | 2 | Changing exercise announces nothing, silently wipes a typed weight, and reflows the form 24-48px under the thumb when the last-session card resolves |
| 2 | Match System / Real World | 3 | Muscle taxonomy + equipment suffix is how lifters index movements; truncation cuts before the distinguishing word |
| 3 | User Control and Freedom | 3 | Native picker gives a free Cancel and one reversible mutator; no undo for the weight the change destroyed |
| 4 | Consistency and Standards | 3 | One component behind all four pickers, correctly labelled; ships two different option layouts across engines |
| 5 | Error Prevention | 2 | Default is EXERCISE_CATALOG[0].id (Bench Press) on every cold start and route return; reps never cleared, so a stale rep count rides a mis-select |
| 6 | Recognition Rather Than Recall | 1 | 91 movements behind a closed one-line control: no search, no recency, none of the 91 drawings inside the picker |
| 7 | Flexibility and Efficiency | 2 | Four accelerators exist, three live off this control; Favorites moved this 1 -> 2 and that point is the honest measure of what it bought |
| 8 | Aesthetic and Minimalist Design | 3 | Restrained and correctly ranked below ADD SET; equipment term repeats on all 91 rows |
| 9 | Error Recovery | 2 | A mis-select costs the whole scroll again; once logged, the exercise cannot be corrected at all |
| 10 | Help and Documentation | 2 | log.empty is real help; nothing explains "Browse all" or where the Favorites group came from |
| **Total** | | **23/40** | **Acceptable — lower half** |

Whole logging surface scored 26/40 on 2026-09-12; 23 here is consistent with this being the weak organ of a strong page.

## Design Specificity Verdict

Category-interchangeable, and the Favorites optgroup did not change it — a palliative on the same structure.

The frame is authored: the unframed 40px drawing bolted to the same --space-10 token .control takes for min-height, at full --ink because a dimmed currentColor compounds to 2.50:1, under the 3:1 a non-text graphic must hold. Then you tap it and the world drops out: the entire @supports (appearance: base-select) block — 72 lines styling every option, every group head, the ::picker(select) popover, the suppressed ::checkmark, the right-flushed equipment — is Chromium-only. On an installed iPhone PWA none of it executes; what opens is a grey UIKit wheel showing 5 of 98 rows. The only part of this control that was designed is the part the target user never sees. And zero of the app's 91 drawings appear inside the picker — they appear after you commit.

Deterministic scan — and a meta-finding: detect.mjs returned exit 0 on the TSX targets and on index.css, but checkSourceDesignSystem bails unless a design system resolves, and client/package.json with no DESIGN.md beside it is treated as a project boundary, so the root DESIGN.md never reaches anything under client/. Probed: client/src/index.css -> null; repo root -> {present:true}. The same canary returning one finding inside client/ returns three at the root. The four token rules (colour, radius, font-size, font) are structurally disabled across the entire client tree; contrast/tap-target/overflow rules are browser-engine-only and never ran. Exit 0 means "no bounce easing, no glow, no marquee, no overused font" and nothing more. A DESIGN.md inside client/ would switch four real rules back on.

Visual overlays: none. No browser, no injection.

## Overall Impression

The most-repeated decision in the product — 1 of 91 movements, one hand, ten seconds — is a stock native select in the least reachable third of the screen, opening a picker that erases the app for six seconds. Everything around it is excellent. The control itself has one navigation mode: scroll. The opportunity is not styling the picker; it is replacing the scroll with three typed letters and putting the 91 drawings where the choosing happens.

## What's Working

1. The 40px md drawing and its three reasoned decisions (token bolt, no frame, full --ink for contrast).
2. ExerciseOptions as one component behind four pickers, with the emptied-optgroup guard, the exclude invariant, and the separator kept inside .option-equipment so the two engine paths cannot render different text.
3. The last-session card and the [exerciseTypeId+createdAt] index that made it cheap — the decision input a lifter needs mid-set, which most trackers bury in a history tab.

## Priority Issues

### [P1] 91 items behind a linear scroll — no search, no recency, no drawings in the picker
Reaching "Leg Press" from the default passes 34 rows / ~1,568px: 4-6 gestures on an iOS wheel showing 5 of 98 rows, app off screen, ~6 of the 10 seconds. Cognitive-load checklist 4 of 8 failed (chunking — Legs holds 21; minimal choices — 91; working memory; progressive disclosure). Favorites adds a layer rather than deferring one: 105 rows, each favourite emitted twice.
Fix — the Rack Board: a panel opening inside the placard beneath the control (no overlay, no portal, no focus trap; the OS wheel is currently the one modal in the product). Row 1 a 40px filter over a pure lib/exerciseSearch.ts (NFD-folded match across English name, localized name, equipment, muscle; prefix > word-prefix > substring; ties by catalog order; 91 strings, linear, offline). Rows are 48px buttons carrying the 32px sm drawing + name + badge — art already in the launch chunk, zero new bytes. Empty filter shows In this session -> Favorites -> Recent 5 -> floor-tape rule -> BROWSE ALL 91, each entry once in its highest list, which retires the duplicate-value problem. role=combobox + aria-activedescendant, Escape restores the prior selection, counts through the existing LiveAnnouncer. Keep the native select on the three desk-and-sofa pickers, which scopes the @supports block to the surfaces it suits.
Suggested command: /impeccable shape

### [P1] The picker resets to Bench Press on every cold start and every route return
Verified: initialExerciseId falls back to EXERCISE_CATALOG[0].id, a useState seed, and Home remounts on route change while the PWA is resumed constantly. Five sets with one calendar glance pays the 34-row scroll twice, silently.
Fix: persist the last selected id in localStorage beside the favourites key. Seed precedence: ?exercise= -> today's plan's next unlogged exercise -> last selected -> catalog[0]. Not in the backup: device chrome, like theme and language.
Suggested command: /impeccable harden

### [P1] A logged set's exercise cannot be corrected in place
Verified: updateWorkoutSet(id, values: SetValues) where SetValues is {weight, reps}; SetEditor renders those two and takes exerciseTypeId only for the announcement. Breaks PRODUCT.md principle 3 for exactly the field this control makes hardest to get right; the remedy is delete-and-retype, which the product refuses elsewhere.
Fix: add the exercise row to SetEditor's stack; optional third field on the write; keep createdAt fixed and reuse the bodyweight-boundary rule rather than rewriting it.
Suggested command: /impeccable harden

### [P2] Two silent physical side effects on the one interaction that matters
(a) selectExercise clears a typed weight on a bodyweight-boundary cross with no message, stamp, announcement or aria-invalid; reps are never cleared, so the lifter must notice which number survived. (b) readLastSession writes its result with no check that the exercise is still selected — a slow query for A can paint A's history under B's name — and the card's 24-48px height change moves ADD SET under a travelling thumb. CLAUDE.md names this bug class and its fix (dayDate in historyStore); this path has no guard.
Fix: announce the clear and hold it in the .field-error slot for the stamp's 2.6s; capture and compare exerciseTypeId around the query; reserve the card's height with an em-dash placeholder.
Suggested command: /impeccable harden

### [P2] Width: 93% of Spanish labels overflow and nothing truncates them
Select text box at 320px is 162px. EN mean 25 chars, ES mean 30.5 (+21.5%). Over the box: 72/91 EN, 85/91 ES; longest ES label is 2.6x the width. grep text-overflow|ellipsis over index.css and Home.css returns zero matches, so WebKit ellipsises and Chromium clips, differently. MAX_CHARS pins seven chrome strings and none of these.
Suggested command: /impeccable adapt

## Persona Red Flags

Casey (Distracted Mobile): picker at y~190-230px on a 390px screen — worst thumb band — while ADD SET sits correctly at the midline; backgrounding loses the selection; ADD SET moves after the picker closes; the fastest path (SessionSets group headings) has no touch-visible affordance, the hover-gated failure this repo's own principle forbids.

Jordan (First-Timer): zero favourites, so the one mitigation doesn't exist for them; the 91 are a wall of unexplained apparatus; the 91 drawings that would answer it are a route away and undiscovered; the escape hatch is deliberately the quietest element in the field.

Sam (Accessibility-Dependent): real credit — every picker carries a real label, the drawing is aria-hidden, the native select gives a fully working keyboard/SR path a naive combobox would destroy, and any replacement must pay that back. But: changing exercise announces nothing while three things change; duplicated favourites inflate the listbox to 98+ with nothing distinguishing the copies; at 200% zoom on a 390px phone the CSS viewport falls to ~195px, below the documented 320px floor.

## Minor Observations

- Catalog count drift: 91 entries; PRODUCT.md says 83 twice and client/CLAUDE.md says "83 entries of dropdown". Only the docs are wrong, but it is the number the argument turns on.
- Two orderings, one enforced: groupExercisesByMuscle derives order from catalog iteration; MUSCLE_GROUPS declares one. They agree by coincidence.
- Closed control 14px, Chromium options 16px — you read the name you are choosing 2px larger than the one you verify.
- readLastSession calls getOrCreateTodayWorkout() on every picker change, for a row loadToday already resolved.
- The .last-session chips show the shape about to be repeated and are inert; making them prefill both fields would cut ~6 keystrokes per set.
- Control and art both compute to exactly 40px — the floor hit precisely, 4px under Apple's 44, 8px under Material's 48, on the first control of the primary flow.
- Chromium option rows are 47.2px, not the "~44px" the comment claims.

## Questions to Consider

1. What changes if the picker IS the drawings?
2. Is the UIKit wheel a dialog you accepted or one you inherited?
3. What would it mean to move those 72 lines of picker design to the surface the app is actually used on?
4. Why is the accelerator the curated one, when recency is already in an index you built for another reason?
5. If the picker opened on what you did ninety seconds ago, how much of this critique survives?
6. You can fix a weight, a rep count and a whole past day in place, but not the exercise. Gap or unexamined decision?
7. If a lifter could type three letters, would you still need seven optgroups?
