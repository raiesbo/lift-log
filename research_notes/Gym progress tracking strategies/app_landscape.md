# App landscape: how strength-training apps measure, compute and present progression

Research date: 2026-12-10. Method note: several primary help centres (help.hevyapp.com, help.fitbod.me, fitbod.me/blog) returned HTTP 403 to the fetch tool, and the Strong help centre (help.strongapp.io) could not be found. For those apps, the claims below come from search-engine extracts of the official pages, not from reading the full page. They are marked **[snippet]**. Everything else came from opening the page.

## 1. App-by-app: which progress metrics each app tracks, how they are defined, and how they are shown

### Takeaway
Almost every app tracks the same core set: a per-set e1RM, heaviest weight, best set volume (weight × reps), session volume, and most reps, plus per-exercise charts. They differ in three ways: (a) whether they **publish** the e1RM formula (Boostcamp, Stronglifts, Liftosaur and Fitbod do, more or less; Hevy publishes only a percentage table without its values; Strong, JEFIT, Alpha Progression and MacroFactor Workouts do not); (b) whether they count **sets per muscle** with fractional credit for secondary muscles; and (c) whether they add a **composite score** (Boostcamp, Fitbod, Strength Level, Symmetric Strength, and Hevy's "Strength Level" badge).

### Cited Findings

#### Hevy
- **PR types depend on the exercise type [snippet]:** weight and reps → heaviest weight, best 1RM, best set volume, best session volume. Assisted → best total reps and most reps (set). Bodyweight → best set and most session reps. Weighted bodyweight → heaviest weight and best set volume. Duration → best time. — [Hevy Help: PRs and Set Records Explained](https://help.hevyapp.com/hc/en-us/articles/35649367857175-Personal-Records-PRs-and-Set-Records-Explained-How-They-Work-in-the-Hevy-App)
- **"Set Records" are a separate concept [snippet]:** the heaviest weight lifted for a specific number of reps, shown in a table at the bottom of the exercise page. Set Records do **not** trigger the live PR announcement or a medal. — [Hevy Help: Set Records vs Personal Records](https://help.hevyapp.com/hc/en-us/articles/38279531346455-Set-Records-vs-Personal-Records)
- **e1RM method [snippet]:** Hevy uses a **rep-to-percentage table**, not a named formula. Weight is divided by the percentage for the reps done (example: 75 kg ÷ 0.75 = 100 kg). Above 30 reps, Hevy keeps using 50%. Hevy calls the estimate "a guide, not a confirmed maximum." The full table values were not visible in the extracts. — [Hevy Help: Understanding Your Estimated 1RM](https://help.hevyapp.com/hc/en-us/articles/36954464726167-Understanding-Your-Estimated-One-Rep-Max-1RM-in-Hevy)
- Third parties claim Hevy uses Epley or Brzycki. One GitHub integration PR labels `weight × (1 + reps/30)` as "Brzycki", but that is actually Epley. A research paper on Hevy data used Epley for its own analysis. Neither describes Hevy's in-app method. — [GitHub PR](https://github.com/davehowson/fitness-coach/pull/1); [Ahrens, Hevy data study](https://rubenahrens.com/docs/gym-data-science.pdf)
- **Exercise Performance screen:** summary records (heaviest weight, "projected or true 1RM", best set volume, best session volume, most reps). Tapping a record opens the workout it came from. The screen also has a Set Records table, a History tab, a Share option, and a graph where you tap a metric to plot it over 3 months, 1 year or all time. — [Hevy: Exercise Performance](https://www.hevyapp.com/features/exercise-performance/)
- **Hevy's "Strength Level"** exists only for Barbell Deadlift, Squat and Bench Press. It rates you Beginner, Intermediate, Advanced or Elite against lifters of your age, weight and sex. — [Hevy: Gym Progress](https://www.hevyapp.com/features/gym-progress/)
- **Statistics screen** (Profile > Statistics):
  - a "last 7 days" body graph;
  - "Set count per muscle group" by week or month;
  - Muscle distribution as a chart (volume split, workouts, duration, volume, sets; over 30 days, 3 months, 1 year or all time);
  - Muscle distribution as a body diagram, with trained areas highlighted in blue;
  - "Main exercises".

  Source: [Hevy: Gym Progress](https://www.hevyapp.com/features/gym-progress/)
- **Calendar and streak:** the active streak counts **consecutive weeks** with at least one logged session. The calendar can show a year or several years. — [Hevy: Gym Progress](https://www.hevyapp.com/features/gym-progress/)
- **Monthly Report:** available from the 1st to the last day of the following month. It covers workouts, volume, sets, comparison with previous months, monthly PRs, active days, consecutive training weeks, volume by body part and most-logged exercises, and can be shared. **Year in Review** goes live at the start of December and covers stats, consistency, streak, best month, personal bests and "biggest supporters". — [Hevy: Gym Progress](https://www.hevyapp.com/features/gym-progress/)
- **Free plan:** graphs are limited to the last 3 months. Pro ($2.99/mo per the page) unlocks 1 year and all time. — [Hevy: Gym Progress](https://www.hevyapp.com/features/gym-progress/)
- **Live PR:** a PR notification fires when you mark a set complete, and the post-workout summary lists new records. — [Hevy: Exercise Performance](https://www.hevyapp.com/features/exercise-performance/); [Hevy: Live PR](https://www.hevyapp.com/features/live-pr/)
- **Recent change:** v3.4.0 (late Nov/early Dec 2026) added "Yearly PRs: earn a PR badge when you beat your best of the year", including on the redesigned Apple Watch app. v3.2.4 (Oct 28) added Gym Profiles with per-exercise gym leaderboards. — [Hevy App Store listing](https://apps.apple.com/us/app/hevy-workout-tracker-gym-log/id1458862350)
- **Sets per muscle:** Hevy's own blog recommends counting the primary muscle as 1 set and each secondary muscle as 0.5. **Hevy does not document whether its Set-count chart applies this rule.** — [Hevy: How many sets](https://www.hevyapp.com/how-many-sets/)

#### Strong
- **App Store description:** "advanced stats" for PRs and progression, an estimated 1RM, total weight lifted, and progress graphs for volume and 1RM. Sets can be tagged as warm-up, failure or drop. There is a warm-up calculator and a plate calculator. Rating 4.9 from about 109K ratings. Free: unlimited workouts and 3 routines. PRO: $4.99/mo or $29.99/yr. — [Strong App Store listing](https://apps.apple.com/us/app/strong-workout-tracker-gym-log/id464254577)
- **Records-related release notes:**
  - 6.1.3 (2025-07-30): fixed slow PR calculation on large histories, and fixed records not respecting the **"Start History From"** date. This implies a user-settable baseline for records.
  - 6.6.0 (Nov 2026): fixed "History Workouts may show 0 PRs."

  Source: [Strong App Store listing](https://apps.apple.com/us/app/strong-workout-tracker-gym-log/id464254577)
- **Formula: not confirmed from a Strong source.** Third-party reviews say Brzycki, and say the estimate is reliable up to about 10 reps and unreliable above 12. They also say the records section shows the best e1RM, best weight and best volume, each with its history. Another regional App Store listing, reported in a search extract, says "xRM estimations now default to Brzycki for lower reps and Epley for higher reps". This could not be confirmed on the US listing. — [sensai.fit review 2026](https://www.sensai.fit/blog/strong-app-review-2026); [The Nerdy Student review (2021, old)](https://www.thenerdystudent.com/2021/08/strong-review/); [Strong App Store (bh)](https://apps.apple.com/bh/app/strong-workout-tracker-gym-log/id464254577)
- **Charts listed by a third-party review:** best set by e1RM, best set by max weight, total volume, PR progression and max consecutive reps. Which charts appear depends on the exercise type. — [griptapp Strong review](https://griptapp.com/compare/strong-app-review)

#### Fitbod (help.fitbod.me and fitbod.me/blog returned 403; all of these are **[snippet]**)
- **Muscle Strength (mStrength):** a per-muscle score on a 0–100+ scale. **50 = what an average Fitbod user can lift.** It is not a percentile. It is based on your best performances on exercises for that muscle, plus your previous scores and progress patterns, and it can drop if you stop logging the exercise. — [Fitbod Help: Real-Time Metrics and Scores](https://help.fitbod.me/hc/en-us/articles/35065164178327-How-Fitbod-Tracks-Your-Strength-Gains-with-Real-Time-Metrics-and-Scores)
- **Overall Strength Score:** the **average of the muscle scores**. It unlocks only once Push, Pull and Legs are all fully scored. — same source
- **Estimated Strength:** the most weight Fitbod estimates you could lift for one all-out rep. — [Fitbod blog: Estimated Strength](https://fitbod.me/blog/estimated-strength/)
- **Formula:** Fitbod's blog says a "modified Brzycki", without saying what the modification is. Fitbod's public Strength Tester uses Brzycki, caps reps at 20, and recommends a recent 3–8 rep set. In March 2026, Fitbod's head of data science published a preprint (not peer reviewed) proposing a weight-dependent Epley: `k = −2.55 + 4.58·ln(weight)`, `1RM = weight × (1 + (reps−1)^0.85 / k)`. It was fitted on about 303k near-failure sets across 388 exercises. **It is not confirmed whether the app uses it.** — [Fitbod powerlifting blog](https://fitbod.me/blog/powerlifting-meet-prep-app/); [Fitbod Strength Tester](https://fitbod.me/strength-tester/); [LIFTAG review of the preprint (competitor)](https://liftag.fit/journal/fitbod-1rm-formula); [arXiv 2603.17495](https://arxiv.org/pdf/2603.17495v1.pdf)
- **Dumbbells:** the app shows the weight of one dumbbell but calculates volume as if both are used. — [Fitbod Help](https://help.fitbod.me/hc/en-us/articles/35065164178327-How-Fitbod-Tracks-Your-Strength-Gains-with-Real-Time-Metrics-and-Scores)
- **Muscle Recovery:** a 0–100% score per muscle group, estimated from logged sets, reps and weight. A harder session means a longer recovery. Seven days is a "typical outer bound". It can import cardio from Apple Health or Health Connect, and users can override the percentage. Fitbod calls it "a model, not a measurement". **The formula is not published.** — [Fitbod Help: How does Fitbod know my muscles are recovering](https://help.fitbod.me/hc/en-us/articles/43492170863895-How-does-Fitbod-know-my-muscles-are-still-recovering); [Fitbod blog: Muscle recovery](https://fitbod.me/blog/muscle-recovery/)
- **Weekly Set Targets:** secondary-muscle sets count as 0.5, but only primary-muscle sets count toward the target. — [Fitbod Help: Weekly Set Targets](https://help.fitbod.me/hc/en-us/articles/24739986755223-Weekly-Set-Targets) [snippet]

#### Boostcamp
- **PR types:**
  - Top weight.
  - Max set volume (weight × reps).
  - e1RM from your best set of **1–12 reps**.
  - Actual 1RM (heaviest single).
  - Rep-count PRs (best weight at a given rep count).
  - For non-weighted exercises: reps, time, distance and pace.

  Source: [Boostcamp: Personal Records](https://www.boostcamp.app/features/personal-records)
- **Formula:** **Brzycki, 1RM = weight × 36 / (37 − reps)**. Example: 225 lb × 5 ≈ 253 lb. It assumes the set was close to failure. Pro "Exercise Analytics" can also estimate from sets with RPE logged. **Warm-up sets do not count toward records.** — same source
- **Display:**
  - A PR badge appears on the completed set. Unchecking the set removes it.
  - The per-exercise Records tab shows best set, actual and estimated 1RM, max volume, and a Pro "Best Performance" table (1–12 reps, with dates).
  - Lifetime and This Week boards are free.
  - The Pro Charts tab shows e1RM, actual 1RM, volume, best set and max consecutive reps, by day, week or month.
  - You can set a **"PR start date"** to reset the baseline while keeping history.

  Source: same source
- **Muscle Tracker (Pro):** each muscle gets "Completed sets × how much the exercise targets each muscle". Targeting is a per-exercise percentage (example: a bench set = 1 chest set + 0.5 triceps sets). Warm-up and skipped sets are excluded. Views: body heatmap, radar chart (current period vs the previous period of equal length) or table with change. Windows: 7 days, 30 days, 90 days, 1 year or all time. The in-workout "Muscles Worked" front/back diagram is free for 10 uses. — [Boostcamp: Muscle Tracker](https://www.boostcamp.app/features/muscle-tracker)
- **Strength Score:** see section 3.

#### JEFIT
- e1RM uses "a standard 1RM formula" that is **not named**. PRs are detected automatically, with an on-screen alert during the workout and a list on the workout summary. Elite's 1RM analysis lists "record breakers". The per-exercise 1RM chart covers 14 days, 1 month, 3, 6 or 12 months, or lifetime, and shows Max 1RM, Min 1RM and total volume. — [JEFIT: One Rep Max](https://www.jefit.com/features/one-rep-max)

#### Liftosaur (open source; formula read from code)
- **e1RM is RPE-aware with a selectable formula.** `repsToFailure = reps + 10 − rpe`, with RPE defaulting to 10. The %1RM multiplier per formula:
  - Epley: `1/(1 + RTF/30)`
  - Brzycki: `(37 − min(RTF, max))/36`
  - Lombardi: `RTF^−0.1`
  - RTS: a piecewise quadratic/linear fit of the RTS RPE chart

  Then `1RM = weight / multiplier`, rounded to 0.05. The training max is 0.9 × e1RM. — [Liftosaur source: weight.ts](https://raw.githubusercontent.com/astashov/liftosaur/master/src/models/weight.ts)
- **Features:**
  - "Week Insights": this week's total sets, volume, PRs and strength/hypertrophy split, with sets per muscle group compared against a target range.
  - Per-exercise history, records and 1RM.
  - Custom dashboards of graphs, numbers, a muscle map and a training calendar ("Liftograph" syntax).
  - Body measurements with a moving average.

  Sources: [Liftosaur Features](https://www.liftosaur.com/features); [Liftosaur Docs](https://www.liftosaur.com/docs)

#### Stronglifts
- e1RM uses **weight, reps and an assumed RPE**. Per-set RPE entry does not exist yet. Over 12 reps, e1RM shows **"NA"**. Worked examples: 5×200 lb (assumed RPE 8) → 246.5; failed 4/3/3/2/2 (RPE 10) → 224; 1×1 → 200; 1×10 → 270.5. Shown by turning on "e1RM" on the Progress graph. There is also a Total (Squat + Bench + Deadlift) graph where substituted lifts count, and a 7-day average bodyweight line. Graphs show only exercises in the current program. — [Stronglifts: 1RM calculator](https://support.stronglifts.com/article/138-one-rep-max-calculator); [Stronglifts: Understanding e1RM](https://support.stronglifts.com/article/139-understanding-your-estimated-1-rep-max-e1rm)

#### Alpha Progression
- **App Store description:** "After every workout you see every record you beat: weight, reps, volume, estimated 1RM and 10RM, best per muscle group". It also mentions streaks and achievements, and "Charts for strength, volume, sets per muscle, workouts per week, bodyweight and measurements". **The formula is not published.** Rating 4.9 from 2.4K ratings. v7.7.1 (Nov 14) added more CSV export options. — [Alpha Progression App Store](https://apps.apple.com/us/app/gym-workout-alpha-progression/id1462277793)
- "Detailed progress charts" are a Pro feature, with a 14-day trial. — [alphaprogression.com](https://alphaprogression.com/en)

#### StrengthLog
- **Free:** training history and PRs, per-exercise "Strength Levels" (including comparison with other StrengthLog users), and stats and graphs.
- **Premium:** "Advanced statistics and graphs", **Muscles Worked** with customizable weekly set goals per muscle, **Training Reports** (monthly and yearly), My 1RM for percentage-based training, and Quick Stats during workouts.
- The app page publishes no e1RM formula and no PR definitions.

Source: [StrengthLog app page](https://www.strengthlog.com/app/)

#### MacroFactor Workouts (launched January 2026)
- Released January 2026. A March 2026 update added search and "smarter progression". — [MacroFactor newsletter Jan 2026](https://macrofactor.com/mm-jan-2026/)
- **Official page:** a "PR tracker", a "Volume tracker", "Charts show volume and progress for each muscle", achievements and PRs "highlighted", a customizable dashboard, and data export. "All logged data feeds back into progression recommendations." **The page mentions no e1RM, no recovery feature and no fractional-set rule.** — [MacroFactor Workouts](https://macrofactor.com/workouts/)

#### RP Hypertrophy
- The App Store listing describes week-by-week adaptation from **pump, soreness and workload feedback**, 45+ premade plans and a Meso Builder. **No documented progress metrics** (e1RM, PRs, charts) were found. The listing does not mention MEV or MRV. — [RP Hypertrophy App Store](https://apps.apple.com/us/app/rp-hypertrophy/id1555614554)

#### JuggernautAI
- **Reviewers:** a pre-session **readiness** check (1–5 scales for motivation, sleep, calories and soreness), with RPE/RIR logged per set and used to adapt the session (for example, a set removed after an RPE 10). — [GarageGymReviews JuggernautAI review](https://garagegymreviews.com/juggernautai-review)
- E1RM tracking and fatigue dashboards are claimed only by a competitor comparison page. A designer's portfolio describes performance trends and weekly volume. **No official documentation of formulas or charts was found.** — [FitnessVolt comparison](https://fitnessvolt.com/rpe-training/comparisons/rpe-calculator-vs-juggernautai/); [Contra portfolio](https://contra.com/p/RA7BLMWb-mobile-overhaul-of-an-ai-powerlifting-app)

#### Gravitus
- **Developer and store copy:** progress by exercise, muscle group or overall volume, with charts for weight, volume and "one-rep max calculations"; a muscle group engagement breakdown (Pro); and PR celebration. One App Store reviewer says the PR tracker "seems to have a mind of its own". Gravitus's web 1RM calculator mentions Brzycki, but **the in-app formula is not confirmed.** — [Gravitus app page](https://gravitus.com/app); [Gravitus App Store](https://apps.apple.com/us/app/gravitus-gym-workout-tracker/id965383840); [Gravitus 1RM calculator](https://gravitus.com/tools/one-rep-max-calculator)

#### Apple Fitness / Health
- Health's strength workout types record only duration, heart rate and calories. There are no sets, reps or weights. — [gymnoteplus guide](https://www.gymnoteplus.com/blog/how-to-track-strength-workouts-on-apple-watch); [Cult of Mac](https://www.cultofmac.com/news/reps-and-sets-strength-training-app)
- **New: Fitness+ "Gym Strength" (beta, announced 2026-11-03).**
  - Four-week plans based on goals, experience, schedule and equipment.
  - Reps and weight logged from the Apple Watch (optional).
  - "the following week adapts based on the reps and weight you logged".
  - An optional Apple Intelligence "Training Note".
  - Requires iOS 27.3.
  - **The article mentions no PRs, summaries or muscle tracking.**

  Source: [9to5Mac](https://9to5mac.com/2026/11/03/apple-announces-fitness-gym-strength-program-with-personalized-workout-plans/)

#### Garmin
- **Watch:** counts reps (the count appears after at least 4 reps; leg exercises may not be counted) and has optional automatic set detection. You edit reps and add weight after each set, then review it in Garmin Connect. — [Garmin manual: Recording a Strength Training Activity](https://www8.garmin.com/manuals/webhelp/GUID-91BDFC0A-876D-451A-AF8E-8DD63A4D6B85/EN-US/GUID-49D892BF-429E-454D-B0C6-D4AE07E9D4A0.html)
- **Garmin Connect muscle map:** shows a body diagram of targeted muscles for strength activities. Users report it doesn't appear unless exercises are attached to the activity, or after switching the activity profile. — [Garmin forum](https://forums.garmin.com/apps-software/mobile-apps-web/f/garmin-connect-web/398653/garmin-connect-almost-never-shows-muscle-map-or-strenght-activity-although); [Garmin forum 2](https://forums.garmin.com/apps-software/mobile-apps-web/f/garmin-connect-mobile-ios/359170/cant-see-body-diagram-with-muscles-used)
- An April 2026 report describes evidence of an upcoming "advanced strength" feature found in a Garmin survey. **It is unreleased and speculative.** — [the5krunner](https://the5krunner.com/2026/04/02/garmin-strength-training-features-survey/)

#### Strava (not on the list, but a useful convention)
- The strength muscle map gives full credit to the primary muscles and half credit to secondary ones (squat: quads full; glutes and hamstrings half). — [Strava Help: Muscle map](https://support.strava.com/hc/en-us/articles/15401529-muscle-map-for-strength-activities) [snippet]; [9to5Mac May 2026](https://9to5mac.com/2026/05/21/strava-adds-dedicated-strength-training-support-for-sets-reps-weight-and-muscle-groups/)

### Inferences
- **Stronglifts' worked examples match the RTS/Tuchscherer RPE chart, not Epley or Brzycki:**
  - 200/246.5 = 81.1% (5 reps at RPE 8 on the RTS chart);
  - 200/270.5 = 73.9% (10 at RPE 10);
  - 200/224 = 89.3% (2 at RPE 10, the lowest rep count in the failed set).

  Epley or Brzycki would give 266.7 for 1×10. This is my arithmetic, not a Stronglifts statement.
- **The industry e1RM default is Brzycki or Epley capped at about 10–12 reps:** Boostcamp caps at 12, Stronglifts at 12, and Strong reportedly at 12. RPE-aware estimation is the differentiator (Liftosaur, Stronglifts, Boostcamp Pro).
- **"Sets per muscle" with 1 / 0.5 fractional credit is the de facto standard:** Boostcamp, Fitbod, Strava, and Hevy's own guidance. Boostcamp goes further with per-exercise targeting percentages.

### Gaps
- **Not published (or the page could not be opened):** e1RM formulas for Hevy (table values), Strong (official), JEFIT, Alpha Progression, Gravitus, MacroFactor Workouts and JuggernautAI.
- **Not documented:**
  - RP Hypertrophy's progress screens;
  - MacroFactor Workouts' e1RM;
  - Fitbod's recovery and mStrength formulas;
  - whether Hevy's set-count chart uses fractional credit.
- **Strong's help centre** was not found, so how it treats warm-ups in records is unconfirmed (see section 2).

## 2. Common PR/record types and how apps handle warm-ups, bodyweight, assisted, unilateral exercises and units

### Takeaway
The near-universal record set is heaviest weight, e1RM, best set volume, session volume, rep-max table (best weight at N reps) and most reps, plus time, distance and pace for cardio. Bodyweight and assisted exercises usually switch to rep-based records. Warm-up exclusion is documented explicitly only by Boostcamp (records and muscle sets). Unilateral and unit-change handling is essentially undocumented, except Fitbod's dumbbell volume convention.

### Cited Findings
- **Hevy [snippet]:** weighted → heaviest weight, best 1RM, best set volume, best session volume. Bodyweight → best set reps and most session reps. Assisted → best total reps and most reps. Weighted bodyweight → heaviest weight and best set volume. Duration → best time. Plus a rep-max "Set Records" table. — [Hevy Help](https://help.hevyapp.com/hc/en-us/articles/35649367857175-Personal-Records-PRs-and-Set-Records-Explained-How-They-Work-in-the-Hevy-App)
- **Hevy "Yearly PRs"** (best of the calendar year) were added in v3.4.0, a newer record type. — [Hevy App Store](https://apps.apple.com/us/app/hevy-workout-tracker-gym-log/id1458862350)
- **Boostcamp:** top weight, max set volume, e1RM (1–12 reps), actual 1RM, rep-count PRs, and Best Performance at 1–12 reps. Non-weighted exercises get reps, time, distance and pace. Warm-up sets don't count. Users can set a PR start date. — [Boostcamp: Personal Records](https://www.boostcamp.app/features/personal-records)
- **Boostcamp warm-ups in muscle sets:** the Muscle Tracker excludes warm-up and skipped sets. — [Boostcamp: Muscle Tracker](https://www.boostcamp.app/features/muscle-tracker)
- **Strong:** e1RM, weight and max volume records with history (third party). There is a "Start History From" date that records respect (official release note). Warm-ups are taggable, and a 2026 review says warm-up sets are left out of charts. **Whether warm-ups are excluded from PRs is unconfirmed.** — [Strong App Store](https://apps.apple.com/us/app/strong-workout-tracker-gym-log/id464254577); [aitoolsbakery review 2026](https://aitoolsbakery.com/blog/strong-app-review/); [The Nerdy Student (2021)](https://www.thenerdystudent.com/2021/08/strong-review/)
- **Hevy reportedly has a setting** for whether warm-ups feed into stats and records. This comes from a competitor's GitHub issue, not from Hevy. — [FitLens issue #43](https://github.com/Flameingskull/FitLens/issues/43)
- **Alpha Progression's records:** weight, reps, volume, e1RM and **10RM**, plus "best per muscle group". — [Alpha Progression App Store](https://apps.apple.com/us/app/gym-workout-alpha-progression/id1462277793)
- **Bodyweight in composite scores:** Boostcamp's Strength Score counts dips, chin-ups and pull-ups as **bodyweight + added load**. — [Boostcamp: Strength Score](https://www.boostcamp.app/features/strength-score)
- **Dumbbells (Fitbod):** shows the weight of one dumbbell; volume is computed as if both are used. — [Fitbod Help](https://help.fitbod.me/hc/en-us/articles/35065164178327-How-Fitbod-Tracks-Your-Strength-Gains-with-Real-Time-Metrics-and-Scores) [snippet]
- **Hevy release notes:** "Personal Records shows only lifts you actually performed" (per a search extract; exact wording and version unverified). — [Hevy App Store (via search)](https://apps.apple.com/za/app/id1458862350)
- **Stronglifts:** sets over 12 reps get e1RM "NA". Its Total counts substituted lifts. — [Stronglifts support](https://support.stronglifts.com/article/138-one-rep-max-calculator)

### Inferences
- A robust record model needs:
  - an exercise-type switch (weighted / bodyweight / weighted-bodyweight / assisted / duration / distance);
  - an "exclude warm-ups" rule;
  - a rep cap for e1RM;
  - a resettable baseline date (both Boostcamp and Strong have one).
- **Assisted exercises:** apps avoid treating assistance weight as load. Hevy falls back to reps-only records, which sidesteps the "less assistance = stronger" inversion.

### Gaps
- No app documentation found for:
  - **unilateral** exercises (per-side vs summed volume, and records per side), apart from Fitbod's dumbbell convention;
  - how records behave when the user **switches kg/lb** (stored canonically vs as entered, and rounding).
- Hevy's warm-up handling in records is not confirmed from Hevy's own docs.

## 3. Composite "strength scores": what exists and how they are computed

### Takeaway
There are two families:
- **Population-percentile standards:** Strength Level (crowd-sourced user data), Hevy's Strength Level badge, and StrengthLog's Strength Levels.
- **Formula-normalized scores:** Boostcamp (DOTS + Wathan e1RM + age adjustment, weighted by movement category), Symmetric Strength (Wilks-based, movement patterns, plus a symmetry score), and Fitbod (internal per-muscle score where 50 = the average user, with an overall score as the mean).

Only Boostcamp and Strength Level publish enough to reproduce them approximately.

### Cited Findings
- **Boostcamp Strength Score (0–100, free):**
  - **Lifts:** 13 lifts in 5 categories, each with a weight:
    - Squat 25% (back and front squat);
    - Deadlift 25% (conventional, sumo, power clean);
    - Horizontal press 25% (bench, incline bench, dip);
    - Vertical press 12.5% (OHP, push press);
    - Pull 12.5% (chin-up, pull-up, barbell row).
  - **e1RM:** the best lift per category is converted to an e1RM with **Wathan**. Exercise records use Brzycki instead.
  - **Normalization:** with **DOTS** (sex-specific bodyweight coefficients), then **age-adjusted outside 23–40** and capped at 100.
  - **Overall score:** the weighted average of the categories you have, with weights rescaled if fewer than 5. Needs sex, bodyweight and ≥3 categories. Updates after a workout in which a tracked lift's e1RM rises.
  - **Levels:** Beginner 0+, Novice 33+, Intermediate 55+, Advanced 80+, Elite 90+, Super Elite 95+.
  - **Pro:** the Level, Max and Balance views.

  Source: [Boostcamp: Strength Score](https://www.boostcamp.app/features/strength-score)
- **Fitbod:** mStrength per muscle, 0–100+, where 50 = the average Fitbod user. Not a percentile. The Overall Strength Score is the average of the muscle scores and needs Push, Pull and Legs unlocked. Scores can decay with inactivity. **The formula is not published.** — [Fitbod Help](https://help.fitbod.me/hc/en-us/articles/35065164178327-How-Fitbod-Tracks-Your-Strength-Gains-with-Real-Time-Metrics-and-Scores) [snippet]
- **Strength Level (strengthlevel.com):**
  - **Data:** standards built from community-entered lifts since 2015. 2026 standards: 287 exercises, "over 195,513,376 lifts entered by 27,893,268 users". — [Strength Level](https://strengthlevel.com/)
  - **Levels** (percent of lifters you are stronger than): Beginner 5%, Novice 20%, Intermediate 50%, Advanced 80%, Elite 95%.
  - **Bench-press example:** 10,923,537 qualifying results from 48,718,584 lifts after filtering out implausible, duplicate and automated entries. Data runs 2015-03-22 to 2026-03-10.
  - **Breakdowns:** tables by bodyweight and by age (15–90). Male bench Intermediate ≈ 1.25× bodyweight.

  Source for the last three points: [Strength Level: Bench standards](https://strengthlevel.com/strength-standards/bench-press/kg)
- **Symmetric Strength:**
  - **Scoring:** each set → e1RM → scored relative to bodyweight and sex. Each lift is converted to the powerlifting total it implies and "scored with the Wilks formula, and adjusted for lifters under 23 or over 40". Uses "up to 14 best sets".
  - **Patterns:** lifts are grouped into squat, hinge, press, pull and upper-body patterns, then combined into an overall score.
  - **Tiers:** Subpar, Untrained, Novice, Intermediate, Proficient, Advanced, Exceptional, Elite, World class. Numeric cutoffs are not shown.
  - **Symmetry score (0–100):** measures how evenly strength is spread across patterns.
  - **Weak points:** a weak-point engine suggests corrective exercises.
  - **Percentiles:** against OpenPowerlifting where enough comparable data exists.

  The current site copy appears recently revised; older descriptions of the site may differ. Source: [Symmetric Strength](https://symmetricstrength.com/)
- **Hevy Strength Level:** barbell squat, bench and deadlift only; Beginner, Intermediate, Advanced, Elite versus age, weight and sex peers. **The data source and cutoffs are not published.** — [Hevy: Gym Progress](https://www.hevyapp.com/features/gym-progress/)
- **StrengthLog Strength Levels:** per exercise, with comparison to other StrengthLog users. **The method is not described on the app page.** — [StrengthLog app](https://www.strengthlog.com/app/)

### Inferences
- **Boostcamp and Symmetric Strength:** both combine movement-category weighting, a bodyweight/sex coefficient (DOTS or Wilks) and an age band of 23–40. This is a reusable recipe for an offline, formula-only score that needs no population data.
- **Strength Level-style percentiles:** these need a large user dataset. An offline-first app could only reproduce them with a bundled static table.

### Gaps
- The exact age-adjustment factors for Boostcamp and Symmetric Strength are not given.
- Fitbod's mStrength formula is not given.
- Symmetric Strength's tier cutoffs are not given.
- Hevy's Strength Level data source is not given.

## 4. Post-workout summaries, weekly/monthly reports and year-in-review

### Takeaway
Live in-workout PR alerts plus a post-workout records list are standard. Hevy has the richest periodic reporting (Monthly Report and Year in Review). StrengthLog sells monthly and yearly reports as Premium. Liftosaur has a weekly "Week Insights" panel. Streaks are mostly counted in **weeks**, not days.

### Cited Findings
- **Hevy:** Monthly Report (workouts, volume, sets, comparison with past months, monthly PRs, active days, consecutive weeks, volume by body part, top exercises, shareable). Year in Review from early December (stats, consistency, streak, best month, personal bests, supporters). The streak counts consecutive weeks with at least 1 workout. — [Hevy: Gym Progress](https://www.hevyapp.com/features/gym-progress/)
- **StrengthLog:** monthly and yearly Training Reports (Premium). — [StrengthLog app](https://www.strengthlog.com/app/)
- **Liftosaur:** Week Insights shows total sets, volume, PRs, the strength/hypertrophy split, and sets per muscle versus a target range. — [Liftosaur Features](https://www.liftosaur.com/features)
- **Boostcamp:** Lifetime and This Week PR boards, free. The muscle tracker compares each period with the previous one of equal length. — [Boostcamp: PRs](https://www.boostcamp.app/features/personal-records); [Boostcamp: Muscle Tracker](https://www.boostcamp.app/features/muscle-tracker)
- **Alpha Progression:** a post-workout list of every record beaten, plus streaks and achievements. — [Alpha Progression App Store](https://apps.apple.com/us/app/gym-workout-alpha-progression/id1462277793)
- **JEFIT:** an in-workout PR alert, with records on the workout summary. — [JEFIT: One Rep Max](https://www.jefit.com/features/one-rep-max)
- **Garmin Connect:** a post-activity muscle map for strength activities that have exercises attached. — [Garmin forum](https://forums.garmin.com/apps-software/mobile-apps-web/f/garmin-connect-web/398653/garmin-connect-almost-never-shows-muscle-map-or-strenght-activity-although)

### Inferences
- **Weekly streaks** (Hevy) suit lifting better than daily streaks, because rest days are part of the program.

### Gaps
- No documentation found on Strong, Fitbod or MacroFactor Workouts periodic reports, or on year-in-review features outside Hevy.

## 5. User sentiment (praise and complaints) about progress features

### Takeaway
Reddit-specific primary threads were not retrievable through search. The available evidence is secondary aggregators and app-store and forum complaints:
- Users value per-exercise graphs highly; Hevy is seen as stronger on analytics than Strong.
- Complaints focus on unreliable PR detection, missing or broken charts, and paywalled history.

### Cited Findings
- **Aggregator of "200+ Reddit threads"** (paraphrased composites, no thread links, so reliability is low):
  - progress graphs drive retention, and "apps without decent charts lose users";
  - Strong's graphs are "basic" compared with Hevy's;
  - users switch to Hevy for features and back to Strong for faster logging.

  Source: [Cora Health blog](https://www.corahealth.app/blog/best-workout-tracker-reddit)
- **Gravitus:** an App Store reviewer says the PR tracker "seems to have a mind of its own", sometimes showing PRs and usually not. — [Gravitus App Store](https://apps.apple.com/us/app/gravitus-gym-workout-tracker/id965383840)
- **Garmin:** users repeatedly report the muscle map not appearing. — [Garmin forum](https://forums.garmin.com/apps-software/mobile-apps-web/f/garmin-connect-web/398653/garmin-connect-almost-never-shows-muscle-map-or-strenght-activity-although); [Garmin forum](https://forums.garmin.com/apps-software/mobile-apps-web/f/garmin-connect-mobile-ios/310978/can-t-see-body-diagram-with-targeted-muscles-for-workouts-anymore)
- **Strong's own release notes** show recurring chart and PR bugs: charts missing datapoints (2025-10), chart-calculation crashes (Apr 2026), slow PR calculation on large histories (2025-07), and history showing 0 PRs (Nov 2026). — [Strong App Store](https://apps.apple.com/us/app/strong-workout-tracker-gym-log/id464254577)
- **Hevy's free plan** limits graphs to 3 months. This is a common gating point, which Pro removes. — [Hevy: Gym Progress](https://www.hevyapp.com/features/gym-progress/)
- **Open-source tracker feature requests** consistently ask for an e1RM trend per exercise, weekly hard sets per muscle against a 10–20 set band, and PR cards. — [liftTracker #29](https://github.com/GodOfPolenta/liftTracker/issues/29); [workout-tracker #36](https://github.com/Ayut0/workout-tracker/issues/36); [forge #80](https://github.com/jvadgama1/forge/issues/80)
- **Fitbod's new 1RM formula:** a competitor review notes it was never checked against tested 1RMs and that it inflates light isolation sets (13 kg × 10 hammer curl ≈ 22.1 kg vs ≈ 17.3 kg with Epley or Brzycki). — [LIFTAG](https://liftag.fit/journal/fitbod-1rm-formula)
- **e1RM accuracy:** Epley comes from a 1985 poundage chart without a documented empirical derivation. — [arXiv 2603.17495](https://arxiv.org/pdf/2603.17495v1.pdf)

### Inferences
- Users trust records more when the logic is transparent and stable: explicit formula, rep cap, warm-up exclusion and a resettable baseline. Opaque or flaky PR detection is a recurring complaint.

### Gaps
- No direct r/Fitness or r/weightroom threads were retrieved; search returned none.
- App Store review text for Hevy, Fitbod and Boostcamp progress features was not sampled.
- Sentiment on Fitbod's Strength Score, RP and JuggernautAI progress screens is undocumented here.
