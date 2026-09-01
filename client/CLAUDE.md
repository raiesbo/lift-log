# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this directory.

## Status

Scaffolded with Vite's React + TypeScript template (via bun) and cleaned of template boilerplate. Routing, the PWA
setup (installable + offline), a first working feature, and a themed design system are in place: the home page logs
sets (exercise + weight + reps) against a Dexie-backed, Zustand-fronted store, grouped by exercise, with an explicit
light/dark toggle. A Plan page holds reusable routines — six ship seeded into the database, and you can build more — and lets you
assign one to a day, which the home page then shows as a done/pending checklist. See "Data model" below before adding anything that touches workouts/sets/exercises, and "Design
system" before adding UI that hardcodes colors, spacing, or font sizes.

## Stack

- **Vite + React + TypeScript**, package manager is **bun** (use `bun install` / `bun add`, not npm/yarn).
- **vite-plugin-pwa** (`generateSW` strategy) makes the production build installable and fully offline — see the
  PWA section below.
- **react-router** (v8, unified `react-router` package — no separate `react-router-dom`) for client-side routing,
  via `createBrowserRouter` in `src/router.tsx`. Chosen over TanStack Router to keep routing low-ceremony (no route
  tree codegen) since nothing else in the stack needs its typed-search-params/loader machinery.
- **Zustand** (`src/store/`) for application state, reading through to/from Dexie — see "Data model".
- **Dexie.js** (`src/db.ts`) as the durable, on-device source of truth for domain data — exercises, sets, workouts.
  Chosen over plain localStorage/localForage because the data is structured/relational.
- **Mobile-first, responsive** design — build layouts for small screens first, then progressively enhance for
  larger viewports.

## Structure

- `src/router.tsx` — route table (`createBrowserRouter`). Routes nest under `AppLayout`; add new pages as children
  of its route so they get the header for free.
- `src/layout/AppLayout.tsx` — renders `<Header />` + `<Outlet />`. The shared shell for every route.
- `src/pages/` — one component per route (e.g. `Home.tsx`), each with its own co-located CSS file.
- `src/components/` — shared UI (`Header`, `SessionSets`, the `*Setting` components), each with its own
  co-located CSS file. Theme is switched from the Settings page (`ThemeSetting`), not the header — there's
  deliberately no toggle in the nav.
- `src/App.tsx` — thin shell that just renders `<RouterProvider router={router} />`.
- `src/index.css` — global reset and the design-system tokens (see "Design system") shared by all pages.
- `src/types/workout.ts` — the domain types (`ExerciseType`, `Workout`, `WorkoutSet`, `Routine`,
  `RoutineExercise`).
- `src/data/exercises.ts` — `EXERCISE_CATALOG`, the predefined exercise list.
- `src/data/routineTemplates.ts` — `ROUTINE_TEMPLATES`, the routines every database is seeded with (one full-body
  plus five muscle-group days). Read only by `db.ts`'s seed; see "Planning" below.
- `src/components/RoutineRow.tsx` — one row of the Plan page's routine list: a `<details>` whose summary is the
  name and whose body is the exercises, so the list shows what's in a routine without navigating to it. Its
  `action` (the edit link) sits *outside* the `<details>`, since a button inside `<summary>` toggles the
  disclosure as a side effect of being clicked.
- `src/assets/exercises/` — one schematic SVG drawing per exercise, keyed by catalog id, rendered by
  `src/components/ExerciseImage.tsx`. See "Exercise art" below before adding or editing a drawing.
- `src/pages/Exercises.tsx` (`/exercises`) — the read-only reference library: every catalog entry as a
  two-column grid of large drawings, grouped by muscle. Deliberately has no "log this" action on a
  card; logging stays on the Log page so there's one path into `getOrCreateWorkoutForDate`.
- `src/db.ts` — the Dexie database (`workouts`, `sets` and `routines` tables) and `seedStarterRoutines`, which
  writes the shipped routines once per database. See "Planning" below before touching the version chain.
- `src/lib/workoutDay.ts` — everything that creates, finds or retires the one `Workout` row for a calendar day:
  `getOrCreateWorkoutForDate`, `assignRoutineToDate`, `releaseWorkoutDay`, `prunePastEmptyWorkouts`. It lives in
  `lib/` rather than in a store because both `workoutStore` (today) and `planStore` (scheduled days) need it, and
  `planStore` also calls back into `workoutStore` — importing the other way round would be a cycle.
- `src/lib/groupSets.ts` — pure helpers over domain data (currently: grouping a workout's sets by exercise).
- `src/lib/load.ts` — what a set's weight *means*: `effectiveLoad` (for analytics) and `formatLoad` (for
  display). See "Bodyweight exercises" below.
- `src/lib/trends.ts` — `progressSeries` charts the best set per day by `ProgressMetric` (`'weight'` or
  `'reps'`). The store picks `'reps'` for bodyweight exercises, since their load is a constant and
  charting it draws a flat line; the chart's title and units follow `historyStore.progressMetric`.
- `src/lib/backup.ts` — export/validate/restore/clear over the Dexie tables, behind the Settings page's
  Data section. The backup also carries the bodyweight setting (optional, so pre-existing backups still
  parse) — without it a restored bodyweight set silently reads as zero volume. **Format version is 2**: routines
  arrived, and a v1 build's `isWorkout` would have accepted a workout carrying `routineId` and written it into a
  database with no `routines` table, so the version gate has to refuse it. `routines` is tolerated as *absent* when
  parsing (v1 files still restore) but is always non-optional on the parsed result — a restore replaces everything,
  so "no routines field" genuinely means "no routines existed".
- `src/store/` — Zustand stores that read/write through `src/db.ts` (`workoutStore`, `historyStore`, `planStore`)
  or `localStorage` (`themeStore`, `settingsStore`).
- `src/pages/Plan.tsx` — the routine library and the schedule. `src/pages/RoutineEditor.tsx`
  (`/plan/routines/:routineId`) edits one routine; there's deliberately no `/plan/routines/new` route — a routine is
  created from a single name field on the Plan page, which then navigates into the editor, so backing out of a
  half-filled form can't leave a junk row behind. The editor has **no Save button**: every change writes through
  immediately, like logging a set does, so there's no unsaved state to lose on a back gesture.
- `src/components/TodayPlan.tsx` — today's plan on the Log page, between the log form and the session list. Its
  done/pending state is derived from `todaySets`, never stored.
- `src/components/SettingsDrawer.tsx` — settings are a right-side drawer, not a page. It's driven by the
  `?settings` query param (opened by the header gear, closed by `AppLayout`), so the browser and Android
  back buttons dismiss it and the underlying route **stays mounted**. `/settings` redirects to `/?settings`
  for old links. Each option is a small self-contained component (`BodyweightSetting`, `ThemeSetting`,
  `DataSettings`); the drawer owns the `.setting-row` / `.setting-row-label` classes in `SettingsDrawer.css`
  that those components style against. `.setting-hint` is **not** one of them — it lives in `index.css`, because
  the Plan page and the routine editor use it for their delete confirmations too.
- Because the drawer doesn't unmount the page behind it, anything whose data depends on a setting must
  subscribe to it reactively — `History.tsx` watches `settingsStore.bodyweight` and refetches. Don't
  "simplify" that dep away; a remount is not guaranteed. `TrendCharts.tsx` deliberately does *not* watch it:
  its series is independent of bodyweight either way (bodyweight exercises chart reps, and the weight
  metric is only used where `effectiveLoad` is a no-op), so a dep there would be dead weight.
- `src/layout/AppLayout.tsx` — puts `inert` on the app shell while the drawer is open, so the browser
  contains focus for us rather than a hand-rolled focus trap, and hands focus back to the gear on close.

## Data model

- Four concepts: `ExerciseType` (a catalog entry — e.g. "Squat", `barbell`/chest), `Workout` (one per calendar
  day, keyed by `date`), `WorkoutSet` (one logged set: `workoutId` + `exerciseTypeId` + `weight` + `reps`), and
  `Routine` (a reusable, ordered list of exercises you can drop onto a day — see "Planning" below).
  There's no separate "exercise performed in this workout" entity — grouping a workout's sets by `exerciseTypeId`
  is a derived view (`groupSetsByExercise` in `src/lib/groupSets.ts`), not stored data, since that grouping carries
  no fields of its own. The home page's "log more exercises" flow is just: pick any `exerciseTypeId` from the
  dropdown and add a set — a new exercise group appears automatically the first time that id shows up today.
- `EXERCISE_CATALOG` in `src/data/exercises.ts` is a static, hardcoded array — not a Dexie table. It's reference
  data the app ships with, not something a user creates, so it doesn't need to be queried or persisted like
  `Workout`/`WorkoutSet` do. Extend it by appending entries (stable, human-readable `id`s — e.g. `'leg-press'` —
  not generated ones, since these ids are hardcoded elsewhere as `<option value>`s and are meant to stay stable
  across catalog edits).
- **Bodyweight exercises**: `WorkoutSet.weight` is always a number, but for exercises with
  `equipment: 'bodyweight'` it means *added* weight (a plate or vest), and `0` means none. The weight input
  is optional for those exercises only, and they render as `BW` / `BW+10kg` rather than `0kg`. Route both
  display and math through `src/lib/load.ts` (`formatLoad` / `effectiveLoad`) rather than reading
  `set.weight` directly, so the two can't drift. `effectiveLoad` folds in the user's bodyweight from
  `settingsStore` so these sets contribute real volume; when that setting is `null` they contribute 0.
  Note this keys strictly off `equipment === 'bodyweight'` — pull-ups, dips and other
  tagged-by-apparatus exercises are deliberately excluded, since people genuinely load those.
- The bodyweight setting is a single current value applied retroactively to all history — there's no
  per-date bodyweight tracking. Analytics read it via `useSettingsStore.getState()` at compute time rather
  than subscribing, so callers must refetch when it changes.
- `getOrCreateWorkoutForDate()` in `src/lib/workoutDay.ts` is the only place that should create a `Workout` —
  route new "log a set for day X" features through it rather than creating `Workout` rows ad hoc. `workouts.date`
  is a unique index, so a second creation path doesn't produce a duplicate, it throws a raw Dexie
  `ConstraintError` into the UI.

## Planning

- A `Routine` is a named, ordered list of exercises. Its entries live in an **embedded array**
  (`Routine.exercises: RoutineExercise[]`), not a join table. That looks like it contradicts the "no
  exercise-in-workout entity" rule above, but that rule turns on *derived vs. authored*: a workout's exercise
  grouping is recoverable from its sets, so storing it would be duplicable state that can drift. A routine's
  exercise list is authored input, recoverable from nothing, so it has to be stored. What the rule does forbid is a
  `routineExercises` table whose rows would carry only `{id, routineId, exerciseTypeId, position}` — an entity with
  no fields of its own, existing purely to model a list. Array order *is* the exercise order; there's no `position`
  field, and no `id` on `RoutineExercise`.
- Keeping it an array of objects rather than a `string[]` is deliberate: `targetSets`/`targetReps`/`targetWeight`
  go on `RoutineExercise` when prescriptions arrive, which is then a pure type change with **no Dexie version
  bump**.
- **A routine holds at most one entry per `exerciseTypeId`.** This isn't taste — `TodayPlan` decides whether an
  exercise is done by checking today's sets for that id, so a repeated exercise would flip both copies off a single
  logged set. The editor's picker excludes what's already in the routine (`ExerciseOptions`' `exclude` prop), and
  `planStore.addRoutineExercise` is the backstop. Lift this only alongside a real key on `RoutineExercise`.
- **The app ships with routines already in the database, not with templates to adopt.** `ROUTINE_TEMPLATES`
  (`src/data/routineTemplates.ts`) is seeded by `seedStarterRoutines` in `db.ts`, and from then on those rows are
  ordinary routines — the UI has no concept of a template, no "add this one" affordance, and nothing marks a
  routine as shipped. A user who opens Plan for the first time has six routines they can schedule immediately.
- **The seed runs exactly once per database**, via two paths that are mutually exclusive by construction:
  `on('populate')` for a database being created, and the `version(5)` upgrade (identical schema, present only to
  carry the seed) for one that already exists — `populate` doesn't fire on an upgrade, and an upgrade doesn't run
  on a database created at v5. That once-ness is the whole design: **deleting a starter routine has to keep it
  deleted**, which a seed-on-every-load would break and only a tombstone table could otherwise fix.
- **A template's id becomes the routine's primary key** (`'full-body'`, not a UUID). That's what lets the seed skip
  ids the database already has — needed because a restored backup can contain them — without carrying a
  provenance field on every routine, and it's why template ids must stay stable: a later build adds entries, it
  never renumbers them. Nothing else keys off the id, so a template dropped from a build simply stops being
  seeded; existing copies are unaffected.
- **Scheduling reuses `Workout`; there is no separate `plans` table.** A planned day is a `Workout` row carrying a
  `routineId`. With sets it's a day you planned and trained; without, it's a plan that hasn't happened yet. One
  plan per day therefore falls out of the existing `&date` unique index, and when you train a planned day
  `getOrCreateWorkoutForDate` finds the row and the sets attach to it — plan and log are linked with no join.
- `Workout.routineId` means **"planned from"** and is deliberately *not* cleared once the day is trained; it's
  provenance. Deleting a routine therefore has to strip the id from **every** workout, past and future
  (`planStore.deleteRoutine`), or `backup.ts` will refuse the next export/import over a dangling reference.
- **Past dates can't be planned** (`planStore.assignRoutine` rejects them; the date input's `min` is only the
  affordance), and `prunePastEmptyWorkouts()` deletes every past workout with no sets on each `loadPlan()`. That
  pruning is load-bearing, not tidiness: `historyStore.hasWorkoutsBefore` decides whether History offers another
  month of paging by counting *workout rows*, not sets — so a skipped plan would leave the "previous month" arrow
  enabled and paging back six months at a time returning nothing.
- Two stores now own `Workout` rows — `workoutStore` (today) and `planStore` (scheduled days). `planStore` calls
  `useWorkoutStore.getState().loadToday()` whenever a mutation lands on today; don't "simplify" that away on the
  grounds that Home remounts on route change. It does today, but that's incidental.

## Design system

`src/index.css` defines a small two-layer token system — primitives, then semantic aliases that remap per theme —
in the spirit of Apple HIG (systemBlue-style accent, tight heading tracking, native `-apple-system` font stack) and
Vercel's Geist (neutral gray ramp + semantic light/dark mapping, restrained shadows). The goal: no component CSS
file should ever contain a literal color, spacing, radius, or font-size value — only tokens.

- **Primitives** — raw values with no theme awareness: `--gray-0`…`--gray-950` (a single neutral ramp, reused in
  both themes — see below), `--blue-400`…`--blue-700` (the accent ramp), `--red-400`…`--red-700` (the danger
  ramp), `--space-1`…`--space-12` (4px base unit),
  `--radius-sm`/`-md`/`-lg`/`-full`, `--text-xs`…`--text-xl`, `--tracking-tight`.
- **Semantic tokens** — what components actually use: `--bg`, `--surface`, `--surface-hover`, `--border`, `--text`,
  `--text-h`, `--accent`, `--accent-ring`, `--danger`, `--shadow`. These are the theme-aware tokens. `--danger`
  (backed by the `--red-*` primitives) is reserved for destructive actions — clearing or replacing data — not for
  validation errors on ordinary form fields.
- **Tints vs. fills.** `--accent`/`--danger` are *tints*: they colour text, borders and focus rings sitting **on**
  a surface, and dark mode brightens them so they stay legible against a dark page. A fill sitting **under** white
  label text is a different job, and a brightened tint fails it — white on dark mode's `#0a84ff` is 3.6:1. So
  `--accent-solid` / `--accent-solid-hover` / `--danger-solid` / `--danger-solid-hover` hold **one value across
  both themes** (the `--blue-600`/`--red-600` end of each ramp) and every filled control uses them: `.btn.is-primary`,
  `.btn.is-danger`, `.planned-day-today`, the theme segmented control's active button, `TodayPlan`'s done check,
  and `--heat-4`. Never put white text on `--accent` or `--danger` directly. There is deliberately no
  `--accent-hover`/`--danger-hover`: the only hovers that existed were on filled controls, which now take the
  `-solid-hover` steps.
- `--text-muted` is the one semantic token with **no** per-theme mapping. It is the gray ramp's midpoint, which
  clears 3:1 against both themes' surfaces, and it exists for quiet marks that must still be seen — the empty-state
  icons, which previously took `--border` and rendered at ~1.1:1, i.e. invisible.
- **The gray ramp is reused, not duplicated, across themes**: light mode maps `--bg`/`--surface` to the light end
  of `--gray-*` and `--text`/`--text-h` to the dark end; dark mode flips it — `--bg` to the dark end, `--text` to
  the light end. If you add a primitive, add it to the ramp once; don't invent theme-specific primitives.
- Light/dark is an explicit two-state toggle (`src/store/themeStore.ts`), not a tri-state system/light/dark picker
  — it initializes from `prefers-color-scheme` on first visit, then remembers whatever the user picks in
  `localStorage` (`lift-log:theme`) from then on.
- The theme is applied by setting `data-theme="light"|"dark"` on `<html>`, done twice deliberately: synchronously
  in `main.tsx` (before React renders, so there's no flash of the wrong theme on load) and again via
  `applyTheme()`/`toggleTheme()` in the store when the user clicks the toggle. `applyTheme()` also updates the two
  `<meta name="theme-color" media="...">` tags in `index.html` directly — the media-query attributes alone only
  track OS preference, not the user's explicit in-app override, so JS has to keep the browser status-bar color in
  sync by hand.
- The semantic tokens are defined three times in `index.css` (bare `:root` for light, `@media
  (prefers-color-scheme: dark)` guarded with `:not([data-theme='light'])`, and `:root[data-theme='dark']`) so the
  pre-JS fallback and the explicit override both work — keep all three in sync if you change the palette.
- `--surface` (card backgrounds) is intentionally distinct from `--bg` (page background) in both themes, so cards
  read as elevated. The shared primitives all live in `src/index.css`, not in a component file — `.card`,
  `.empty`, `.control` (inputs and selects), `.btn` (+ `.is-primary` / `.is-danger` / `.is-danger-quiet` /
  `.is-quiet`), `.icon-button` (+ `.is-framed` for the bordered variant), `.back-link`, `.setting-hint` (+
  `.is-warning` / `.is-error`), and `.equipment-badge`. Reuse them rather than redefining borders, radius, shadow
  or focus rings per component; each of those was already duplicated across three files before being extracted.
  `.btn` and `.icon-button` both work on an `<a>` as well as a `<button>` — hence their `text-decoration` and
  explicit centring.
- **Page layout is a shared vocabulary, not a per-page block.** Every route's `<main>` is `.page` (column, one
  gap, `max-width: var(--app-width)`, one padding) — it used to be copied into six page stylesheets, each with its
  own literal `480px` and its own gap, so 16, 20 and 24 all shipped and no two pages shared a rhythm. Alongside it:
  `.page-head` (the title block above the cards — back link, `h1`, at most one line about the page), `.card-footer`
  (the form or action that closes a card, set off by a rule), and `.title-qualifier` (a heading's quiet half, e.g.
  `Today's plan · Chest & Triceps`; it's `nowrap` so it moves to the next line intact rather than breaking
  mid-phrase, which at 320px produced "Chest &" / "Triceps").
- **Hierarchy between cards is carried by the interval, not by the card.** Cards are deliberately identical, so
  the only thing that can rank them is space. `.section-break` doubles the gap where a page changes register —
  the record after the tools on Log, the library after the schedule on Plan, the destructive action after the
  editor. `.page-group` does the inverse for a run that belongs to one region (History's three trend cards, whose
  headings also step down to `--text-md`). Without these every page squints down to a stack of equal boxes.
- **A badge is set inline with the name it labels, never as a flex sibling.** As a sibling it took a line of its
  own whenever the name wrapped, so a two-line name made a three-line row and the checklist's rhythm came apart —
  see `.today-plan-exercise`, `.routine-exercise-name`, `.routine-row-exercise-name`. `.equipment-badge` is
  `white-space: nowrap` for the same reason: it's a label, not a wrap opportunity.
- **Actions get a line of their own before a name column gets squeezed.** The routine editor's three 40px actions
  plus an index and a thumbnail left the name ~76px at 320px, where it overflowed and printed straight through the
  reorder arrows. Below 400px the row wraps and the actions take their own right-aligned line; the targets keep
  their 40px. Shrinking the buttons was the other option and it's the wrong one on a phone.
- **One container level.** The `.card` is the container; a bordered, rounded box *inside* a card is a second
  one doing the same job. Groups within a card are made with proximity, a heading and at most a hairline rule —
  see `SessionSets`' exercise groups (separated by a `border-top` and open space, not a box each) and the Log
  page's "Last time" strip. The exception is a genuine control: `.today-plan-row` keeps its border because the
  border *is* the tap affordance and its absence is what marks a row done. The exercise library's grid broke this
  rule for a while — each entry was a bordered tile inside the group's card, which boxed in the drawing that is
  the actual content there; entries are separated by the grid gap now, with `margin-top: auto` on the badge so a
  row's badges land on one line however many lines its neighbour's name took.
- **The Log page's form is two units, not four rows.** `.log-subject` (exercise + last time) and `.log-entry`
  (weight, reps, submit) are separated by a wider interval than anything inside them, so the block you actually
  aim at between sets is findable without reading. The form runs on two intervals — `--space-6` between its two
  units, `--space-2`/`--space-3` within them; don't flatten them back to one value. That `--space-6` is wider than
  `.page`'s own gap on purpose: the cards around it are already separated by a border and a surface change, and
  this block has nothing but space to work with.
- **Component CSS is global, so class names are a single flat namespace.** `.routine-delete` was once defined in
  both `Plan.css` (a one-line icon+label button) and `RoutineEditor.css` (a stacked confirmation block), and the
  editor's `flex-direction: column` silently reached the Plan page and stacked its button. Prefix a class with its
  component when the name is generic enough to collide.
- `--app-width` (480px) is both the app column's width and the pages' own `max-width`, so on a desktop the frame,
  the header and every card share one edge. It also anchors the settings drawer's right edge. It was 1126px, which
  drew a wide bordered frame around a narrow centred column with ~340px of dead space on each side.
- The accent is blue (`--blue-500`/`--blue-600`, close to Apple's systemBlue / Vercel's brand blue), not the
  purple used earlier in the project — `public/logo.svg` and the generated PWA icons were updated to match; if the
  accent ever changes again, regenerate icons with `bun run generate-pwa-assets` and update `theme_color` in both
  `vite.config.ts` (manifest) and `index.html` (`<meta name="theme-color">`, both light and dark variants).

## Exercise art

Every catalog entry has a small schematic drawing, so near-identical names (lying vs. seated leg
curl, the seven chest-press variants) can be told apart at a glance. `src/assets/exercises/` holds
one module per muscle group plus `primitives.tsx` (shared parts and the full conventions comment)
and `fallback.tsx`. `getExerciseArt(id)` in `src/lib/exerciseCatalog.ts` is the only entry point.

- **The art is JSX compiled into the bundle, not files in `public/` — this is load-bearing.**
  `vite.config.ts` sets no `workbox.globPatterns`, so workbox's default `**/*.{js,wasm,css,html}`
  applies: anything dropped in `public/` is silently *not* precached and breaks offline (that's why
  `favicon.ico` isn't in the precache today). Bundled art is precached for free. Inline SVG is also
  the only form where `currentColor` and `var(--accent)` resolve, so the drawings follow the theme —
  an `<img src="…svg">` is an isolated document and would ignore it.
- **No colors in `src/assets/exercises/`.** Line work inherits `currentColor`; the worked muscle uses
  `<Highlight>` and equipment goes inside `<Rig>` (muted so the figure reads first at 32px). All
  three are styled once in `ExerciseImage.css`, which is the only file naming a token.
- Art entries are **plain functions returning SVG nodes, not components** — `ExerciseImage` calls
  `art()` rather than rendering `<Art />`. Naming or rendering them as components trips the React
  Compiler's "cannot create components during render" rule and the fast-refresh export rule.
- A drawing is optional: an id with none falls back to its muscle group's silhouette, and an id
  missing from the catalog falls back to a plain body. Keep it that way — `lib/backup.ts`
  deliberately doesn't validate `exerciseTypeId`, so a restored backup can carry unknown ids.
- Adding a catalog entry needs no art change; it renders the silhouette until someone draws it.
- **Size carries meaning, so keep the split.** `lg` is only for the library page, where the drawing
  *is* the content. Everywhere else it's a confirmation of something already named in text, so it
  stays out of the way: `md` sits inline beside the Log page's picker at the select's own height,
  `sm` is a 32px row thumbnail in the routine editor and today's plan. The logged-sets list
  (`SessionSets`) deliberately has no drawing at all — it's a record of what you did, not a thing
  you're picking from, and a thumbnail there is too small to help while repeating the exercise name
  that sits next to it.
- To review drawings, render them to a static contact sheet with `react-dom/server` and screenshot
  it — path data can't be checked by reading it.

## UX principles

This is a personal app, but the bar for any feature is "would I actually enjoy reaching for this mid-set at the
gym" — not just "does the data flow work." Keep this in mind for every change, not only ones explicitly framed as
UI work:

- **Reduce friction for repeat actions.** Users log the same handful of exercises far more often than they browse
  the full catalog — favor surfacing recency/frequency over making every entry point start from a flat,
  alphabetically-grouped list. (A quick-pick chip row backed by recency was tried and removed — the affordance
  needs a visible label and clearer value before it's worth the extra UI, not just the shortcut itself.)
- **Give immediate, in-place feedback.** Every mutation (adding or removing a set) should be visibly reflected in
  the UI within the same interaction — no silent state changes, no separate refresh step. Prefer a small
  animation/highlight over a toast for this kind of frequent, low-stakes confirmation. `workoutStore.addSet`
  returns the id it created so the Log page can flash exactly the row it just added; it used to hold the
  *exercise* id against `SessionSets`' set id, so the confirmation never actually played.
- **Support correcting mistakes.** If a user can create a record (a set, eventually a workout), they need an
  obvious, low-friction way to undo/delete it inline — don't ship one-way data entry. Skip confirmation dialogs for
  low-stakes, easily-repeated actions like removing a single set.
- **Design empty and loading states deliberately** — they're not afterthoughts. A blank "no data" screen is often
  the first thing a new user sees; give it an icon and a next action, not just a status sentence.
- **Mobile-first ergonomics.** Tap targets sized for thumbs (44px+, i.e. `--space-10`/`--space-12` scale, never
  smaller than `--space-8`), and no hover-only affordances for actions that matter on mobile (delete, expand,
  etc.) — hover can enhance an affordance but must never gate it on a touch device. `title` counts as hover-only:
  the heatmap's cells carry their day number as real content because a tooltip is dead on a phone.
- **320px is a supported width**, not just 390px. The header tightens its gutters and nav gaps under 360px; without
  that the four tabs plus the gear overflow and the whole page scrolls sideways.
- **Motion is opt-out everywhere.** Every animation has a `prefers-reduced-motion: reduce` escape, including the
  Recharts series — those animate on mount from JS and know nothing about CSS media queries, so `TrendCharts`
  reads the preference once at module load and passes `isAnimationActive`.
- **Reordering is up/down buttons, never drag-and-drop** (see the routine editor). Touch input doesn't fire
  HTML5 `dragstart` on iOS Safari, so a draggable list would be a desktop-only affordance in a mobile-first app —
  the same failure mode as a hover-gated action. A pointer-events implementation would need hit-testing,
  autoscroll, scroll-locking and a parallel keyboard path for a list of half a dozen items.
- Reuse the existing token system (see "Design system" above) for any new UI — polish comes from consistent
  spacing/color/motion applied everywhere, not one-off values in a single component.

## PWA

- Configured via the `VitePWA` plugin in `vite.config.ts` (`registerType: 'autoUpdate'`, `generateSW` strategy —
  precaches the whole build output, so the app works offline with zero extra config as new routes/assets are added).
- The service worker is registered manually in `src/main.tsx` via `registerSW()` from `virtual:pwa-register`
  (`injectRegister: false` in the plugin config, so there's exactly one registration path — don't re-enable
  `injectRegister` without removing the manual call, or it'll register twice).
- **`workbox: { skipWaiting: true, clientsClaim: true }` in `vite.config.ts` is load-bearing — don't drop it.**
  The plugin only sets those two itself when `injectRegister` is `'auto'`/unset, and we set it to `false`. Without
  them the generated `sw.js` gets only a `SKIP_WAITING` message listener, and nothing ever sends that message:
  in `autoUpdate` mode the `registerSW` shim listens solely for `activated` and its returned `updateServiceWorker`
  is a no-op. A new build would install, park in `waiting` forever, and never activate while any window is open —
  which on an installed phone PWA (suspended, never closed) means it never updates at all.
- `registerSW()` only checks for a new `sw.js` at page load, and a resumed PWA doesn't re-run page load — so
  `main.tsx` also calls `registration.update()` on `visibilitychange` via `onRegisteredSW`. Keep the `.catch()`
  on it: `update()` rejects when offline, which is a normal state here.
- Changing any of the above strands installed clients on a stale build, and the failure is invisible in a browser
  tab (closing the tab lets the waiting SW activate) — it only shows up on a real install. Verify with the
  two-build test: build, `preview`, load, edit something visible, rebuild, then background/foreground the tab and
  confirm it reloads itself.
- Icons are generated, not hand-drawn: `public/logo.svg` is the single source image; run
  `bun run generate-pwa-assets` (wraps `pwa-assets-generator`, config in `pwa-assets.config.ts`) after changing the
  logo to regenerate `favicon.ico` and the `pwa-*`/`maskable-icon-*`/`apple-touch-icon-*` PNGs in `public/`. Don't
  hand-edit the generated PNGs/ico directly — edit `logo.svg` and regenerate.
- No service worker in `bun run dev` — `devOptions.enabled` is deliberately left off. It generates a dev-mode SW
  by globbing `dev-dist` for precache entries at the exact moment it's about to create that directory, so the glob
  always comes up empty and logs a "doesn't match any files" warning on every dev-server start; it also mangled
  the dual light/dark `<meta name="theme-color">` tags under HMR (see "Design system") in a way that didn't
  reproduce in a real build. Neither affects the production build. **Test PWA/offline/installability behavior with
  `bun run build && bun run preview`, not `bun run dev`.**
- Manifest fields (name, theme/background color, icons) live inline in the `VitePWA({ manifest: {...} })` call in
  `vite.config.ts` — update them there, not in a separate manifest file.

## Docker

- `Dockerfile` is a two-stage build: `oven/bun:1-alpine` installs deps (`bun install --frozen-lockfile`) and runs
  `bun run build`, then the static `dist/` output is copied into an `nginx:alpine` runtime stage — the runtime
  image ships no Node/Bun toolchain, just nginx + the built assets.
- `nginx.conf` matters for PWA correctness, not just routing: `/assets/*` (Vite's fingerprinted files) get
  far-future immutable caching, but everything else — `index.html`, `sw.js`, `manifest.webmanifest` — is served
  `Cache-Control: no-cache`. Those three gate service-worker updates; caching them long-term would strand clients
  on a stale build. `location /` also does `try_files ... /index.html` for react-router's client-side routes.
- Built and run from the repo root via `docker-compose.yml` (`docker compose up --build client`), not from
  `client/` directly — the compose file's `build.context` is `./client`.

## Architecture direction

- All data lives on-device (IndexedDB via Dexie); the app must function with zero network connectivity. Don't
  assume a network round-trip will ever succeed.
- Zustand stores are a reactive cache over Dexie, not an independent source of truth: read initial state from
  Dexie, write through to Dexie on every mutation, and avoid holding state in a store that isn't also persisted.
- Keep offline-first/installable PWA properties in mind for every feature — service worker caching strategy and
  manifest correctness matter as much as the UI.
- A backend/server sync layer is intentionally out of scope for now (see `../server/CLAUDE.md`) — don't add network
  calls or assume a server exists.

## Commands

```bash
bun install                  # install dependencies
bun run dev                  # local dev server (no service worker — see PWA section)
bun run build                # type-check (tsc -b) + production build (emits sw.js, manifest.webmanifest)
bun run preview              # preview the production build
bun run lint                 # eslint .
bun run generate-pwa-assets  # regenerate icons/favicon from public/logo.svg
bun test                     # tests (once a test runner is chosen)
```
