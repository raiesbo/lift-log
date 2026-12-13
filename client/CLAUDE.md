# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this directory.

## Status

Scaffolded with Vite's React + TypeScript template (via bun) and cleaned of template boilerplate. Routing, the PWA
setup (installable + offline), a first working feature, and a themed design system are in place: the home page logs
sets (exercise + weight + reps) against a Dexie-backed, Zustand-fronted store, grouped by exercise, with an explicit
light/dark toggle. A logged set is **correctable in place** rather than delete-and-retype, and any past day is
writable through the date-keyed day route — see "The day route". A Plan page holds reusable routines — six ship seeded into the database, and you can build more — and lets you
assign one to a day, which the home page then shows as a done/pending checklist. The interface is
**English and Spanish**, switchable per device from the settings drawer — see `src/lib/i18n/` below
before adding any user-facing string. See "Data model" below before adding anything that touches workouts/sets/exercises, and "Design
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
  of its route so they get the top bar and tab bar for free.
- `src/layout/AppLayout.tsx` — renders `<Header />` + `<Outlet />` + `<TabBar />`. The shared shell for every route.
- `src/pages/` — one component per route (e.g. `Home.tsx`), each with its own co-located CSS file.
- `src/components/` — shared UI (`Header`, `TabBar`, `SessionSets`, the `*Setting` components), each with its
  own co-located CSS file. Theme is switched from the settings drawer (`ThemeSetting`), not the top bar — there's
  deliberately no toggle in the chrome.
- `src/App.tsx` — thin shell that just renders `<RouterProvider router={router} />`.
- `src/index.css` — global reset and the design-system tokens (see "Design system") shared by all pages.
- `src/types/workout.ts` — the domain types (`ExerciseType`, `Workout`, `WorkoutSet`, `Routine`,
  `RoutineExercise`).
- `src/data/exercises.ts` — `EXERCISE_CATALOG`, the predefined exercise list.
- `src/data/routineTemplates.ts` — `ROUTINE_TEMPLATES`, the routines every database is seeded with (one full-body
  plus five muscle-group days). Read only by `db.ts`'s seed; see "Planning" below.
- `src/components/icons.tsx` — every inline SVG icon in the app, named for the **shape** (`XIcon`,
  `ChevronRightIcon`, `CalendarIcon`) rather than the job. Icons were previously declared locally in whichever
  file used them, which put the same two paths in five files under three different names — the X was
  `RemoveIcon` four times and `CloseIcon` once. What an icon *means* at a call site is carried by the button's
  `aria-label`, not by the component name, so add a shape here rather than a synonym. Size and stroke weight
  are per-icon defaults and overridable, because the set is drawn on a 24px grid but rendered from 14px to
  32px and the stroke has to be re-weighted by hand across that range.
- `src/components/RoutineRow.tsx` — one row of the Plan page's routine list: a `<details>` whose summary is the
  name and whose body is the exercises, so the list shows what's in a routine without navigating to it. Its
  `action` (the edit link) sits *outside* the `<details>`, since a button inside `<summary>` toggles the
  disclosure as a side effect of being clicked.
- `src/assets/exercises/` — one schematic SVG drawing per exercise, keyed by catalog id, rendered by
  `src/components/ExerciseImage.tsx`. See "Exercise art" below before adding or editing a drawing.
- `src/pages/Exercises.tsx` (`/exercises`) — the exercise library *and* the visual picker: every catalog
  entry as a two-column grid of large drawings, grouped by muscle, with a **Favorites** section
  pinned above them — see "Favorites" below. An entry is a link to
  `/?exercise=<id>`, which is the whole of the coupling between the two pages — **the library selects
  and navigates, it never logs**, so `getOrCreateWorkoutForDate` keeps its single caller and there is
  still exactly one path into it. The Log page's "Browse all" link points back at
  `/exercises?exercise=<currentId>`, which seeds the muscle group that starts open; from then on the
  `<details>` are ordinary local state. On the other side `Home.tsx` **seeds** `useSetLogger`'s
  `initialExerciseId` from `?exercise` and then strips the key — a `useState` seed and deliberately
  not an effect, which the React Compiler's `set-state-in-effect` rule would refuse. Home's own
  comments carry the rest.
- `src/db.ts` — the Dexie database (`workouts`, `sets` and `routines` tables) and `seedStarterRoutines`, which
  writes the shipped routines once per database. See "Planning" below before touching the version chain.
- `src/lib/workoutDay.ts` — everything that creates, finds or retires the one `Workout` row for a calendar day:
  `getOrCreateWorkoutForDate`, `assignRoutineToDate`, `releaseWorkoutDay`, `pruneWorkoutDayIfEmpty`,
  `prunePastEmptyWorkouts`. It lives in
  `lib/` rather than in a store because `workoutStore` (today), `planStore` (scheduled days) and `historyStore`
  (the day route) all need it, and `planStore` also calls back into `workoutStore` — importing the other way
  round would be a cycle.
- `src/lib/groupSets.ts` — pure helpers over domain data (currently: grouping a workout's sets by exercise).
- **No `lib/` module returns English prose inside its data.** `muscleVolume.ts` used to put a `label` on
  every slice and `heatmap.ts` a `label` on every month grid; both are gone, and the components name
  `muscleGroup` / `year`+`month` at render. `muscleVolumeBreakdown` takes an optional `labelOf` used
  **only** to break a volume tie, so that tiebreak sorts alphabetically in the language being read —
  *Legs* before *Shoulders*, but *Hombros* before *Piernas*.
- `src/store/workoutStore.ts`'s `loadLastSession` is the reason `sets` carries the `[exerciseTypeId+createdAt]`
  compound index (added in **Dexie v6**). It walks that index backwards to the newest set from any day but today;
  the plain `exerciseTypeId` index orders ties by primary key, which is a random UUID, so `reverse()` there means
  nothing. Without the compound index it read every set the exercise had ever had and sorted them in JS, on every
  change of the picker.
- `src/lib/planProgress.ts` — how far through a planned day you are, per exercise. Derived from today's sets and
  the routine's targets, never stored. **An exercise is never un-done by exceeding its target**: a sixth set on
  a five-set prescription is a good session, not an error.
- `src/lib/i18n/` — the translation layer, and the **source of truth is `messages/en.ts`**: every other
  catalog is type-checked against it (`Messages` maps each key to `en`'s shape), so a missing key is a
  build error. Keys are flat and dotted rather than nested, because recursive key-path types are exactly
  what degrades to `string` without `strict`, which `tsconfig.app.json` does not set. A value is a string
  or a `{ one, other }` pair selected with `Intl.PluralRules` — never `count === 1`, so a language with a
  `few` category costs an entry rather than a rewrite. `t.ts` interpolates `{named}` params in one pass
  and **leaves an unsupplied placeholder literal** (`{reps}` on screen) rather than blanking it, which
  `splitLink` then depends on: it splits a message on its own un-substituted `{link}`, so the two
  sentences with a link mid-clause need no markup in the catalog and no sentinel. `detect.ts` holds the
  pure half of language detection so it can be tested; the `localStorage`/`navigator` reads stay in the
  store. **A whole sentence is one key** — never one assembled from fragments at the call site, because
  Spanish reorders and agrees (*una serie*, *un día*) and a fragment has nowhere to carry that.
- `src/lib/i18n/messages/es.ts` — **peninsular Spanish (es-ES)**: where Spain and Latin America differ,
  Spain wins (*multipower*, *gemelos*, *entreno*). `pickLocale` matches on the primary subtag, so es-MX
  lands here too; a regional split would be a second catalog rather than a vocabulary argument inside
  this one. Its `exercises` map is an **override** keyed by catalog id, so the 91 English names ship once
  rather than twice and an untranslated id falls through to English rather than to a blank. Chrome
  strings are chosen against a pixel budget rather than translated literally — see "Design system".
- `src/lib/fieldLabels.ts` — `weightFieldTerm` / `weightFieldLabel`, which used to live in `setInput.ts`.
  They name a field rather than validate one, and keeping them there would have forced a `t` into the
  module every form's validation goes through. The four forms still share one source, which was the
  point of centralising them.
- `src/lib/setInput.ts` — `validateSetInput` turns the two form fields into stored values or into a named
  field error — a **`messageKey`, not a sentence**, since the string is read in whichever language the app
  is set to and this module is pure and node-tested. Three forms share it (the Log page, the day page, and the inline row editor), and the asymmetry
  it carries is the reason it is shared: a blank weight means "no added weight" on a bodyweight exercise and
  "unfilled" on every other one, so a caller that reimplements the check gets it subtly wrong. It also rejects
  a non-integer rep count — `<input step="1">` only guards the spinner, and a pasted "5.5" reaches the store
  unchanged. It is the only gate; a message-free `parseSetInput` wrapper existed alongside it for a while with
  no caller but its own tests, and was removed.
- `src/lib/workoutSets.ts` — `addWorkoutSet` / `updateWorkoutSet` / `deleteWorkoutSet`, the writes to the `sets` table. In `lib/` for
  exactly the reason `workoutDay.ts` is: `workoutStore` (today) and `historyStore` (any other day) both need
  them. **`updateWorkoutSet` leaves `createdAt` alone** — it is the order the sets were performed in and every
  list sorts by it, so fixing a typo must not move the set to the bottom of the session.
- `src/lib/load.ts` — what a set's weight *means*: `effectiveLoad` (for analytics) and `formatLoad` (for
  display). See "Bodyweight exercises" and "Units" below. `formatLoad` takes the bodyweight mark as a
  **parameter defaulting to `'BW'`** rather than returning a key: it composes a figure nine call sites
  print inline beside a rep count, so handing them something to assemble would push formatting into nine
  components. Spanish passes `'PC'` — two characters, like `BW`, so no row reflows.
- `src/lib/units.ts` — **the only module that leaves kilograms.** `toDisplayWeight` / `toStoredWeight` /
  `formatWeight` / `formatVolume` / `weightStep`, plus `roundTo`, which exists because `72.3 * 7` is
  `506.09999999999997` and the heatmap label used to print exactly that. See "Units" below.
- `src/lib/trends.ts` — `progressSeries` charts the best set per day by `ProgressMetric` (`'weight'` or
  `'reps'`). `progressMetricFor` picks `'reps'` for bodyweight and assisted exercises, and for a loaded one
  whose history holds no weight above 0 (unloaded pull-ups), since charting a constant draws a flat line. On the
  weight metric a day of only unloaded sets is marked `unloaded` and not plotted, rather than drawn at 0, and a
  window holding only such days says so (`trends.onlyUnloadedInWindow`) instead of claiming nothing was logged; the chart's title and units follow `historyStore.progressMetric`.
  `weeklyTrend` is History's weekly bars: **every week of the last twelve is present, the untrained ones
  as zeros** — it used to return only weeks with activity on a category axis, so a two-week break drew
  as an unbroken run and the old Frequency chart could never show a zero. Weeks start on Monday, like
  the calendar's rows, and the fixed window sits inside History's initial six-month read, so paging the
  calendar back can't silently widen the chart. The workout count rides above each bar; the separate
  Frequency chart restated the calendar and was removed. **The window starts at the first logged week**
  (`weeklyTrendWeeks`, never under four weeks): weeks before a log began are not weeks skipped, and drawn as
  zeros they told a lifter in their first week they had missed eleven. Max weight's axis starts at the same
  week, so the two stacked charts stay aligned. A week inside the log with no training gets a 1px bar
  (`minPointSize`) so it can carry its "0"; a bare gap read as missing data. Weeks before the log get neither.
- `src/lib/heatmap.ts` — a day's heat is its **rank** among the trained days of the last six months
  (`heatReference`), not its share of the month's heaviest day. Scaled per month, a steady block put
  nearly every square on the top step and a light month read as hot as a heavy one. Ties count half below
  and half above, so a run of identical days sits mid-scale. The calendar carries a lighter→heavier key.
  **Below `HEAT_MIN_DAYS` (8) trained days there is no usual day**, so every trained day takes the middle level
  and the key is replaced by a line saying when shading starts — with two days, one was "heavier than your usual
  day" by definition.
- `src/lib/axisTicks.ts` — `roundTicks` for any chart fitted to its data rather than drawn from zero (Max
  weight, bodyweight). Recharts divides a fitted domain evenly, which labelled a bench chart 72/87/102/114
  and printed the same rounded bodyweight label twice. `dateTicks` is its time-axis twin.
- **Every History line chart is scaled by date, not spaced by entry, and drawn in straight segments.** Max
  weight and bodyweight both used a category axis, so a two-week break or a month between weigh-ins drew as one
  ordinary step while the volume bars beside them showed the gap — and a spline across that gap drew progress in
  weeks nobody trained. Both axes run to today. Max weight defaults to the volume chart's 12 weeks
  (`weeklyWindowStart`, so the two stacked charts cover the same days) with an All switch; an exercise trained,
  but not in that window, says so and offers All rather than drawing an empty chart.
- `src/lib/backup.ts` — export/validate/restore/clear over the Dexie tables, behind the Settings page's
  Data section. The backup also carries the bodyweight setting and the weight unit (both optional, so
  pre-existing backups still parse) — without bodyweight a restored bodyweight set silently reads as zero
  volume, and without the unit a restore hands a pounds lifter a log in kilograms. **Adding `settings.unit` did
  not need a format-version bump**: weights are kilograms whatever the unit says, so an older build reading a
  newer file ignores the field and is still correct. Bump the version only for a change that would make an
  older build read the data *wrongly*. **`language` is deliberately *not* in `BackupSettings`, and the
  version stays 2.** That record's discriminator is *settings that change how stored sets are
  interpreted*: `unit` changes what a stored number means, `bodyweight` changes what volume a set
  computed to. Language changes neither — it changes chrome, which is exactly why `theme` was excluded
  too. A restore also ends in `window.location.reload()`, so an inherited language would silently
  re-language a device whose owner had set it by hand. **Format version is 2**: routines
  arrived, and a v1 build's `isWorkout` would have accepted a workout carrying `routineId` and written it into a
  database with no `routines` table, so the version gate has to refuse it. `routines` is tolerated as *absent* when
  parsing (v1 files still restore) but is always non-optional on the parsed result — a restore replaces everything,
  so "no routines field" genuinely means "no routines existed". **`favorites` is top-level and optional, and the
  version stays 2**: it fails the `BackupSettings` discriminator (it changes neither what a stored number means nor
  what volume a set computed to), and it is optional like `settings` rather than required like `routines` because
  absent has to mean "this file predates the feature, leave the device's list alone" where `[]` means "none, clear
  it". Its ids are unvalidated, like `exerciseTypeId` — an id off the catalog is kept on the round trip and simply
  doesn't render. `clearAllData` leaves favorites alone, the same way it already leaves bodyweight and the unit:
  it clears the log, not the device.
- `src/store/` — Zustand stores that read/write through `src/db.ts` (`workoutStore`, `historyStore`, `planStore`)
  or `localStorage` (`themeStore`, `settingsStore`, `syncStore`, `localeStore`, `favoritesStore`, `restStore`).
  **`localStorage` is only ever touched through `lib/prefs.ts`** (`readPref` / `writePref`), which never throw:
  a refused store is a normal state here, and some browsers throw on the *read* when storage is blocked, which
  at module load is a blank app. A write that did not land is reported as `false`, and the caller decides what
  that means — a weigh-in (typed data) is refused back to its form, while a display preference applies for
  the launch, like the rest timer. `settingsStore` also exports `currentBackupSettings` /
  `applyBackupSettings`, and `favoritesStore` its own pair; `store/deviceBackup.ts` (`snapshotDevice` /
  `restoreDevice`) is the one place that calls both halves, for the file export and import.
  They live together because the failure mode is asymmetry: a settings field added to the export and
  forgotten in the restore reads as data loss, and there were two hand-rolled copies of this before the unit
  setting nearly shipped export-only.
- `src/lib/api.ts` — the only module that calls `fetch`. Normalizes every failure, network rejections included,
  into one `ApiError`; `isOffline` (status 0) and `isUnauthorized` are the two the callers branch on.
  **`messageKey` is set when the client composed the failure and null when the sentence came from the
  server.** The Go service writes English prose this build cannot translate, so a caller renders
  `t(messageKey)` when there is one and falls back to `message` when there is not — which keeps today's
  specificity ("that email is already registered") instead of trading it for a generic translated line.
  Giving those responses a stable code, so they could be translated too, is a **server** change and is
  deliberately not part of the client's i18n work. `syncConfigured()` reads `VITE_API_URL` *lazily* rather than at module load,
  so tests can stub it.
- `src/store/syncStore.ts` — the account session, the single-flight sync runner and its triggers (`startSync`,
  called from `main.tsx`). `src/lib/sync.ts` is the engine (no network), `src/lib/changeTracking.ts` the outbox
  middleware, and `src/store/syncAdapters.ts` binds the `localStorage` stores to the engine — see "Sync".
- `src/components/SyncSettings.tsx` — the Account section of the settings drawer, rendered only when
  `syncConfigured()`. Signed out it renders **Google's own sign-in button** and nothing else — there is no sign-up
  and no password. The ID token Google hands back goes to `POST /v1/auth/google` once, in exchange for the app's own
  30-day session token; a **403** means the account is not on the server's allowlist (`sync.noAccess`), and a 403
  during a later sync means it was taken off (`sync.accessRevoked`, signed out). Signed in: last synced, Sync now,
  sign out, and a `.hazard-zone`-armed delete account.
- `src/lib/googleSignIn.ts` — injects Google Identity Services **only when the signed-out Account section mounts**,
  so a device that never opens it never contacts Google. Not IAP, deliberately: IAP accepts only Google's own
  hour-long ID token on every request, and an installed iPhone PWA cannot renew that silently, so background sync
  would stop an hour after each sign-in.
- `src/pages/Plan.tsx` — the routine library and the schedule. `src/pages/RoutineEditor.tsx`
  (`/plan/routines/:routineId`) edits one routine; there's deliberately no `/plan/routines/new` route — a routine is
  created from a single name field on the Plan page, which then navigates into the editor, so backing out of a
  half-filled form can't leave a junk row behind. The editor has **no Save button**: every change writes through
  immediately, like logging a set does, so there's no unsaved state to lose on a back gesture.
- `src/components/SessionSets.tsx` — the logged-sets list. Each group's section mark is a **button that
  reloads that exercise into the form**, because alternating two movements is the ordinary shape of a
  session and the second one is already named on this page — far shorter than 83 entries of dropdown.
  It goes through `Home.tsx`'s `selectAndFocus`, so the bodyweight boundary guard still applies and the focus
  counts as a user gesture (unlike the cross-route `?exercise` arrival). The plan's rows go through
  `selectFromPlan` instead — same guard and focus, plus the target prefill; a group mark in the log has no
  routine entry behind it and nothing to prefill from. The mark takes the set rows' own -8px bleed and 2px corner so its
  hover band lands on the same column the stamp washes.
  **A set's figure is itself the button that corrects it** (`onEditSet`): tapping `100kg × 5` swaps the
  row for two fields and a confirm, in place, with no dialog — the thing you are looking at when you spot
  the typo is the shortest way to fix it. `SetEditor` is mounted under the set's own id so switching rows
  re-seeds the draft; a save that doesn't parse leaves the editor open rather than discarding the draft,
  since the fields are the only place the half-typed correction exists. The three callbacks
  (`onRemoveSet`, `onEditSet`, `onSelectExercise`) stay optional so the list can still be a plain readout,
  but **both pages that render it now pass all three** — a past day is as editable as today, which is the
  whole point of the day route.
  **The editor stacks: labelled fields, then a named action pair, every control at the 40px floor.** Don't
  re-flatten it to save vertical space — `SetEditor`'s own docblock says what that costs. Validation is the
  product's, not the platform's: the form is `noValidate` and goes through `validateSetInput`.
- `src/components/LanguageSetting.tsx` — the language toggle, **first in the drawer**, on the same
  `.setting-row` + `.segmented` pattern as the theme and unit toggles. Each option names itself in its
  own language and carries its own `lang` attribute, because a picker that renders "Spanish" to someone
  who only reads Spanish has named the option in the one language they cannot use.
- `src/components/UnitSetting.tsx` — the kg/lb toggle, first in the drawer because the unit governs how the
  bodyweight field beneath it is read. `SettingsDrawer` renders `<BodyweightSetting key={unit}>` so a toggle
  re-seeds that field by **remounting**, not by writing state from an effect — the same cascading-render rule
  `Home.tsx`'s `?exercise` seed documents.
- `src/components/LiveAnnouncer.tsx` — the `role="status"` region every mutation writes to. **The stamp is this
  app's entire confirmation vocabulary and it is purely visual**, so without this a screen-reader user logs a set
  and is told nothing at all. One per page that mutates sets; never two on screen at once.
- `src/components/Header.tsx` — the top bar: the brand mark and wordmark as a `Link` to `/`, and the settings
  button (`data-settings-trigger`, which `AppLayout` hands focus back to when the drawer closes). Navigation is
  not here: `src/components/TabBar.tsx` is the floating bottom bar, four `NavLink`s styled off
  `aria-current="page"`, so the tabs sit where a thumb reaches them one-handed.
- `src/components/TodayPlan.tsx` — today's plan on the Log page, between the log form and the session list. Its
  state is derived from `todaySets` via `lib/planProgress.ts`, never stored. It takes the computed
  `PlanExerciseProgress[]` rather than a `Set` of done ids, because a tally needs the count and the target, not
  a boolean.
- `src/pages/WorkoutDetail.tsx` (`/history/:date`) — one calendar day, editable. See "The day route" before
  touching it, the `historyStore.day*` state, or `CalendarHeatmap`'s `onSelectDay`.
- `src/components/SettingsDrawer.tsx` — settings are a right-side drawer, not a page. It's driven by the
  `?settings` query param (opened by the header gear, closed by `AppLayout`), so the browser and Android
  back buttons dismiss it and the underlying route **stays mounted**. `/settings` redirects to `/?settings`
  for old links. Each option is a small self-contained component (`BodyweightSetting`, `ThemeSetting`,
  `DataSettings`); the drawer owns the `.setting-row` / `.setting-row-label` classes in `SettingsDrawer.css`
  that those components style against. `.setting-hint` is **not** one of them — it lives in `index.css`, because
  the Plan page and the routine editor use it for their delete confirmations too.
- **Language propagates by a third mechanism, and it is the one to copy.** `localeStore` holds `t` (and
  a catalog-bound `exerciseName`) in **state**, not derived per render, so every component reading
  `useT()` is subscribed and the live page under the drawer re-renders by construction — no dependency
  to remember, no `key` remount, and no effect for the React Compiler to refuse. **Don't "simplify" `t`
  into a function derived from `locale`**: its identity would then change on every render and invalidate
  every React Compiler memo that closes over it. It changes on exactly one event, which is what makes it
  safe to pass anywhere. `main.tsx` awaits the catalog *before* `createRoot().render()`, the same no-flash
  reason the theme is applied there, and `loadCatalog` falls back to English rather than rejecting —
  **returning the locale it actually loaded**, so a catalog that will not load can never leave the app
  formatting dates and plurals in Spanish over English copy.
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
  is optional for those exercises only, and they render as `BW` / `BW+10kg` rather than `0kg` — the mark
  is the caller's (`t('load.bodyweightTerm')`), so Spanish reads `PC` / `PC+10kg`. Route both
  display and math through `src/lib/load.ts` (`formatLoad` / `effectiveLoad`) rather than reading
  `set.weight` directly, so the two can't drift. `formatLoad` takes the display unit; `effectiveLoad` does not,
  because analytics stay in kilograms. `effectiveLoad` folds in the user's bodyweight from
  `settingsStore` so these sets contribute real volume; when that setting is `null` they contribute 0.
  Note this keys strictly off `equipment === 'bodyweight'` — pull-ups, dips and other
  tagged-by-apparatus exercises are deliberately excluded, since people genuinely load those.
- **Every exercise has a load model** (`loadModelOf` in `lib/exerciseCatalog.ts`): `'bodyweight'` (added load,
  as above), `'assisted'` (equipment `assisted-machine`, which custom exercises can pick too: the logged weight
  is the counterweight, so **less is stronger**) and `'external'` for everything else, the apparatus-tagged exercises included. A pull-up's weight may
  be added or total, so it stays external: heavier is stronger either way, and reading it as added would re-read
  every set already logged. `effectiveLoad` gives an assisted set `bodyweight − assistance` (0 with no
  bodyweight), so a heavier counterweight no longer counts as more volume. Records, the board, the progress
  metric and the Log page's best line all branch on the model.
- **Units: weights are stored in kilograms, always.** `WorkoutSet.weight`, `Routine` targets when they arrive,
  `settingsStore.bodyweight` and every number in `dailyActivity`/`trends` are kilograms. The unit is a *display*
  preference on `settingsStore`, and `src/lib/units.ts` is the only module that converts. Three consequences:
  - **Switching the unit rewrites nothing.** It re-reads the same history, so a lifter who changes their mind
    loses no precision and a backup restored onto a device set to the other unit is still correct. Don't ever
    "migrate" stored weights to pounds.
  - **Conversion happens at two edges only**: `formatLoad`/`formatWeight` on the way out and `validateSetInput`
    on the way in. `toStoredWeight` rounds to four decimals so a pound entry round-trips to itself — 225lb
    stores as 102.0583kg and reads back as exactly 225lb, where an unrounded store drifts a tenth on the way out.
  - **Components subscribe to `settingsStore.unit`**, they don't read it once. The settings drawer opens *over*
    a live page without unmounting it, so the same rule `History.tsx` follows for bodyweight applies here.
  - Volume carries the weight unit and needs no unit of its own: reps is a count, not a dimension, so weight ×
    reps is still a weight. It only needs rounding.
  - **The decimal separator is deliberately not localized, and this is the likeliest well-meaning
    regression in the whole i18n layer.** Spanish writes `102,5`; this app writes `102.5` in every
    language. Three reasons, and they compound: `<input type="number">` requires `value` to be a valid
    floating-point number, and `weightInputValue` feeds exactly that field — a `102,5` silently *blanks*
    it, destroying a weight mid-correction; `validateSetInput` parses with `Number(text)`, which rejects
    a comma, so display and parse would disagree and the app would print a number it then refuses to
    read back; and `toStoredWeight`'s round-trip precision is a string-asserted contract (225lb ⇄
    102.0583kg) that an `Intl.NumberFormat` rounding layer sits directly on top of. Same answer for
    thousands grouping in `formatVolume`: a grouped `1.234kg` reads as 1.234 to half the world, on a
    figure sized for arm's length. If comma *input* is ever wanted, the shape is a `normalizeDecimal()`
    accepting both separators on the way **in**, at `validateSetInput` only.
- **Bodyweight is a dated log** (`settingsStore.bodyweightLog`, one weigh-in per day, in `localStorage` beside
  favorites), and a set's bodyweight is `bodyweightOn(log, workout.date)` from `src/lib/bodyweight.ts`: the latest
  weigh-in on or before that day, and the *first* weigh-in for any day before it. That fallback is what made the
  migration free — the old single setting became the first entry, dated the day it migrated, so every past set
  computes to exactly the volume it did before. `settingsStore.bodyweight` is the latest entry, derived, kept only
  for "your bodyweight today". Analytics read the log via `useSettingsStore.getState()` at compute time rather than
  subscribing, so callers must refetch when it changes (History keys its reload on `bodyweightLog`). The backup
  carries both `bodyweightLog` and the latest `bodyweight` — the latter is all a pre-log build can read.
- **A workout's id is its date** (since Dexie v8, which re-keyed older rows and their sets). Two devices that
  start the same day offline then write the same record, which sync merges, instead of two that collide on the
  unique `date` index. `restoreBackup` re-keys files written before it (`keyWorkoutsByDate`).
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
- Keeping it an array of objects rather than a `string[]` is what let `targets` arrive as a pure type change
  with **no Dexie version bump**.
- **Targets are a list of sets, not a sets/reps pair** (`RoutineExercise.targets?: RoutineSetTarget[]`). A single
  `targetReps` would assert every set is identical, which rules out 5/5/3, a 12/10/8 pyramid, and ramping weight
  — most structured programming. **The array's length is the prescribed set count**, so there is no separate
  `targetSets` that could fall out of step with it. `{}` is a valid element: "a set, numbers unspecified", which
  is what "three sets of squats" prescribes. An *empty* array is not — `removeRoutineTargetSet` deletes the key
  when the last set goes, because "prescribes nothing" and "prescribes zero sets" are the same thing and only
  one of them should be representable.
- **Targets are a starting point, not a verdict.** They prefill the log form (`Home.selectFromPlan`) and drive
  the per-exercise tally in `TodayPlan`. Nothing anywhere marks a set as *short* of its target, and nothing
  should: scoring a session against a prescription is the judging this product refuses (PRODUCT.md principle 5).
  `TodayPlan` shows "2 of 4 sets" only where a count is prescribed — inventing a denominator for an unprescribed
  exercise would turn it into one you are behind on.
- **Prefill follows the next unlogged set** (`planProgress`'s `nextTarget`), so a 12/10/8 pyramid hands you 12,
  then 10 once the first is in, then 8. Past the end it holds the *last* target rather than nothing, so a bonus
  set beyond a finished prescription still arrives loaded.
- **"Add set" copies the set before it.** Uniform prescriptions are the common case — 3x5 at 100kg — and without
  the copy they would cost the same two numbers typed three times. With it, uniform is three taps and two
  numbers, and a pyramid is three taps and two edits.
- **Targets are disclosed, not always shown.** An unprescribed exercise renders only the Add-set button. The
  first cut showed three empty fields on every exercise — 21 of them on a seven-exercise routine, for a feature
  most routines leave blank.
- `RoutineSetTarget.weight` is kilograms, like every stored weight, entered and displayed through `lib/units.ts`.
- **The editor commits a target on blur and Enter, not on change**, unlike everything else on that page. A number
  typed digit by digit would otherwise write "1", then "12", then "125" as three separate prescriptions. Blank is
  a first-class value — clearing a field *deletes* the key rather than writing `undefined` (keeping the set), so
  the backup never carries `"reps": null` shaped holes for `isRoutine` to tolerate.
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
  affordance), and past workouts with no sets are deleted. That pruning is load-bearing, not tidiness:
  `historyStore.hasWorkoutsBefore` decides whether History offers another month of paging by counting *workout
  rows*, not sets — so a skipped plan would leave the "previous month" arrow enabled and paging back six months
  at a time returning nothing.
- **The pruning runs in two places, and the split is deliberate.** `prunePastEmptyWorkouts()` is a **once-per-day
  sweep** guarded by `planStore`'s `sweptOn` date; it used to run on every `loadPlan()`, which is three pages'
  mount, and it reads the primary keys of every past workout plus every set belonging to them — a full-history scan
  per navigation. Per day rather than per launch because a resumed PWA can cross midnight, which strands yesterday's
  empty row. The other path that strands one *while the app is running* is `historyStore.removeDaySet`, which calls
  `pruneWorkoutDayIfEmpty(date)` to clean up its own day in O(1). Add a new
  path that can empty a past day and it has to do the same, or History's paging lies until the next launch.
- Three stores now own `Workout` rows — `workoutStore` (today), `planStore` (scheduled days) and `historyStore`
  (the day route). `planStore` calls `useWorkoutStore.getState().loadToday()` whenever a mutation lands on today;
  don't "simplify" that away on the grounds that Home remounts on route change. It does today, but that's
  incidental. `historyStore` does the same through `refreshDerived`.

## The day route

`/history/:date` (`pages/WorkoutDetail.tsx`) is one calendar day, and it is **writable**: sets can be added,
corrected and removed there. It is what closes the "I trained yesterday and forgot to log it" hole, which for a
tracker is the difference between a record and an anecdote.

- **The route is keyed by date, not by workout id.** It used to be `/history/:workoutId`, which cannot address
  the case the page now exists for: a day you never logged against has no `Workout` row to name. `workouts.date`
  is already a unique index, so the date is a real key. Old `/history/<uuid>` links no longer resolve — they land
  on the "isn't a day this log can show" state rather than 404ing, and nothing in the app ever linked to one
  except the heatmap.
- **The route parameter is validated in the page, both halves.** `isValidISODate` (`lib/date.ts`) round-trips the
  string, because `2026-02-30` matches the shape and isn't February; and `date <= todayISO()` refuses the future,
  because a day that hasn't happened is something you *plan*, not something you log. That is the same boundary
  `planStore.assignRoutine` enforces from the other side: planning owns the future, this page owns the past.
- **The `Workout` row is created on the first set, not when the page opens.** `addWorkoutSet` calls
  `getOrCreateWorkoutForDate` at write time, **in the same transaction as the set** — as two transactions, a
  `pruneWorkoutDayIfEmpty` landing between them orphaned the set, and one orphan makes `parseBackup` refuse every
  later backup. Opening a day and logging nothing must not leave a row behind —
  `historyStore.hasWorkoutsBefore` counts *rows* to decide whether History can page back another month, so a
  speculative row would make the arrow lie. Deleting a day's last set empties the row, so `removeDaySet` calls
  `pruneWorkoutDayIfEmpty` on that date rather than waiting for the launch sweep — see "Planning".
- **`dayDate` is what makes the page safe to arrive at.** The store outlives the page, so on mount it still holds
  whichever day was open last. The page renders `daySets` only when `dayDate === date`; without that guard the
  previous day's sets flash under the new day's title for one frame, which on a record you are about to edit is
  the worst possible thing to paint. `addDaySet` carries the same guard at write time, so a set lands on the day
  it was written to rather than whichever one is on screen when the write resolves.
- **Every mutation refreshes what derives from it** (`refreshDerived`): the heatmap and trend charts hold their
  own copies of these rows, and `workoutStore` holds today's. Editing a past day is rare enough that recomputing
  the loaded range beats tracking which of them a single set touched.
- **The heatmap is now navigation, not only a picture, and it has to *look* like it.** Every cell up to today is
  a button, logged or not, and History renders the calendar even when nothing has been logged at all — hiding it
  on an empty log would hide the entry point from exactly the person who needs it. That conversion originally
  shipped with no visual change at all: openable and inert cells rendered identically and the only tell was
  `cursor: pointer`, which does not exist on the device this app is used on. Three marks carry it now — a future
  cell drops its fill entirely (`data-future`), today wears an inset `--signal-line` ring (`data-today`,
  flipping to `--heat-ink-high` on the two strongest fills, where yellow on a near-white fill would vanish), and the `--heat-*` ramp's 0→1 step was widened so "did I train that day" is legible in both
  themes. **Today routes to `/`, not to its own day page** — both can write to today, but only the Log page has
  the readouts, the plan checklist and the last-session card.
- **The form leads and the record follows, exactly as the Log page reads.** The session card used to sit
  first, which meant the list grew *away* from the submit button: on an 18-set day the stamped row landed 419px
  above the fold, so the signature confirmation of the whole design system fired entirely off screen — and for the
  one journey this route exists to serve (reconstructing a session afterwards, set after set) every set was
  confirmed by nothing. It also put an empty card between you and the form on precisely the day you came here
  to fill in. A new set still lands inside its exercise group rather than at the bottom, so the page also
  `scrollIntoView({ block: 'nearest' })`s the stamped row — which does nothing when it is already visible.
- **The add-set form on this page is deliberately not the Log page's instrument.** `.readout` is sized to be read
  at arm's length in a dim room between sets; this form is filled in afterwards, from memory, sitting down. It
  uses ordinary `.control` fields (`WorkoutDetail.css`), and copying the readouts here would spend the loudest
  thing in the design system on the quietest moment it has.

## Design system

`src/index.css` builds **Signal Glass**: native chrome, instrument content, one yellow. Apple's structure (a
sticky top bar, large page titles, a floating tab bar in thumb reach, capsules), Geist's precision for content
(Geist and Geist Mono, hairlines, mono metadata, colour only for state), and four laws carried over from **Rack
Placard**, the gym-signage world it replaced in November 2026. Rack Placard had itself replaced an
Apple-HIG/Geist neutral look in September 2026; what keeps this one from sliding back into that generic dark
tracker is exactly what survived: the warm ramp, the signal-as-fill rule, the schematic drawings and the stamp.
**Dark leads** because the app is used in a dim room in the evening. No component CSS file may contain a literal
colour, spacing, radius or font-size — only tokens. `DESIGN.md` (repo root) is the reference; keep the two in step.

**Four laws.** Break one and the system stops being one:

1. **Palette law.** Every state is a fixed assignment — pending, active, done, destructive. A component that
   needs a new colour needs a new state token in `index.css` first.
2. **The signal is a fill, never text.** `--signal` (safety yellow) is *one value in both themes* because it is
   always a filled area with `--signal-ink` on it: Add set, the plan step the form is on, a PR tag, the stamped
   set, today's scheduled day, the rest timer once its target is reached. `--signal-line` is the one exception —
   a mark drawn in yellow (the plan's active segment and step ring, drawing accents, the favourite bar, the
   current tab's bar) — and it remaps per theme. **A yellow mark with no ink on it is a line, not a fill**:
   raw `--signal` on the light card reads 1.6:1, which is why those marks take `--signal-line`.
   **A choice is not a state**: segmented controls select with a neutral `--thumb` (which must stand off its
   track — `--surface` read 1.09:1 on it in dark and was invisible), and a finished plan step is ink.
3. **Achromatic field.** Content is ink on warm neutrals. Charts are drawn in `--ink`/`--ink-2` with yellow only
   on the selected point; the heatmap is an ink ramp with yellow only as today's ring (dark only — in light
   yellow cannot clear 3:1 on the ramp, so `--heat-today` is ink there).
4. **One illuminant.** **Every step of the `--neutral-*` ramp holds R ≥ B.** Geist's grays are untinted and
   Apple's run slightly blue (`#1C1C1E` is 28/28/30); either beside bone ink reads as a second lamp.

- **Primitives** — `--neutral-1000`…`--neutral-50`, `--bone`, `--pitch`, `--signal-400`…`--signal-800`,
  `--hazard-400`…`--hazard-700`, `--space-1`…`--space-12` (4px base), `--target` (44px) / `--target-primary`
  (52px), `--radius-sm`/`-md`/`-lg`/`-full` (6/10/16/999), `--text-micro`…`--text-xl` plus `--text-readout`,
  `--tracking-tight` / `--tracking-display`, `--ease-standard` / `--ease-sheet`.
- **Semantic tokens** — `--ground` (page), `--surface` (card, drawer), `--surface-raised` (readouts, secondary
  buttons, badges, segmented tracks, hover), `--rule` / `--rule-row` / `--rule-strong`, `--ink` / `--ink-2` /
  `--ink-3`, `--signal`, `--signal-ink`, `--signal-line`, `--signal-wash`, `--focus-ring`, `--hazard`,
  `--hazard-solid`, `--hazard-solid-hover`, `--shadow`, `--glass` / `--glass-edge`, `--thumb` (a selected
  choice: the segmented thumb and the current tab's pill), `--backdrop`, `--heat-0`…`--heat-4` with
  `--heat-ink-low` / `--heat-ink-high` / `--heat-today`, and the layout tokens below.
- **The ground sits well under its surfaces.** Dark `--ground` is `--neutral-1000` (#0c0b0a) under `--surface`
  `--neutral-900`; the placard ground used to sit 3.5 lightness points under its panels, which is most of why it
  read as signage rather than as a product. Light is `--neutral-100` under a `--neutral-50` surface — the same
  world under a brighter lamp, not an inversion.
- **Three boundary weights, and they are not interchangeable.** `--rule` is a boundary you feel (card edges,
  section rules). `--rule-row` divides rows inside a card. `--rule-strong` is a control edge — the one boundary
  WCAG 1.4.11 puts a number on (3:1 on all three grounds: 4.51/4.03/3.67 dark). Inputs, the readouts and the
  muscle-split troughs keep it; a filled field alone reads ~1.1:1 against its card.
- **Contrast is measured, not eyeballed, for every token that sets text**, against *three* grounds (ground,
  surface, surface-raised) in *both* themes. The tightest pairs are `--ink-3` on surface-raised: 5.28:1 dark,
  ~5.4:1 light. `--hazard` is text and is held to the same rule (light uses `--hazard-700`). A fill is measured by
  the ink on it (signal ink on signal 10.7:1).
- **Shapes**: `--radius-lg` (16) for cards and the drawer, `--radius-md` (10) for fields, readouts, row hovers
  and the hazard zone, `--radius-sm` (6) for set indices, heat cells and small marks, `--radius-full` for
  buttons, chips, badges, segmented controls, icon buttons, the tab bar and the rest timer. Rack Placard's
  machined 2/3/4px and its refusal of "the rounded-card tracker" were reopened deliberately; 16px rather than
  the 20+ of iOS 26 cards is the compromise, and 12 is the fallback if it ever reads soft.
- **Two voices.** `--sans` (Geist) sets every word and **every figure** — it carries `tnum`, so set tables and
  readouts line up without switching face. `--mono` (Geist Mono) is metadata: field labels (`.field-label`),
  units, dates, counts, the "last time" line, equipment badges, set indices, chart ticks. `.mono` applies it.
  Mono is wider than the condensed face it replaced, so a value read at arm's length is never mono below 17px —
  the plan tallies tried it and squeezed exercise names onto three lines.
- **Fonts are self-hosted, precached and preloaded, and that is load-bearing.** Two variable woff2 files
  (`src/assets/fonts/geist-latin.woff2`, `geist-mono-latin.woff2`, 52KB together, licence in `OFL.txt`) cover
  every weight, declared in `src/styles/fonts.css`. They are Google Fonts' latin subset, which holds the Spanish
  set (accents, `ñ`, `¿`, `¡`) and the `×`/`·` every figure is printed with — a re-subset has to keep that range.
  `vite.config.ts` widens `workbox.globPatterns` to include `woff2` (the default glob does not, and the app would
  lose its lettering offline) and preloads both files; `bun run check:pwa` asserts the precache.
- **The card is the container** (`.card`), and `.card > :is(h1,h2):first-child` becomes its title. A title
  with an action beside it is built as `.card-header` (TodayPlan, the calendar), whose heading takes the same
  style through `.card-header > :is(h2,h3)`. `.card-footer` closes a card with a hairline.
- **One container level.** A bordered box *inside* a card is a second container doing the same job; regions are
  divided by hairlines and space. Controls are not containers, so fields and readouts may be filled, and a
  drawing may sit on a raised tile (`.exercise-field .exercise-art`, the library cards): the tile is the
  picture's ground, never bordered.
- **Glass is for floating chrome only** — `.glass` on the tab bar and the rest timer, nothing else. It is a 78%
  surface fill behind `blur(16px) saturate(160%)`: the fill does the legibility work and the blur only softens
  what moves underneath. Every blurred layer is recomposited on scroll, and glass over content is the failure
  iOS 26 was walked back for. `prefers-reduced-transparency` drops it to the solid surface. The sticky top bar is
  deliberately *not* glass: it is the ground colour with a gradient fade beneath, which costs nothing to composite.
- **`--shadow` belongs to floating chrome** (tab bar, rest timer, drawer, chart tooltip, a focused skip link).
  Cards are separated by tone and a hairline, as iOS 27 and Geist both do.
- **`.hazard-zone` is the one piece of gym signage kept**: a 6px diagonal yellow/black band across the head of an
  *armed* destructive confirmation, painted into the element's own background. The app has no dialogs; every
  armed confirmation is `components/HazardConfirm.tsx`. The custom-exercise list passes `striped={false}`.
- **Themes are defined three times** — bare `:root` (dark), `@media (prefers-color-scheme: light)` guarded with
  `:not([data-theme='dark'])`, and `:root[data-theme='light']` — keep all three in step. `main.tsx` sets
  `data-theme` before React renders, and `themeStore.applyTheme()` rewrites the two `<meta name="theme-color">`
  tags. **Both status-bar values follow `--ground`**, and so do the manifest's colours and the icon tile:
  `GROUND` in `scripts/brand.ts` is the single source `check:pwa` asserts against, `STATUS_BAR_COLOR` in
  `themeStore.ts` and the two meta tags in `index.html` are hand-kept copies. Safari 26 reportedly colours its
  chrome from the page background regardless, which is one more reason `body` paints `--ground`.
- **The browser's own surfaces are themed**: `::selection`, `caret-color`, `scrollbar-color`, focus rings,
  `text-underline-offset`, `-webkit-tap-highlight-color`, and `tnum` on every figure.
- **Motion is short, standard-curve and opt-out.** Colour and transform responses run 150–200ms on
  `--ease-standard`, the drawer slides 300ms on `--ease-sheet`, buttons press to `scale(0.98)`. Animate only
  transform, opacity and colour; never `transition: all`. **The signature is the stamp**: `SessionSets`'
  `set-stamped` / `badge-stamped` land a logged set washed in signal with its index filled, **hold 2.6s**, then
  release. A PWA cannot vibrate, so the stamp is the haptic. `STAMP_HOLD_MS` in `hooks/useSetStamp.ts` holds
  `flashedSetId` for the same 2600ms — **change one and change the other**. Its reduced-motion branch drops the travel and keeps the lit state.
- Shared primitives live in `index.css`, not in component files: `.card`, `.card-header`, `.card-footer`,
  `.page`, `.page-head` (with `.page-eyebrow`), `.page-group`, `.section-break`, `.title-qualifier`, `.mono`,
  `.readout`, `.tabular`, `.glass`, `.empty`, `.control`, `.btn` (+ `is-primary` / `is-danger` /
  `is-danger-quiet` / `is-quiet`), `.icon-button` (+ `is-framed`), `.back-link`, `.setting-hint`,
  `.equipment-badge`, `.hazard-zone`, `.field-label`, `.sr-only`, `.skip-link`, `.segmented` (rendered by
  `components/Segmented.tsx`). Reuse them rather than redefining borders, radii, shadows or focus rings.
- **The History charts share their Recharts styling through `components/chartStyle.ts`** (axes — the y-axis on
  the trailing side, where Apple puts it — tooltip, the measured line, the animation switch), their
  screen-reader table through `SeriesTable` and their headline figures through `FigureSummary`. Tick text is set
  in the mono voice from `TrendCharts.css`, overriding the attribute Recharts writes.
- **Component CSS is global, so class names are a single flat namespace.** Prefix a class with its component
  when the name is generic enough to collide (`.routine-delete` once leaked from the editor into Plan). The same
  trap catches element selectors: `.routine-exercise-list > li`, not `li`, or nested lists inherit the row layout.
- **Every width in the app is derived from `--app-width` (480px), and the derived one is `--measure`.** Take out
  the frame's two hairlines and the page's two gutters and what is left is `--measure` (438px), the width a card
  is read at. It never changes: above `wide` (980px) the viewport buys a second track of the same measure, never
  a wider one, which is what keeps the calendar's square cells, the readouts and every full-bleed negative margin
  working on a desktop. `--shell-wide` is two measures, the gap, two gutters and the frame; `--shell-width` is
  whichever applies, and the only thing the settings drawer anchors to.
- **Pages are laid out with `.page-columns` and `.page-column`.** `.page-column` is `display: contents` below
  `wide`, so a phone reads the cards in DOM order — which is why a track's cards must be contiguous in the
  markup. There is **one** responsive regime, `@media` on the viewport; see the breakpoint registry at the top of
  `index.css` before adding any width query.
- **The shell is a top bar, a large title and a tab bar.** `Header.tsx` is the top bar (brand mark home link,
  settings button) with a `--topbar-fade` gradient beneath it, and `.page` pads its top by the same token so
  nothing sits under the fade at rest. Each page opens with `.page-head > h1` as its large title, and the Log
  page adds today's date as `.page-eyebrow`. `TabBar.tsx` is the navigation — four `NavLink`s, styled off
  `aria-current="page"`, the current one marked by a `--thumb` pill *and* a `--signal-line` bar (the pill
  alone read ~1.1:1 on the glass) — floating at `--tabbar-bottom`, which sits over the home indicator the way iOS 26's own does. Every `.page`
  pads its foot by `--tabbar-clearance`, and by a further `--target-primary` while the rest timer shows
  (`.page:has(.rest-timer)`). `html`'s `scroll-padding-top/-bottom` (`--topbar-clearance` and the tab bar's
  clearance) keep every `scrollIntoView` — the stamped
  row, the record board's jump — clear of the bars. The top bar's side padding is `.page`'s gutter, which is
  what puts the mark on the first card's left edge and the gear on the last card's right edge at both widths.
- **Tab labels each have their own ~70px at 320px** (the widest, `Ejercicios`, measures 54px), where the old top strip gave all four 216px together and
  forced `DIARIO` over `HISTORIAL`. The budgets in `MAX_CHARS` (`lib/i18n/catalog.test.ts`) still pin the labels,
  `Añadir` on the primary action, and the two chart windows; re-measure them in Geist before raising one.
- **`--inset-top` / `--inset-bottom` wrap `env(safe-area-inset-*)`, and they are not optional.** `index.html`
  sets `viewport-fit=cover` with `apple-mobile-web-app-status-bar-style: black-translucent`, so the ground runs
  under the status bar and the content must not. The top bar's padding, the tab bar's offset, the page's foot
  and the drawer's head and foot read them. **Horizontal insets are deliberately absent** — the manifest pins
  `orientation: portrait`.
- **The brand mark is ink, not signal.** `scripts/brand.ts` holds the geometry and every icon, the favicon, the
  Android monochrome layer, the link-preview card and the in-app mark are emitted from it by
  `bun run generate-brand-assets`. The mark carries **no yellow**: yellow encodes state, and a brand that spends
  it on decoration spends the signal. The in-app mark is `currentColor`, inlined by `Header.tsx`.

## Exercise art

Every catalog entry has a drawing, so near-identical names (lying vs. seated leg curl, the seven
chest-press variants) can be told apart at a glance. `src/assets/exercises/art/` holds one
standalone `.svg` per exercise on a `0 0 128 128` canvas, registered by catalog id in
`art/index.ts`; `fallback.tsx` beside it holds the `0 0 64 64` silhouette used when there is no
drawing. `getExerciseArtImage(id)` and `getExerciseArt(id)` in `src/lib/exerciseCatalog.ts` are the
only entry points — the first returns SVG source or null, the second always returns something.

- **The drawings are `.svg` files but are never loaded as files.** They are imported with Vite's
  `?raw` and inlined with `dangerouslySetInnerHTML`. An `<img src="…svg">` is an isolated document:
  `currentColor` and `var(--signal-line)` would not resolve, and the file's own
  `prefers-color-scheme` would read the *OS* setting, which `themeStore` lets the user pin against.
  Inlining also keeps them in the JS bundle rather than emitting files into `dist/assets/`, which
  `workbox.globPatterns` does not cover — an emitted `.svg` would be silently left out of the
  precache and break offline, the same trap that applies to anything dropped in `public/`.
  **It applies to the locale catalogs too**, which is why they are `.ts` modules rather than the
  `.json` they otherwise obviously want to be: a catalog "tidied" into JSON falls outside the glob and
  breaks Spanish offline, in exactly the basement this app exists for. `check:pwa` now fails on any
  unprecached `.json` in `dist/` and says so by name.
- **No colours in `src/assets/exercises/`.** Line work inherits `currentColor`, the worked muscle
  uses `exercise-art-accent` and equipment goes inside `exercise-art-rig` (muted so the figure
  reads first at 32px). All of them are styled once in `ExerciseImage.css`, the only file that
  names a token.
- **Two tones, not one.** A drawing's limbs carry `exercise-art-limb` (one step lighter) against a
  solid torso and head. This is not decoration: a limb crossing the body in a side view merges into
  it and the figure reads as a blob, which is exactly what happens at the 32px `sm` size.
- **A view is chosen per movement, not per family.** Most are side-on; front views are for
  movements symmetric across the body (lateral raise, hip abduction). Where the two disagree the
  movement wins — `calf-raise` is the lone side view among the standing drawings because a front
  view cannot show a raised heel, and `overhead-tricep-extension` is side-on because a front view
  hides the dumbbell behind the head.
- **Equipment has to clear the body.** A bench or pad drawn under a solid torso disappears. Bodies
  on a raked pad sit offset along its normal, and rigs extend past the silhouette on at least one
  end.
- The fallback in `fallback.tsx` is **reachable but not currently reached**: every catalog id has a
  drawing, so it only fires for an id the catalog has never heard of, which `lib/backup.ts` allows
  because it deliberately doesn't validate `exerciseTypeId`. It is also what a *new* catalog entry
  renders until someone draws it — adding an exercise needs no art change. Its entries are plain
  functions returning SVG nodes, not components; `ExerciseImage` calls `art()` rather than
  rendering `<Art />`, since naming or rendering them as components trips the React Compiler's
  "cannot create components during render" rule and the fast-refresh export rule.
- To review drawings, render them to a static contact sheet and screenshot it — path data cannot be
  checked by reading it, and every real mistake in this set (equipment behind bodies, limbs merged
  into torsos, a dumbbell hidden by a head) was invisible until seen at size.
- **Size carries meaning, so keep the split.** `lg` is only for the library page, where the drawing
  *is* the content. Everywhere else it's a confirmation of something already named in text: `md`
  takes the control's own height (`--target`, the same token `.control` uses for its
  `min-height`) inline beside the picker on **both** logging forms, and `sm` is the 32px row
  thumbnail in the routine editor and today's plan. **No size carries a border.** Beside a picker and
  in the library a drawing sits on a raised, borderless tile — the picture's ground, not a container;
  `md` once wore a recessed fill *and* a border, which gave a non-interactive element the input's
  costume and left it 8px taller than the select it was documented as matching. The drawings are
  letterboxed inside their own canvas — ink fills roughly 68% of it vertically against 84%
  horizontally — so a 44px tile renders about 30px of figure. The logged-sets list (`SessionSets`) deliberately has no drawing at all —
  it's a record of what you did, not a thing you're picking from, and a thumbnail there is too
  small to help while repeating the exercise name that sits next to it.
- To review drawings, render them to a static contact sheet with `react-dom/server` and screenshot
  it — path data can't be checked by reading it.

## Favorites

A user-curated list of catalog ids, marked from the Log page's field head or from the library page, and
surfaced in two places: a Favorites drawer at the top of `/exercises` and a Favorites `<optgroup>` at the
top of every exercise picker.
It is the labelled, explicit form of the affordance the UX principle below records as tried and removed —
the value is the user's own choice rather than an inferred recency, and it carries a name.

- **It is a list beside the catalog, not a flag on an entry.** `EXERCISE_CATALOG` is a compiled constant
  with nothing to set a flag on, so favorites overlay it the way the i18n name map and the art map already
  do — keyed by id, falling through for an id that isn't there.
- **`src/store/favoritesStore.ts` keeps it in `localStorage`, not Dexie**, and the middle reason is the
  load-bearing one: nothing about a flat set of ≤91 short strings is relational; `ExerciseOptions` renders
  on the eager Log page at first paint, where a Dexie read would pop the group in a frame late; and the
  catalog it keys off is not in Dexie either. State is a single `Set<string>` rather than a list plus a
  lookup, so membership and order cannot disagree. `currentFavorites` / `applyBackupFavorites` are exported
  together for the same reason `settingsStore`'s pair is — a field added to the export and forgotten in the
  restore reads as data loss — and both file paths go through `deviceBackup`, which calls both halves.
  Sync carries the list as one `pref:favorites` entry, so the whole set is last-write-wins.
- **`favoriteExercises` (`lib/exerciseCatalog.ts`) orders them by the catalog, not by when they were
  starred.** A shortcut list that reshuffles itself is not a shortcut. Both surfaces go through it so their
  order cannot drift, and filtering the catalog is also what drops an unknown id.
- **Every exercise picker opens on the first favorite** (`defaultExerciseId`, same module, same catalog
  order). The Log page, the day page's add-set form and History's trend-chart picker all seeded from
  `EXERCISE_CATALOG[0]` — Bench Press — so a lifter who had marked their five lifts still arrived on an
  arbitrary entry on every cold launch, which is how an installed PWA is opened. It is a `useState` seed in
  all three, never an effect. On the Log page `?exercise` still wins: an instruction from the library
  outranks a standing preference. Nothing marked leaves the catalog's first entry as the default.
- **A favorite is listed twice, and that is the point.** `ExerciseOptions` emits it in the Favorites group
  *and* under its muscle: the group is a shortcut, not a move, so browsing by muscle stays complete. A
  native `<select>` resolves a duplicate value to the first matching option — the favorite one — so nothing
  reconciles them; only the React keys are prefixed.
- **Empty means absent, both places.** No section on the library page, no optgroup in the pickers — an
  emptied `<optgroup>` still renders its label, which is the same trap the `exclude` filter already avoids.
- **The mark is a bar, not a star, and that is the whole of its design.** A five-point star is rating
  iconography — the app rates nothing — so a marked cell wears a 3px `--signal-line` bar across its head,
  drawn across the card's own box (not the cell's: the columns sit flush, and a bleed to the cell edge runs
  two neighbours' bars into one rule). It reads across
  the whole grid at a glance, where a tone step on an 18px glyph does not. Yellow here is state, not
  decoration, so the palette law is satisfied rather than dodged. **The pull is `transform: scaleX()` from a
  left origin**, never an animated `width` — a width transition is layout, and the detector flags it.
- **A library card watches its own membership**, not the whole set: `ExerciseLibraryCard` selects
  `favorites.has(exercise.id)`, so marking one exercise re-renders one card rather than every mounted one
  (91 with all groups open). The page itself still reads the whole set — it needs it for the drawer list
  and the count.
- **The control is a sibling of the card's link, never a child** (`.exercise-library-card` is a whole `<a>`,
  and interactive content inside an anchor is neither valid nor operable) **and it lives in a foot row
  beside the equipment badge, not over the drawing.** It sat in the card's top-right corner once: a 40px
  button there covers canvas `x 97–128, y 0–31`, and **21 of the 91 drawings put ink under it** — including
  `pull-up`/`assisted-pull-up`, `lat-pulldown`/`straight-arm-pulldown` and all four smith-machine variants,
  i.e. exactly the pairs the drawings exist to tell apart. Re-measure before moving it back.
- **The same mark sits in the Log page's field head** (`.log-mark`, opposite "Browse all"), because a lifter
  knows "this is one of my five lifts" mid-set with the picker in front of them, and paying a route change to
  say so is the friction this feature exists to remove. It announces through the page's existing
  `LiveAnnouncer` — `toggleFavorite` returns the state it settled on for exactly that, and the two messages
  are **literal `t()` calls rather than one computed key**, since `callSites.test.ts` cannot see a key behind
  a ternary.
- **The drawer holds what it showed when it opened.** Un-marking a card used to unmount it, sliding the grid
  under the thumb between two taps and destroying the focus of the button being pressed. Marked-off cards now
  stay in place, faded, until the drawer is closed (`heldFavorites`); new marks still appear at once, and the
  summary's count stays the real one. **Both edges of the toggle release the hold**, not just the opening
  one — held only on open, a drawer whose last favorite was un-marked emptied itself under the tap that was
  expanding it.
- **`writeFavorites` fails soft and says so.** A refused local write — full quota, private browsing, an
  evicted store — returns `false` and the set is left alone, rather than throwing out of an event handler.
  `restoreDevice` wraps `applyBackupSettings`/`applyBackupFavorites` in their own `try`, because past
  `restoreBackup` the tables are already replaced: a preference write that fails there must not report
  "import failed" over a log that *was* restored, nor skip the reload three stores are waiting for.
- **The section is a `<details>` like the muscle groups, and it is shut by default.** It shipped open, on
  the reasoning that reaching a shortcut must not cost a tap; the page then opened on a grid of whatever
  that device had marked instead of on its own head and one row per shelf. The shortcut that genuinely
  costs nothing is the Favorites `<optgroup>` in every picker, and the default the pickers now open on —
  this is the library's copy of it, on the same summary/chevron/count row the groups use. Shut, it takes
  the groups' lazy build too: a closed `<details>` still holds its children and every card inlines a
  drawing.

## Custom exercises

The lifter's own exercises (`CustomExercise`, same shape as a catalog entry plus `createdAt`) live in the
`customExercises` Dexie table, because sets reference them and they have to be backed up and restored in the same
transaction as those sets.

- **The catalog lookups stay synchronous.** `getExercise`, `isBodyweightExercise` and everything built on them are
  pure and called from load math, records and the volume split, so `lib/exerciseCatalog.ts` keeps a registry
  (`registerCustomExercises`) that `customExerciseStore` fills at boot — `main.tsx` awaits it beside
  `initLocale`, so the first frame's pickers already hold them — and rewrites on every change. Nothing else may
  write the registry. Lists come from `useAllExercises()` (catalog first, then custom by creation), never from
  `EXERCISE_CATALOG` directly, or a custom exercise vanishes from that surface.
- **A change rebinds `localeStore.exerciseName`.** The function already reads the registry at call time; the new
  identity is what re-renders and re-memoises the components that printed the old name.
- **Ids are `custom-<uuid>`.** The prefix keeps one from ever colliding with a catalog id — lookups consult the
  catalog first, so a collision would silently shadow the lifter's exercise. The backup parser enforces it.
- **Delete is refused while any set references it**; those sets would read as "Unknown exercise" forever, and
  deleting history with it is not on offer. Routine entries are stripped in the same transaction instead.
- **Equipment can't cross a load-model boundary once sets exist** (`loadModelOfEquipment`) — a logged weight means
  total load, added load or a machine's help depending on the model, so the switch would re-read every set already
  logged. Any other edit is a label. A build older than `assisted-machine` refuses a record carrying it, which is the
  safe failure: a backup holding one is written as **format 4** so that build says the file is newer rather than
  broken, and sync recovers what it dropped through `RECORD_SCHEMA` (see "Sync").
- **Backup format 3 only when the file carries custom exercises.** A v2 build would restore their sets, drop the
  exercises and lose them for good on its next export; a file without any is still written as 2 so older builds keep
  accepting it. Format 4 only when one of them is on `assisted-machine` (`backupVersion`). `clearAllData` clears
  them with the log.

## Records

A set is a record (`src/lib/records.ts`) when it beats **every set of that exercise on earlier days and every
earlier set that day**, by the exercise's load model: heavier weight or a higher Epley estimated 1RM for a
loaded exercise; more added load, or more reps at the heaviest added load or with none, for a bodyweight one; less assistance, or more reps at the least
assistance yet, on an assisted machine (reps at other settings are not comparable). A loaded exercise logged at 0 (an unloaded pull-up) has no
estimate, so it is a reps record against earlier unloaded sets, and its first unloaded day is a baseline.
Strictly beating, with a tolerance on the estimate so float noise cannot split a tie.

- **No history, no records.** The day that establishes a baseline marks nothing, or every warm-up ramp would read
  as a string of PRs.
- **What a day has to beat is read once per exercise on screen** (`lib/priorBests.ts`), held in
  `workoutStore.todayPriorBests` / `historyStore.dayPriorBests` and merged as exercises appear. The form's exercise
  is loaded on selection so a record is known the moment its set lands. A failed read shows no tags — it never
  touches logging.
- The row tag, the folded-group tag and the spoken "Personal record." all derive from `recordKinds`, so they
  cannot disagree. The estimate is left out above 12 reps (`E1RM_MAX_REPS`).
- **"e1RM" is the one visible name for the estimate** — on the board, the Log page's best line, the chart legend
  and tooltip, and the tag (which exempts it from its own caps). It is defined once, under the Max weight legend,
  outside the chart's `aria-hidden` picture. `records.e1rm` ("Estimated 1-rep max") survives only for the
  screen-reader table captions. The board prints an estimate's own date when it is not the best set's day.
- **The tag names an estimate-only record** (`PR · e1RM`, `isEstimateOnly`): 100×5 under a 110×3 best is a real
  record, and a bare PR on the lighter set reads as a bug. It sits inside the edit button beside its figure, and
  its label is appended to the button's `aria-label`, since an `aria-label` hides the button's own text. On a
  folded group it follows the set count, not the top set, because the record is often not the top set.
- **A loaded set the rest misses can be a rep max** (`PR · 8RM`, `isRepMaxOnly`): the heaviest weight yet for its
  rep count, 1–12 (`REP_MAX_REPS`). `PersonalBest.repMaxes[r - 1]` is the heaviest weight for r reps *or more*, so
  100×6 also holds the 5-rep bar and 95×5 the week after is not a record. It is marked only when no weight or
  estimate record applies, since a heavier bar beats every rep max at or below its reps, and only for a rep count
  an earlier day reached: the first set of 10 is a baseline, like the first day. Exact, with no formula. A folded
  group names the rep count when its rep-max marks share one, and is a bare PR otherwise. The Log page's best
  line adds the bar for the reps being typed (`repMaxToBeat`), unless it is the heaviest weight already shown.
- **The Log page shows the number to beat** under "Last time": `bestOf(today's sets, todayPriorBests)`, which is
  what `markRecords` measures the next set against. It is absent on a baseline day, which has nothing to beat.
- **History's record board** (`RecordBoard`, `recordBoard()` in `records.ts`) lists every trained exercise's best
  over all time (not the loaded activity range), most recently improved first. It is the index into the progress
  chart: a row selects the chart's exercise (the selection lives in `History`), then scrolls to and focuses its
  heading. It is drawn in ink, because on the board a record is a value, not a state. The chart's own summary
  is therefore *latest and change since the first session*, not the bests again — it printed the board's two
  figures twice in a row. The board closes History's first track, which is what balances the two on a desktop
  and leaves the phone order (calendar, split, board, charts, bodyweight) as it was.

## Rest timer

`restStore` holds a **start time, never a countdown** — a suspended PWA runs no intervals, and a timestamp resumes
at the right time. It starts on a new set on the Log page only (the day page is typed in afterwards), counts up past
the target, holds a screen wake lock until a minute past it, vibrates once at the crossing on Android, and clears
itself ten minutes past the target. A crossing seen late (the app was suspended through it) is shown but not
buzzed or spoken. The length is a device preference (`settingsStore.restSeconds`, `null` = off), not backed up.
There is no background notification: iOS PWAs cannot schedule one reliably, and the product sends no nudges.
For the same reason it floats as a glass capsule above the tab bar rather than sitting in the form: a PWA has no
Live Activity or Dynamic Island, so a timer that scrolled away with the form would be out of sight for the whole
rest. It turns into a signal fill when the target is reached.

## Persistent storage

`lib/persistentStorage.ts` asks the browser (`navigator.storage.persist()`) to exempt the log from eviction, once
per launch after a set is written — Firefox answers with a prompt, and a prompt before any data exists asks the
lifter to protect nothing. `StorageSetting` in the Data section shows the answer and can ask again.

## Sync

Signed in, every change syncs to every device on the account, per record. Signed out, **nothing is sent** —
`runSync` returns before any request without a session, and a build without sync configured never registers the
triggers (`syncStore.test.ts` holds both). What syncs is exactly what a backup file carries: the four Dexie tables,
the bodyweight log, the unit and favorites. Theme, language and the rest timer stay on the device.

- **Changes are recorded by a DBCore middleware** (`changeTracking`), in the same transaction as the write, into an
  `outbox` table keyed `kind:id`. It widens every read-write transaction that touches a synced table to include the
  outbox, so no call site has to remember it. **A row holds no data** — a push reads the record as it is then, and
  a missing record goes up as a deletion — so any number of edits coalesce and a delete needs no tombstone on the
  device. The `localStorage` stores (`settingsStore`, `favoritesStore`) call `trackLocalChange` by hand, and each
  has `applyRemote*` writers that don't. Changes are recorded signed out too, so signing in later sends them.
- **Never `await` a native promise inside the middleware before `table.mutate`.** Dexie's transaction zone does
  not survive it and the hooks middleware below throws. Only Dexie's own promises are safe there.
- **`RECORD_SCHEMA` (`lib/sync.ts`) is bumped whenever a validator starts accepting a record an older build
  refused** — a new `Equipment` value, say. An older build drops such a record silently and saves its cursor past
  it, so nothing would ever pull it again. The session stores the schema its cursor was pulled under
  (`pulledWith`, 0 when absent), and a device behind the build's number pulls everything once, without seeding the
  outbox: what it has was already offered, and newest-wins makes the re-pull idempotent.
- **Upgrades and populate are not tracked**, nor is a transaction marked with `untrack(tx)` — which is how remote
  changes are applied without echoing straight back.
- **Stamps decide conflicts: the server keeps the newest `updatedAt` per record, and a tie keeps what it has.**
  Two stamps are deliberately weak, at 0: records that predate tracking, which `seedOutbox` queues on a device's
  first sync with an account (so a joining device adopts what is shared and contributes what is new), and *adding*
  a workout (`WEAK_ADDS`). The second is load-bearing — `loadToday` creates a bare row for today on every launch,
  and at full strength a device that had not pulled yet would erase the routine another device planned for today.
  A weak add never lowers a stamp already queued. Untouched starter routines are not seeded at all: every install
  has its own copy, and offering it would bring back one another device deleted before tracking existed.
- **The protocol is one endpoint**: `POST /v1/sync` with `{ cursor, changes }` returns
  `{ cursor, changes, more }` — everything stored since the cursor, this device's own writes included, plus the
  stored winner of any push the server refused (so a device whose clock runs behind still converges). The cursor
  is the server's, never a device clock. The client pushes 200 entries per round, holds every pulled page until the
  last, then applies them in one transaction (`applyRemote`), so a set is never written before the day or exercise
  on a later page. The cursor is saved only after that apply.
- **Echoes are dropped only after picking the newest entry per record, and only when identical to the push**
  (`sameEntry`, key-order-blind, since a document store doesn't keep key order). Filtered first, an older entry
  from another device pulled in an early round outlived the echo of this device's newer push. Matched on the stamp
  alone, a tie the server resolved in *its* favour — two devices' stamp-0 records with one id — read as an echo and
  the devices never converged.
- **A sync checks the session is still the one it started under before acknowledging or applying anything.**
  Signed out or switched accounts mid-request, the old account's records would otherwise land on the device and be
  uploaded into the new account by its first sync.
- **`applyRemote` keeps the invariants `parseBackup` enforces.** A record with a newer change queued here keeps it.
  A deletion that would strand live rows — a day with sets, a routine a day is planned from, a custom exercise with
  sets — is refused and the record is queued to go back up, so the account converges on keeping it. A set whose day
  never reached this device rebuilds the day from its id. A day planned from a routine this device lacks loses the
  plan **here only** — the routine may be one this build refused as invalid, so pushing the loss would erase a plan
  that is fine everywhere else.
- **Restoring a file or clearing data while signed in reaches every device**, because both are ordinary tracked
  writes. The Data section's warnings say so when signed in. Two details keep that true: `restoreBackup` writes days
  with `bulkPut`, since an *add* is the weak stamp-0 change, and `restoreDevice` awaits the preferences' queued
  outbox writes before it reloads — a reload aborts an IndexedDB write still in flight.
- **Sync triggers**: launch, five seconds after a local change (flushed early when the app is hidden — a suspended
  PWA runs no timers), returning to the foreground, and coming back online. Background syncs are silent apart
  from a 401, which signs out; only Sync now reports.
- After a pull that changed anything, `refreshAfterRemoteChanges` re-reads only the stores that have loaded, and
  the open day through `historyStore.refreshDay`, which unlike `loadDay` does not blank the page first.

## Accessibility contract

Five properties that are invisible until they are gone, and each one shipped broken at least once:

- **Every route names itself** via `useDocumentTitle`, and `RouteAnnouncer` speaks that name on
  navigation — in the reading language. The `SUFFIX` does **not** translate: "Lift Log" is the brand
  (PRODUCT.md, Brand Commitments). `RouteAnnouncer` itself needed no change, since it speaks whatever
  `titleStore` holds; what does matter is that `localeStore` keeps `document.documentElement.lang` in
  step, or a Spanish UI is read aloud in an English accent. Every route reported "Lift Log" before, so a tab change was silent to a screen reader
  and the back stack could not tell the Log page from a routine editor. The hook takes the title the
  page computes rather than a route `handle`, because a day page is named by its date and the editor
  by its routine — and `null` means "not read yet", which is what stops the editor announcing the
  previous page's name. Announcing rather than moving focus is deliberate: focus would fight the Log
  page's `?exercise` seed and the editor's reorder buttons.
- **Every page has exactly one `h1` and no skipped level.** History went `h1` → `h3` with nothing
  between, and the routine editor had no heading at all — on a page you navigate *into*.
- **A field error is associated, not just announced.** `aria-invalid` plus `aria-describedby`
  pointing at the message's id, on the field the error names. `role="alert"` says it once; the
  association is what a reader gets on returning to the field. `SetEditor` generates its id with
  `useId` because two of these can be open beside the page's own form.
- **The product validates, not the platform.** Every `<form>` is `noValidate` and every check is
  ours, with the message in `.field-error`. The browser's validation bubble is unstyled chrome from
  no world at all, in an app that themes the caret and the scrollbar. `min` on a date input and
  `maxLength` on a password stay — those are affordances and truncation guards, not the check.
- **`.sr-only` goes on a wrapper, never on a `<table>`.** A table sizes to its content whatever its width
  says, so the chart tables hidden that way hung out past the viewport and History scrolled sideways at 320px
  — 17px in English, 67px in Spanish, and long mistaken for the test browser's scrollbar.
- **`aria-label` needs a role that can carry it.** A bare `div` is `role=generic`, where the
  attribute is prohibited and no browser exposes it — the heatmap's future cells read as a bare
  numeral for exactly that reason. `role="img"` is what made the label reachable.

Beyond those: `.skip-link` is the first thing in the shell (inside it, so the drawer's `inert`
covers it), and every page's `<main>` carries `id="main"` as its target.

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
- **Support correcting mistakes.** If a user can create a record, they need an obvious, low-friction way to fix
  or undo it inline — don't ship one-way data entry. Skip confirmation dialogs for low-stakes, easily-repeated
  actions like removing a single set. A logged set is editable in place from both pages that list one, and a
  session can be entered against any past day (see "The day route"), so the two halves of this — *fix what is
  there* and *record what was missed* — are both covered; don't reintroduce a surface that only appends.
- **Design empty and loading states deliberately** — they're not afterthoughts. A blank "no data" screen is often
  the first thing a new user sees; give it an icon and a next action, not just a status sentence.
- **Mobile-first ergonomics. The tap floor is `--space-10` (40px), and there are no exceptions in app chrome.**
  Aim for `--target` (44px) and use `--target-primary` (52px) for a primary action. This used to read "never
  smaller than `--space-8`", which contradicted DESIGN.md's "40px minimum" — and the cost of that disagreement was
  real: two reviewers measured the same controls and reached opposite verdicts, and a 32px row of controls shipped
  because one of the two documents permitted it. `--space-8` is a spacing step, not a tap target.
  The single standing exception is the calendar's day cells, which are fluid squares in a seven-column grid: 7×44
  plus gaps needs 332px before any gutter, so 320px cannot hold them. They measure ~44px at 390px and ~37px at
  320px, bought by running the grid (and its weekday initials) out into the card's padding — 8px short of the
  border, 4px at 360px with hairline gaps. **The card itself keeps the page's edges**: it used to widen on
  negative margins instead, and stood 8–12px proud of every other card on the route. Anything that is *not* geometrically forced
  holds 40px. And no hover-only affordances for actions that matter on mobile (delete, expand,
  etc.) — hover can enhance an affordance but must never gate it on a touch device. `title` counts as hover-only:
  the heatmap's cells carry their day number as real content because a tooltip is dead on a phone.
- **320px is a supported width**, not just 390px. Each tab keeps ~70px there, and the top bar tightens its gutters
  under 360px. Check `scrollWidth` at 320 after touching the chrome — the old top tab strip overflowed it twice.
- **Motion is opt-out everywhere.** Every animation has a `prefers-reduced-motion: reduce` escape, including the
  Recharts series — those animate on mount from JS and know nothing about CSS media queries, so `lib/motion.ts`
  reads the preference once at module load: the charts pass it as `isAnimationActive` and the JS scrolls
  take its `SCROLL_BEHAVIOR`. Motion started from JS reads it there rather than querying again.
- **Reordering is up/down buttons, never drag-and-drop** (see the routine editor). Touch input doesn't fire
  HTML5 `dragstart` on iOS Safari, so a draggable list would be a desktop-only affordance in a mobile-first app —
  the same failure mode as a hover-gated action. A pointer-events implementation would need hit-testing,
  autoscroll, scroll-locking and a parallel keyboard path for a list of half a dozen items.
- Reuse the existing token system (see "Design system" above) for any new UI — polish comes from consistent
  spacing/color/motion applied everywhere, not one-off values in a single component.

## Code splitting

The Log page is the cold-launch surface and everything else is a separate chunk. Adding a page
means adding a split route, not an import at the top of `router.tsx`.

- **`src/router.tsx` splits every route but the index.** They use react-router's own `lazy`
  (`lazy: async () => ({ Component: (await import('./pages/X')).default })`), not `React.lazy`:
  the data router holds the current page on screen until the chunk resolves, so a navigation
  never paints a spinner where a page was. Home is eager because it is `start_url`, every
  launcher shortcut and every resume.
- **`src/lib/warmRoutes.ts` pulls the chunks in on idle**, one per idle slice, called once from
  `AppLayout`. Splitting alone would only *move* the cost to the first tap on a tab, mid-set.
  The order is deliberate — parsing a chunk is not interruptible once it starts, so the charting
  library, which is larger than every other chunk put together, goes last. Failures are
  swallowed: offline before workbox finished precaching is a normal state, and the route's own
  `lazy` refetches.
- **`TrendCharts` is split out of the History chunk as well**, because Recharts is the single
  largest thing the app can load and the calendar — which is the way into every day — must not
  wait on it. Its Suspense fallback is `null` on purpose: that region is already empty for the
  first tick while the activity read returns from Dexie.
- **`SettingsDrawerBody` is split from `SettingsDrawer`**, so backup, restore and the whole sync
  client load with the drawer rather than with the app. The shell (backdrop, panel, head, slide)
  stays eager — it is what the gear animates on the first tap — and the body is mounted on first
  open and *kept* mounted, because the drawer takes 0.25s to slide shut and has to be showing
  its contents the whole way out.
- **The split is safe offline only because workbox globs `**/*.js`** — every chunk is precached
  like the old single bundle was, and a chunk the precache misses is not a slower first paint but
  a route that throws when tapped in a basement. `check:pwa` asserts it **both ways** now: every
  precached URL exists in `dist/`, and every emitted `assets/*.{js,css}` is in the precache.
  Verified end to end by killing the origin after the worker installed — cold start, every split
  route, the drawer and the 378KB charts chunk all served from `cache-storage`.
- **The Spanish catalog is its own chunk**, `import()`ed and awaited in `main.tsx` before the first
  render. English is static and rides in the shared launch chunk, because it is the fallback every
  locale falls back to. `check:pwa` asserts the `es-*.js` chunk exists — a tree-shake or a bundler
  change that folded it into the entry would ship a build that looks fine and either bloats the English
  launch path or cannot switch language at all.
- **The exercise catalog and its 91 drawings are pinned to `exercise-catalog`**, for the reason below —
  and it had already gone wrong that way once. The art is reachable from the eager Log page and from the
  Exercises route, so the chunker hoists it; adding the i18n layer changed the sharing graph enough to
  flip *how*, and it came out as a 135KB chunk named `compiler-runtime` after whichever module Rollup
  happened to pick. A chunk named for something it does not contain is a debugging trap.
- **Dexie is pinned to its own chunk by `build.rollupOptions.output.manualChunks`.** It had been a
  separate chunk for a long time without being asked to be — it is reachable from the eager Log page
  and from four split routes, which is the shape the chunker hoists on its own. That is a heuristic,
  not a contract, and it flipped: an unrelated edit to the stores merged 98KB of it into the entry,
  which moved the launch payload by about a kilobyte and turned the chunk-size warning from silent
  to firing. Naming it also keeps its hash, and its precache entry, stable across builds that only
  touch our own code.
- `bun run build` no longer prints a chunk-size warning. If it starts again, something large has
  landed back on the launch path — or a shared chunk has stopped being emitted and folded into the
  entry, which looks identical in the warning and is not the same problem. Check whether the entry
  grew or whether a chunk disappeared before hunting for a new dependency.
- **`vite.config.ts` preloads both fonts** (the Geist and Geist Mono variable files) from a small
  plugin that reads their hashed names out of the bundle. Without it the browser cannot know a
  font exists until it has fetched *and parsed* the stylesheet declaring it, so a cold first load
  paints its opening frame in the fallback face. Two variable files are the whole type system, so
  there is nothing left to discover later.
- **The exercise drawings stay on the launch path, and that is correct.** The Log page's picker
  shows one at first paint, so deferring them would make the primary surface pop its illustration
  in. They are ~100KB of markup that gzips to ~10KB, and they are why the `Exercises` route chunk
  is only 2KB — the art is already in the launch chunk it shares.
- **The exercise library builds a group's grid on first open, not at mount.** A shut `<details>`
  still holds its children, and every card inlines a drawing — rendering all seven groups up
  front built ~2,500 DOM nodes to show seven closed rows. It is 127 at rest now.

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
- Icons are generated, not hand-drawn, and the generator is **ours**: `scripts/brand.ts` is the single source
  of geometry and `bun run generate-brand-assets` emits `public/logo.svg`, `logo-mono.svg`, the `pwa-*` /
  `maskable-icon-*` / `monochrome-icon-*` / `apple-touch-icon-*` PNGs, `og-card.png`, `favicon.ico` and
  `src/assets/brand/mark.svg`. Don't hand-edit any of them — edit `brand.ts` and regenerate.
  This replaced `@vite-pwa/assets-generator`, and the reason is worth keeping: its `minimal2023Preset` decides
  the ground and the padding for you, and shipped unexamined its defaults *became* the brand — a white tile in
  a design system that contains no white, and a maskable mark using 53% of the area its safe zone allowed.
  A generated asset is still a design decision, so the decisions are made in `brand.ts` and asserted by
  `check:pwa`.
- **The maskable contract is a circle, and a bounding box cannot see it.** `maxInkRadius` measures corner
  distance against the 204.8 safe radius on a 512 canvas; a mark whose *box* measures a comfortable 79% still
  has its corners out at radius 286. `check:pwa` fails the build if the geometry overflows.
- **The two small favicon renditions are hand-placed, not downscaled.** `favicon.ico` carries authored 16, 32
  and 48 images. At 16px a 512-unit bar lands on a fraction of a pixel and antialiases into a grey ghost, and
  a barbell without its bar is two blobs.
- No service worker in `bun run dev` — `devOptions.enabled` is deliberately left off. It generates a dev-mode SW
  by globbing `dev-dist` for precache entries at the exact moment it's about to create that directory, so the glob
  always comes up empty and logs a "doesn't match any files" warning on every dev-server start; it also mangled
  the dual light/dark `<meta name="theme-color">` tags under HMR (see "Design system") in a way that didn't
  reproduce in a real build. Neither affects the production build. **Test PWA/offline/installability behavior with
  `bun run build && bun run preview`, not `bun run dev`.**
- Manifest fields (name, theme/background color, icons) live inline in the `VitePWA({ manifest: {...} })` call in
  `vite.config.ts` — update them there, not in a separate manifest file.
- **One build, one manifest, one `lang`, and it stays `en`.** The spec has no per-locale field, so the
  installed app's name, description and launcher shortcuts are English whatever the in-app language is;
  two of those three are brand strings anyway. Shipping a second `manifest-es.webmanifest` and swapping
  the `<link>` is **not** the fix — `.webmanifest` is not in `workbox.globPatterns` either, and today's
  is precached only because the plugin injects it itself, so a hand-added one would be absent offline on
  the very file that gates installability. `index.html` keeps `lang="en"` as the pre-JS floor and
  `localeStore` rewrites `document.documentElement.lang` before the first render; `check:pwa` pins both
  halves so they cannot drift.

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

## Security headers

- **The CSP is what keeps an injected script from reading the 30-day sync token out of `localStorage`.**
  `scripts/securityHeaders.ts` is the one list of response headers; the `lift-log:security-headers` plugin in
  `vite.config.ts` writes it to `dist/_headers` after every build, which Cloudflare Pages serves as-is and the
  Dockerfile rewrites into the `security-headers.conf` that `nginx.conf` includes in **every** location (a
  location with its own `add_header` inherits none from the server block).
- **It is generated, not written down, because two inputs only exist at build time**: the API origin
  (`VITE_API_URL`) for `connect-src`, and the hash of `index.html`'s inline boot script for `script-src`. That
  script stays inline on purpose — it is the recovery path when no other script arrived — so **edit it freely;
  the hash follows**. Google Identity Services' origins are allowed only in a build that can sign in.
- `check:pwa` fails if `_headers` is missing, allows `'unsafe-inline'` scripts, or no longer matches the inline
  script; CI's docker job asserts nginx actually sends the policy. `functions/_middleware.js` copies the headers
  `env.ASSETS.fetch` returns rather than building its fallback response from scratch, which would drop them.
- `'unsafe-inline'` stays in `style-src`: the boot fallback carries its own styles because the stylesheet may be
  what failed, and Google's button injects some. Screen wake lock is deliberately not in `Permissions-Policy` —
  the rest timer uses it.

## Architecture direction

- All data lives on-device (IndexedDB via Dexie); the app must function with zero network connectivity. Don't
  assume a network round-trip will ever succeed.
- Zustand stores are a reactive cache over Dexie, not an independent source of truth: read initial state from
  Dexie, write through to Dexie on every mutation, and avoid holding state in a store that isn't also persisted.
  `syncStore` is the one deliberate exception — it holds remote session state, which has no Dexie row.
- **Dexie fails soft too, and `lib/storageError.ts` is the only place that says so.** The "every call fails
  soft" rule below was written for the network and left the *local* stores with no catch at all, which is the
  worse half: a rejected write — a full quota, private browsing, an evicted store — threw out of an async event
  handler, left the fields untouched and drew nothing, so tapping ADD SET in a basement was indistinguishable
  from a tap that missed. Two rules now:
  - **A refused write reports and keeps the input.** `useSetLogger` catches all three mutations, puts
    `WRITE_FAILED` in the form's existing `.field-error` slot and announces it. **It must never clear the
    fields on failure** — they are the only place those two numbers exist.
  - **A refused read resolves rather than hanging, and says which it was.** `loadToday`, `loadPlan`, `loadDay`
    and `loadRecentActivity` each set a `*Failed` flag beside their existing `*Loaded` one, because
    "still reading", "nothing logged" and "couldn't look" are three different screens and the third used to
    render as one of the first two — History told a user with six months of history to log their first set.
    A failed *refresh* leaves the data already on screen alone; these re-run when the bodyweight setting
    changes, over a live page.
- Keep offline-first/installable PWA properties in mind for every feature — service worker caching strategy and
  manifest correctness matter as much as the UI.
- **A sync server exists (`../server/CLAUDE.md`), and it changes nothing about the rules above.** Every device keeps
  the whole log, so the server is how devices meet, not where the log lives. Three constraints follow, and they are not negotiable:
  - **Network calls live only in `src/lib/api.ts` and `src/store/syncStore.ts`** — plus `src/lib/googleSignIn.ts`,
    which loads Google's sign-in script and nothing else. No feature, page or store may fetch. If a new feature
    seems to need one, it belongs behind those modules or it doesn't belong.
  - **Every call fails soft.** Offline is the normal state, not an error path. A failed request produces a message
    and nothing else — never a blocked UI, never a thrown rejection, never a signed-out user. A background sync is
    the sharpest case: it signs out on a 401 and stays *silent* on a network failure, because signing someone out
    for training in a basement would be the worst possible reading of that failure.
  - **`VITE_API_URL` and `VITE_GOOGLE_CLIENT_ID` gate the whole feature.** With either unset, `syncConfigured()` is
    false and no account UI renders — the
    app is exactly the offline-only one. The component code is still bundled (the check is a runtime one, kept that
    way so `api.test.ts` can stub the environment), so "unset" means *unreachable*, not *absent from the build*.

## Design detector

`client/DESIGN.md` is a **symlink to the repo root's**, and it is load-bearing rather than tidy: Impeccable's
detector resolves a design system by walking up from the file it is scanning and stops at the first
`package.json` without one beside it. `client/package.json` was that boundary, so its four token rules —
colour, radius, font-size, font — silently returned nothing for the entire client tree while still exiting 0.
A canary with `#3b82f6` and `border-radius: 14px` inside `client/` reported zero findings before the symlink
and two after. Delete it and every scan of this app goes quietly blind again.

## Commands

```bash
bun install                  # install dependencies
bun run dev                  # local dev server (no service worker — see PWA section)
bun run build                # type-check (tsc -b) + production build (emits sw.js, manifest.webmanifest)
bun run preview              # preview the production build
bun run lint                 # eslint .
bun run typecheck            # tsc -b on its own, without the vite build
bun run test                 # vitest run (unit tests over src/lib/, node environment)
VITE_API_URL=http://localhost:4001 VITE_GOOGLE_CLIENT_ID=<id> bun run build   # sync enabled (either unset = offline-only)
bun run test:watch           # vitest in watch mode
bun run check:pwa            # assert dist/ is a correct PWA build (run after `bun run build`)
bun run generate-brand-assets # regenerate every icon/favicon/mark from scripts/brand.ts
```

## CI

`.github/workflows/ci.yml` runs on every push to `main` and every PR (skipping doc-only and `server/`
changes). Two parallel jobs:

- **client** — `bun install --frozen-lockfile`, then `lint` → `test` → `build` → `check:pwa`, and uploads
  `dist/` as an artifact. Bun is pinned by `client/.bun-version`; the install cache is keyed on `bun.lock`.
- **docker** — builds `client/Dockerfile` and smoke-tests the running nginx: `/`, `/sw.js` and
  `/manifest.webmanifest` must be `no-cache`, `/assets/*` must be `immutable`, every response must carry the
  Content-Security-Policy, and an unknown client route must fall back to `index.html`. Those are `nginx.conf`
  properties nothing else exercises.

**Tests are Vitest, configured in `vitest.config.ts` — deliberately separate from `vite.config.ts`,**
which carries VitePWA and the React Compiler babel pass that a node-environment unit run doesn't want.
Coverage today is the pure modules in `src/lib/` (`backup`, `load`, `heatmap`, `trends`, `date`,
`groupSets`, `api`, `formatDate`, `fieldLabels`, and the whole of `i18n/`).

**`i18n/catalog.test.ts` stands in for the component tests this project does not have, and weakening
it is not a refactor.** `tsc` catches a key missing from a catalog; nothing else catches a placeholder
dropped from one form of a plural, a Spanish string still in English, an exercise added without a
translation, or a nav tab that grew past the width it has to fit. `i18n/callSites.test.ts` is the other
half: it reads the source with `import.meta.glob(..., '?raw')` — not `node:fs`, which
`tsconfig.app.json`'s restricted `types` would reject — and checks that every `t('key', { … })` supplies
the params its message declares. That is the only thing standing between a forgotten param and a literal
`{reps}` rendered into a screen-reader label. It was written line-by-line first, which matched 201 calls
and silently skipped every multi-line one — i.e. all the ones worth checking — so its first assertion is
that it is still finding what it is meant to be finding.

`localeStore` is the one preference store with a test, because two of its rules are decisions rather
than plumbing: a *detected* language must never be written to storage as if it were chosen, and a
catalog that will not load must report English rather than leave the app in a half-Spanish state.
`fake-indexeddb` (a dev dependency, imported as `fake-indexeddb/auto` at the top of a test) now covers the sync
path: `lib/sync.test.ts` exercises the middleware, the v8 migration and `applyRemote`'s merge rules, and
`store/syncStore.test.ts` holds the signed-out-sends-nothing promise. Under fake timers there, fake only
`setTimeout`/`clearTimeout` — fake-indexeddb schedules on `setImmediate`. The other stores and `workoutDay.ts`
are still uncovered. Use explicit `import { describe, it, expect } from 'vitest'` rather than
`globals: true` — `tsconfig.app.json` restricts ambient `types`, and test files are type-checked by
`tsc -b` along with the rest of `src/`.

`scripts/check-pwa-build.ts` is what enforces the invariants in the PWA and Design system sections that
are otherwise invisible until a real install breaks: at least one `.woff2` in the precache,
`skipWaiting`/`clientsClaim` present in `sw.js`, `index.html` and `manifest.webmanifest` precached, every
precached URL and every manifest icon actually present in `dist/`, and a maskable icon. Add an assertion
there when you add a PWA property that can silently regress.
