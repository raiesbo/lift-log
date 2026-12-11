# UI and data-visualisation patterns for presenting lifting progress (mobile-first PWA)

Research date: 2026-12-10. All findings come from pages opened with a fetch tool unless marked **[snippet only]**. A snippet-only finding comes from a search-result summary because the page refused automated fetches (HTTP 403): fitbod.me, help.fitbod.me, help.hevyapp.com, whoop.com. Treat those findings as weaker evidence.

## Exercise detail screens: how apps chart e1RM, heaviest weight, best set and volume over time

### Takeaway
The leading loggers have converged on the same exercise-detail layout:
- A **metric-switchable line chart** (heaviest weight / e1RM / best-set volume / session volume / reps), with a **range selector**.
- Below it, **record tiles** (heaviest, e1RM, best set, best volume).
- A **rep-max table** ("best weight at each rep count").
- A separate **History** tab: a reverse-chronological list of sessions.

None of the pages I opened describes trend lines or smoothing on these charts. PR markers live mostly in lists and badges rather than on the chart itself.

### Cited Findings
- **Hevy, Summary tab.**
  - Shows "your performance on a graph". You tap different metrics to plot them: heaviest weight, 1RM, set volume, session volume, and for some exercises reps, duration and distance — [Hevy: Exercise performance](https://www.hevyapp.com/features/exercise-performance/)
  - Time ranges are last 3 months, last year, and all time. The free plan is limited to 3 months — [Hevy: Exercise performance](https://www.hevyapp.com/features/exercise-performance/)
- **Hevy, record tiles below the chart:** "the heaviest weight used, your true or projected 1RM, and your best set and session volume" — [Hevy: Exercise performance](https://www.hevyapp.com/features/exercise-performance/)
- **Hevy, "Set Records":** "the maximum amount of weight you've lifted for a given number of reps", which is a rep-max table. Records are type-aware:
  - Bodyweight exercises show "the most reps you've done in a set and a workout".
  - Duration exercises show the best time.
  - Cardio exercises show distance and best times.
  - Source: [Hevy: Exercise performance](https://www.hevyapp.com/features/exercise-performance/)
- **Hevy, Strength Level:** for barbell deadlift, squat and bench press, the bottom of the Summary tab shows a Beginner/Intermediate/Advanced/Elite level relative to people of similar age, weight and sex — [Hevy: Exercise performance](https://www.hevyapp.com/features/exercise-performance/)
- **Hevy, History tab:** lists every workout that included the exercise. Tapping one opens the full session — [Hevy: Exercise performance](https://www.hevyapp.com/features/exercise-performance/)
- **Hevy, sharing:** a share icon at the top right shares a summary of the exercise's performance and records — [Hevy: Exercise performance](https://www.hevyapp.com/features/exercise-performance/)
- **Boostcamp, Records (Pro).**
  - Shows best set, actual and estimated 1RM, max volume, and a **Best Performance table for each rep count from 1 to 12, with dates** — [Boostcamp: Personal records](https://www.boostcamp.app/features/personal-records)
  - e1RM uses the Brzycki formula, weight × 36 / (37 − reps), applied only to sets of 1–12 reps. The page notes that sets above about 10 reps give only rough estimates — [Boostcamp: Personal records](https://www.boostcamp.app/features/personal-records)
  - Warm-up sets are excluded from records — [Boostcamp: Personal records](https://www.boostcamp.app/features/personal-records)
- **Boostcamp, Charts (Pro):** plot estimated and actual 1RM, total volume, best set and max consecutive reps, with **daily, weekly or monthly aggregation** — [Boostcamp: Personal records](https://www.boostcamp.app/features/personal-records)
- **Boostcamp, PR baseline reset:** you can "set a new PR start date" for an exercise. New records then count from that date and history stays intact (useful after injury or a long break) — [Boostcamp: Personal records](https://www.boostcamp.app/features/personal-records)
- **JEFIT, per-set e1RM:** each set on the log screen carries a "1RM label" with its estimated 1RM, so the strongest set stands out even when reps differ — [JEFIT: One rep max](https://www.jefit.com/features/one-rep-max)
- **JEFIT, 1RM chart:**
  - Ranges are 14 days, 1 month, 3 months, 6 months, 12 months, and lifetime.
  - For the selected range it summarises Max 1RM, Min 1RM, and total volume.
  - The page names only "a standard 1RM formula". It says estimates are most reliable from sets of about 10 reps or fewer.
  - Source: [JEFIT: One rep max](https://www.jefit.com/features/one-rep-max)
- **JEFIT Elite, 1RM analysis:** shows whether e1RM is "going up, holding, or dropping" — a categorical trend label rather than a drawn trend line — [JEFIT: One rep max](https://www.jefit.com/features/one-rep-max)
- **StrengthLog, Records page:**
  - One tab per **year** plus an all-time (PR) tab.
  - Tapping a record type, such as 4RM, shows that rep-max's progress "as both a graph and a list".
  - Source: [StrengthLog help: records](https://help.strengthlog.com/?p=535)
- **Strong:** the App Store listing says "Track your progress with graphs for Volume and 1RM Progression" and "Advanced Statistics show your personal records and progression". Recent bug-fix notes mention "Exercise Charts not showing all datapoints" and "Expanding a chart may open the wrong chart". That implies a compact chart that expands to a full view — [Strong on the App Store](https://apps.apple.com/app/id464254577)
- **Fitbod [snippet only]:**
  - Charts track up to 7 metrics, including "Estimated Strength (formerly known as Projected 1 Rep Max)".
  - A Results tab lists each set's reps, weight and records.
  - Source: [Fitbod blog: exercise history & records](https://fitbod.me/blog/exercise-history-and-records/) (403 when fetched)

### Inferences
- **Canonical layout** for a Lift Log exercise screen:
  1. Headline number and delta.
  2. Chart with a metric selector: e1RM / heaviest / best-set volume / session volume.
  3. Range chips: 3M / 1Y / All. JEFIT's 14D is rarely useful for a lift trained 1–2×/week.
  4. Record tiles.
  5. Rep-max table for 1–12 reps, with dates.
  6. History list.
- Because Lift Log is local-first with no paywall, it can show "All" by default for sparse data. The 3-month cap is a monetisation choice, not a UX one.
- **e1RM:** state the formula and restrict it to about ≤10–12 reps (Boostcamp and JEFIT both caveat high-rep estimates), and exclude warm-ups.
- **"PR since date" / yearly records:** StrengthLog and Boostcamp offer these. They are cheap to compute locally and give returning or older lifters reachable wins.

### Gaps
- I could not open Strong's help centre. There is no verified description of Strong's Records tab layout or chart interaction (scrubbing, PR dots).
- I could not open Fitbod's or Whoop Strength Trainer's pages (403). There are no verified details for Whoop's muscular-load UI.
- Garmin Connect: the manuals I found cover only on-watch set/rep logging, not progress charts or muscle maps ([Garmin manual](https://www8.garmin.com/manuals/webhelp/GUID-91BDFC0A-876D-451A-AF8E-8DD63A4D6B85/EN-US/GUID-49D892BF-429E-454D-B0C6-D4AE07E9D4A0.html)).
- Apple Fitness: I found no strength-specific progress chart documentation.
- No source I opened documents **trend lines/smoothing or PR dots drawn on the chart** in any of these apps. It is unknown whether they plot every session or the per-session best.

## In-workout progress cues: previous numbers, "beat last time" targets, live PR detection and celebration, suggested next weight

### Takeaway
The standard cue is a **PREVIOUS column** next to each set row, showing last session's set-by-set values. **Live PR** detection fires when a set is ticked complete, as a banner (Hevy), a badge on the set (Boostcamp), or "PR!"/"YR!" markers (StrengthLog).

On a PWA, haptics are the weak point:
- `navigator.vibrate` is unsupported on every iOS browser.
- The iOS `<input type=checkbox switch>` haptic workaround works only on direct user taps, and one source claims Apple patched it in iOS 26.5.

### Cited Findings
- **Hevy, PREVIOUS column [snippet only]:**
  - Shows set-by-set results from the last time you did the exercise.
  - Configurable to use any past workout or only the current routine (Settings > Workout > Previous Workout Values).
  - Appears only while logging a live workout.
  - Source: [Hevy help: previous workout values](https://help.hevyapp.com/hc/en-us/articles/36011896355479-How-to-Use-Previous-Workout-Values-to-Improve-Performance-in-Hevy) (403 when fetched)
- **Strong:** has a "previous set values" concept. A bug-fix note reads "Previous set values from other Templates may appear when editing Templates" — [Strong on the App Store](https://apps.apple.com/app/id464254577)
- **Hevy, Live PR:**
  - Fires on "new best 1RM, heaviest weight lifted for multiple reps, set volume, most reps, or duration".
  - When a set is marked complete after beating a best, "you're presented with a banner, and your new PR is saved for the workout".
  - Opt-in toggle: Profile → gear → Workouts → Live Personal Record Notification.
  - Source: [Hevy: Live PR](https://www.hevyapp.com/features/live-pr/)
- **Hevy, first-time rule:** a first-time exercise does not trigger a PR because "there wasn't a previous performance value to compare it to". A tie with an earlier best also does not trigger one — [Hevy: Live PR](https://www.hevyapp.com/features/live-pr/)
- **Boostcamp:**
  - "a PR badge appears on the set", and "Unchecking the set removes it". The PR state follows the set's completion state.
  - PR types: top weight, max set volume, estimated 1RM, actual 1RM.
  - Source: [Boostcamp: Personal records](https://www.boostcamp.app/features/personal-records)
- **StrengthLog:**
  - Marks a "Yearly Record (YR!)" and a "Personal Best (PR!)" on the set where they happen. In the help example, a YR lands on set 3 and a PR on set 4.
  - The app notifies you of new records.
  - Source: [StrengthLog help: records](https://help.strengthlog.com/?p=535)
- **JEFIT:** a message appears when you beat your best, and new records are listed in the workout summary — [JEFIT: One rep max](https://www.jefit.com/features/one-rep-max)
- **No confirmed sound/confetti/animation:** none of the Hevy, Boostcamp or StrengthLog pages mentions sounds or animations for PRs. Only banners, badges and markers are documented — [Hevy: Live PR](https://www.hevyapp.com/features/live-pr/), [Boostcamp](https://www.boostcamp.app/features/personal-records)
- **Haptics on the web, Vibration API:**
  - The API "does nothing if the device doesn't support it" — [MDN: Vibration API](https://developer.mozilla.org/en-US/docs/Web/API/Vibration_API)
  - Safari on iOS is not supported in any listed version (3.2–27.2). Chrome for Android and Samsung Internet support it. Firefox desktop dropped support from version 129 — [caniuse: navigator.vibrate](https://caniuse.com/mdn-api_navigator_vibrate)
- **Haptics on the web, iOS switch workaround:**
  - Safari 18 added haptic feedback for `<input type=checkbox switch>` on iOS. Ionic used a hidden switch and label to bring haptics to PWAs — [search summary citing Safari 18 release notes](https://developer.apple.com/documentation/safari-release-notes/safari-18-release-notes.md); [Ionic issue #29942](https://github.com/ionic-team/ionic-framework/issues/29942)
  - WebKit bug 285120 reported that the switch haptic could be triggered from JavaScript without user activation. It was RESOLVED FIXED on 2025-01-03 (288403@main), so haptics now need real user activation — [WebKit bug 285120](https://bugs.webkit.org/show_bug.cgi?id=285120)
  - The `ios-haptics` library README says the overlay-switch method works on "ios 17.4 to 26.4" and that "apple patched it in ios 26.5". **This is unverified:** I found no Apple or WebKit source for the patch — [ios-haptics README](https://unpkg.com/ios-haptics@3.1.1/README.md)
- **Suggested next weight:** JEFIT's 1RM analysis gives an up/holding/dropping label ([JEFIT](https://www.jefit.com/features/one-rep-max)). Fitbod's recommendation engine exists, but its help pages were not fetchable **[snippet only]** ([Fitbod help: How Fitbod creates your workout](https://help.fitbod.me/hc/en-us/articles/360004429814-How-Fitbod-Creates-Your-Workout)).

### Inferences
- **In-workout pattern for Lift Log:**
  - Previous values go in a dim, tabular "PREV" column, or as placeholder text in the weight/reps inputs, so tapping them copies the values in.
  - Evaluate the PR when the set is ticked complete. Remove the badge when it is unticked (Boostcamp).
  - Suppress PRs on an exercise's first session and on ties (Hevy).
  - Exclude warm-ups.
- **Celebration should be visual-first:** an inline badge on the set row plus a transient banner/toast. Respect `prefers-reduced-motion` for any confetti.
- **Haptics as progressive enhancement:** call `navigator.vibrate` only when it is present (Android). Treat iOS as having no haptics. Never encode meaning in haptics alone.
- PR detection runs entirely on local data, which suits offline-first. With multi-device sync, a PR earned offline on one device may later be superseded by a synced record. Compute badges from the merged log rather than storing them.
- **Yearly or "since date" records:** StrengthLog's YR! and Boostcamp's PR-start-date are a low-cost way to keep cues firing for long-term lifters.

### Gaps
- No verified source on whether Hevy, Strong or StrengthLog use confetti, sounds or native haptics for PRs. Their pages do not mention them.
- No verified documentation of the "suggested next weight" UI in Fitbod, Boostcamp or Strong (pages blocked or not found).
- The iOS 26.5 haptics patch claim is unconfirmed.

## Post-workout summaries and share cards

### Takeaway
Summaries centre on totals (workouts, duration, volume, sets), PRs, muscle distribution, and comparisons. Hevy auto-generates several shareables per finished workout, plus a monthly report with month-over-month comparison. I found no detailed field list for a single in-app "workout complete" screen.

### Cited Findings
- **Hevy, per-workout shareables:**
  - "as soon as you log a workout and mark it as complete, Hevy generates multiple shareables". They cover PRs, training volume, a muscle distribution chart, and comparisons, e.g. "You lifted a total of 13 264 kg. That's like lifting a truck!"
  - Backgrounds can be light, dark, or **transparent**, for overlay on selfies or video. Overlay size, position and tilt are adjustable.
  - Shareables go directly to Instagram Stories or can be saved to the gallery.
  - Source: [Hevy: Shareables](https://www.hevyapp.com/features/shareable/)
- **Hevy, monthly report:**
  - "number of workouts for the month, total duration, training volume, and sets", plus monthly PRs, a calendar of consistency, a muscle distribution chart with summary, and most-done exercises — [Hevy: Shareables](https://www.hevyapp.com/features/shareable/)
  - A bar graph compares workouts, duration, volume and sets across months. Muscle distribution is compared with the prior month **[snippet only]** — [Hevy: Monthly report](https://www.hevyapp.com/features/monthly-report/)
- **JEFIT:** new records are listed in the workout summary — [JEFIT: One rep max](https://www.jefit.com/features/one-rep-max)
- **Strong:** a bug fix "History Workouts may show 0 PRs after finishing workouts with PRs" indicates the workout history card shows a PR count — [Strong on the App Store](https://apps.apple.com/app/id464254577)

### Inferences
- **Minimal useful summary:**
  - Duration, total sets, total volume.
  - PR count with a list.
  - Muscles hit: a body map or bar list.
  - Per-exercise delta vs last time (e.g. "+2.5 kg on top set").
- **Volume equivalences** ("like lifting a truck") are a recognised framing device. They need careful i18n (units, and Spanish number formatting such as "13 264 kg" / "13.264 kg").
- **Share cards in a PWA** can be rendered client-side (canvas/SVG → PNG) and handed to the Web Share API. I did not research Web Share API support for files on iOS in this pass.

### Gaps
- No verified field-by-field description of Strong's, Fitbod's or Boostcamp's post-workout screen.
- Web Share API (Level 2, files) support in iOS standalone PWAs not researched.

## Dashboards: weekly/monthly overview, muscle body maps, calendar heatmaps, streaks, strength-standard gauges, radar charts

### Takeaway
Typical dashboard pieces:
- A **body diagram** of sets per muscle (Hevy) or of recovery % (Fitbod).
- **Sets-per-muscle-group bar/line charts** over selectable ranges.
- A **calendar** with workout days marked.
- A **weekly (not daily) streak**: Hevy, and Strong's widgets.
- **Percentile-based strength tiers** (Strength Level, embedded in Hevy).

NN/g's guidance favours linear bars over radial gauges. Radar charts are area/angle-based encodings that NN/g rates as harder to read.

### Cited Findings
- **Hevy, Statistics** — [Hevy: Gym performance](https://www.hevyapp.com/features/gym-performance/):
  - "Last 7 Days Body Graph": a body diagram of trained muscles.
  - "Set Count Per Muscle Group": choose any number of muscle groups. Ranges are 30 days / 3 months / 1 year / all time, in weekly, monthly or yearly buckets.
  - "Muscle Distribution (Chart)": workouts, duration, volume and sets.
  - "Muscle Distribution (Body)": sets per muscle on a body diagram, with week switching.
  - "Main Exercises".
- **Hevy, calendar and streak** — [Hevy: Gym consistency](https://www.hevyapp.com/features/gym-consistency/):
  - Calendar days with a session get a blue circle. The view can show a year or the whole history. The user chooses the first day of the training week.
  - The streak is **weekly**: it "keeps track of the number of consecutive weeks you've logged at least one session".
  - After a missed week, a later week's session is "added to your previous streak to extend it instead of starting from zero". The streak is forgiving.
  - The calendar also shows "how many rest days you've had since your last workout".
- **Strong, widgets:** "Calendar home screen widget for tracking monthly workouts and weekly streaks", an "Activity widget", and a "Workouts Per Week" widget — [Strong on the App Store](https://apps.apple.com/app/id464254577)
- **Fitbod, muscle recovery [snippet only]:**
  - Each muscle group has a recovery % (0–100), shown as a heat map on the Body tab. Below 50% is "mostly fatigued". Full recovery is estimated at up to about 7 days.
  - The Overall Strength Score averages per-muscle mStrength scores on a relative 0–100+ scale, "not pounds, kilograms, or a percentile". It is locked until every muscle group has enough data.
  - Sources: [Fitbod help: Muscle Recovery](https://help.fitbod.me/hc/en-us/articles/360006269014-Muscle-Recovery) (403 when fetched); [Fitbod blog: strength score](https://fitbod.me/blog/how-fitbod-tracks-your-strength-progress-with-real-time-metrics-and-scores/)
- **Strength Level standards:**
  - Tiers are defined by percentile: Beginner > 5% of lifters, Novice > 20%, Intermediate > 50%, Advanced > 80%, Elite > 95%. Each tier carries an experience guideline, e.g. Intermediate is about 2 years of regular training.
  - Bench press, men, absolute 1RM: 49 / 70 / 96 / 127 / 160 kg. Women: 19 / 33 / 51 / 72 / 97 kg.
  - Bodyweight ratios run 0.50×–2.00× for men and 0.30×–1.45× for women.
  - Source: [Strength Level: bench press standards](https://strengthlevel.com/strength-standards/bench-press/kg)
- **Strength Level data:** standards come from community-submitted lifts — 195,513,376 lifts from 27,893,268 users, of which 46,245,785 qualifying results remained after "checks for implausible data". They are split by gender, bodyweight and age — [Strength Level: standards](https://strengthlevel.com/strength-standards)
- **NN/g, gauges:** radial gauges "consume a lot of precious space" and are "harder to interpret than linear graphs". Linear bullet charts are the recommended alternative — [NN/g: Dashboards & preattentive attributes](https://www.nngroup.com/articles/dashboards-preattentive/)
- **NN/g, chart choice:** area and angle are judged poorly. Pie charts "should be avoided most of the time". Colour "should not be used to communicate information about quantitative values or magnitude" — [NN/g](https://www.nngroup.com/articles/dashboards-preattentive/)
- **NN/g, purpose:** a dashboard's goal is to communicate at a glance, not to support exploration — [NN/g](https://www.nngroup.com/articles/dashboards-preattentive/)

### Inferences
- **Strength standard:** render it as a **horizontal segmented bar** (bullet-style) with five tier bands, a marker at the user's e1RM, and a text label ("Intermediate · stronger than ~50%"), not a dial.
  - Strength Level's thresholds are proprietary crowd data. Lift Log would need to embed a static table offline or derive its own.
  - The source data is self-reported, so the tiers are not an objective norm.
- **Body maps** are a recognisable pattern (Hevy, Fitbod). Colour intensity on a body map is a magnitude-by-colour encoding, which NN/g discourages. Pair the map with a sorted bar list of sets per muscle, with numbers, for accuracy and accessibility.
- **Weekly, gap-forgiving streaks** (Hevy) suit lifting, where rest days are part of training. Daily streaks would punish recovery.
- **Radar charts for muscle balance:** no app source I opened uses them, and NN/g's area/angle critique applies. A sorted horizontal bar chart is the evidence-backed alternative.
- **Calendar heatmap:** Hevy and Strong use simple marked days rather than intensity-graded GitHub-style heatmaps. Intensity shading would again be magnitude by colour.

### Gaps
- No opened source shows an app using a radar/spider chart for strength balance, or a GitHub-style intensity calendar.
- Whoop's muscular-load map (403) and Garmin's muscle map (not found) are unverified.
- Strength Level's calculator UI (the bar/gauge visual) was not fetched. Only the tier definitions were.

## Data-viz guidance for small screens: sparse irregular series, honest axes, noise vs trend, PR annotation, accessibility, dark mode

### Takeaway
- Use **line/point charts** (position encoding) for e1RM over time.
- Lines need not start at zero; bars must.
- Mark individual points when intervals matter (irregular sessions).
- Avoid aggressive smoothing.
- Annotate key values (PRs) with text.
- Label directly instead of using legends.
- Use blue/orange rather than red/green, plus a non-colour cue.
- Pair every chart with a short text headline and accessible labels.

### Cited Findings
- **Datawrapper, line charts** — [Datawrapper: line charts](https://www.datawrapper.de/academy/what-to-consider-when-creating-line-charts):
  - Line charts suit "values with different time intervals".
  - Add dots (line symbols) only when the intervals between dates matter and there are few lines and dates.
  - Line charts don't need to start at zero. Extend to zero if values come close to it.
  - Label lines directly in matching colours rather than using a legend, and check that labels still work on mobile.
  - Use grey for context/comparison data, and colour, line width and dashes for emphasis.
  - Add annotations and highlight ranges.
  - Prefer plain "Curved" interpolation over "natural/cardinal" smoothing, "since smoothing can distort the data".
- **Datawrapper, bars:** column and bar charts must start at zero, because truncated bars mislead — [Datawrapper: why bar charts start at zero](https://www.datawrapper.de/academy/why-our-column-and-bar-charts-start-at-zero)
- **Datawrapper, colour-blind safety** — [Datawrapper: colorblindness part 2](https://www.datawrapper.de/blog/colorblindness-part2):
  - Avoid green with red/orange, or with blue of the same lightness. Blue is the most robust anchor hue. Pair blue with orange or red.
  - Vary lightness, and test the chart in greyscale.
  - Use few colours. Label directly.
  - Don't rely on colour alone: add symbols, shapes, patterns or position. Separate similar lines with dashes or widths.
  - Don't trust simulators alone.
- **NN/g:** length and 2D position are "ideal for quantitative representation". Use colour as a secondary cue because of colour-vision deficiencies — [NN/g](https://www.nngroup.com/articles/dashboards-preattentive/)
- **Apple HIG, Charting data** — [Apple HIG: Charting data](https://developer.apple.com/design/human-interface-guidelines/charting-data):
  - "Keep a chart simple, letting people choose when they want additional details", revealing detail gradually.
  - "Make every chart in your app accessible", with accessibility labels for values and components and accessibility elements for interaction.
  - "Prefer using common chart types".
  - "Aid comprehension by adding descriptive text to the chart". A summary headline (Weather's "Chance of light rain in the next hour") helps comprehension, but "doesn't take the place of accessibility labels".
  - Match chart size to functionality: small charts give glanceable snapshots, larger ones support interaction.
  - Keep consistent styles across charts. When a small chart expands (Health Trends), keep "the same style, colors, marks, and annotations".
  - Where data needs no analysis, offer a list or table that people can scroll, search and sort.
- **Tufte, sparklines** — [Tufte: Sparkline theory and practice](https://www.edwardtufte.com/notebook/sparkline-theory-and-practice-edward-tufte/):
  - "small intense, simple, word-sized graphic".
  - A grey band can show a normal range.
  - Coloured dots mark the first, last, min and max points. The last dot "should refer to a specific number".
  - Choose the aspect ratio so slopes average about 45°.
- **Apple Health/Fitness trend logic:**
  - Trends compare "your last 90 days of activity to the last 365" and appear after about six months of data. An up arrow means "maintaining or improving". A down arrow means the 90-day average has started to fall — [Apple Support: Fitness trends](https://support.apple.com/en-us/HT210343)
  - Dr. Drang's critique: Health's trend uses a step function rather than a fitted line, so a steadily rising series can look flat or jumpy — [leancrew: Apple Health trends](https://leancrew.com/all-this/2024/11/apple-health-trends/) (from the search summary; page not opened)

### Inferences
- **Sparse, irregular lift data** (one point per session, gaps of days to weeks):
  - Plot on a true time x-axis with a **visible dot per session**.
  - Connect the dots with straight or monotone segments, not spline smoothing.
  - Optionally overlay a light rolling-best or long-window trend. Grey raw points and an accent trend line separate noise from trend.
- **Y-axis:** let the e1RM line axis float around the data range (Datawrapper allows it), but keep volume bar charts zero-based.
- **PR annotation:** a distinct marker shape (e.g. a star or ring, not colour alone) plus a short label with the value and date on the latest or all-time PR (Tufte's last-point-tied-to-a-number).
- **Headline text above each chart:** e.g. "e1RM 112.5 kg · +5 kg in 3 months". This satisfies the HIG's descriptive text guidance and doubles as the screen-reader summary.
  - Also provide a data table or list fallback (the HIG's list/table suggestion; Hevy's History tab).
  - SVG charts need `role="img"` plus `aria-label`, or a hidden table. This is general web practice, not sourced here.
- **Small screens:** sparklines in list rows (exercise list → mini e1RM trend). Tap to expand into the full chart with identical styling (HIG continuity).
- **Dark mode:** no source opened gives dark-mode chart rules.
  - Apply Datawrapper's lightness-variation advice in both themes, and re-check contrast of the accent and grey on dark backgrounds.
  - Hevy offers light, dark and transparent share-card backgrounds ([Hevy: Shareables](https://www.hevyapp.com/features/shareable/)).

### Gaps
- No NN/g article found specifically on mobile charts. NN/g's dashboard article is general.
- No authoritative dark-mode data-viz guidance was opened (Material Design's data-viz pages were not fetched).
- Apple HIG's "Charts" page (the accessibility section, audio graphs) was not opened. Only "Charting data" was.

## Microcopy and framing: describing progress and plateaus without discouraging users

### Takeaway
The evidence is thin but points to a few patterns:
- Coach on declines with one small, concrete action (Apple Fitness).
- Normalise small dips (Fitbod).
- Use forgiving weekly streaks that resume rather than reset (Hevy).
- Offer extra, reachable record tiers such as yearly records or PRs since a date (StrengthLog, Boostcamp).
- Use playful equivalences for volume (Hevy).

### Cited Findings
- **Apple Fitness Trends:** when a metric trends down, the user gets suggestions to reverse it, e.g. "Walk an extra quarter of a mile a day". An up arrow means "maintaining or improving", so maintenance counts as success — [Apple Support: Fitness trends](https://support.apple.com/en-us/HT210343)
- **Apple tone [search summary, iOS 13-era coverage]:** Apple gives "an encouraging message if your trends are up, or personalized coaching if trends are down" — [MacRumors Health guide](https://www.macrumors.com/guide/health)
- **Hevy streak:** after a gap, a session is "added to your previous streak to extend it instead of starting from zero". The ordinal streak number shows on the first session of each week — [Hevy: Gym consistency](https://www.hevyapp.com/features/gym-consistency/)
- **Hevy volume equivalence:** "You lifted a total of 13 264 kg. That's like lifting a truck!" — [Hevy: Shareables](https://www.hevyapp.com/features/shareable/)
- **StrengthLog:** "Yearly Record (YR!)" alongside "Personal Best (PR!)" — [StrengthLog help](https://help.strengthlog.com/?p=535)
- **Boostcamp:** "set a new PR start date" so new records count from a chosen date while history is kept — [Boostcamp](https://www.boostcamp.app/features/personal-records)
- **Fitbod [snippet only]:** small dips in the Strength Score are normal, and a missed workout shouldn't erase progress — [Fitbod blog: strength score](https://fitbod.me/blog/how-fitbod-tracks-your-strength-progress-with-real-time-metrics-and-scores/)
- **JEFIT:** uses a neutral three-state trend vocabulary, "going up, holding, or dropping" — [JEFIT](https://www.jefit.com/features/one-rep-max)

### Inferences
- **Framing for Lift Log copy (EN/ES):**
  - "Holding steady" / "Manteniendo" rather than "No progress".
  - For declines, offer one actionable suggestion rather than a red down arrow alone.
  - Celebrate secondary wins (rep PR at a weight, yearly best, volume PR) when e1RM plateaus.
  - Comparison windows like Apple's (90 days vs a longer baseline) damp session-to-session noise before calling a trend.
- A neutral up/holding/down vocabulary also avoids colour-only meaning (pair it with an arrow icon and text).

### Gaps
- No published style guide or research on plateau microcopy from any lifting app was found.
- No Spanish-language examples were researched. Spanish microcopy patterns and number/date formatting conventions in these apps are unverified.
