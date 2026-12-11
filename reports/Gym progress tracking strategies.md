# Turn the log into a strength instrument

Professional lifting apps all track the same small core: an estimated one-rep max (e1RM) per set, heaviest weight, best set, volume, and a table of best weight at each rep count. They show it the same way too: live record tags while lifting, a per-exercise chart with a range selector, and record tiles under the chart. Where they differ is honesty. Some publish their formula, rep cap and warm-up rule. Others hide them behind scores and recovery percentages they call "a model, not a measurement". The science supports the honest version. Rep-based e1RM is good to about 10–12 reps. A tested 1RM already moves about 4% from day to day. Weekly hard sets per muscle track training dose better than tonnage. And positive feedback on competence is the one engagement mechanic with consistent evidence behind it. Lift Log already gets the hard parts right: Epley capped at 12 reps, a baseline day that marks nothing, strict ties, and estimate-only records labelled as such. The gaps are elsewhere. It has no rep-max or yearly records. Its trend readout has no noise floor. It counts tonnage per muscle but not sets. It has no way to set warm-ups aside. And it mishandles pull-ups, dips and assisted machines. Most of the "more engaging" ideas the evidence supports fit the product's principles as written: more kinds of honest record, self-chosen weekly targets with slack, and user-opened reviews. Streaks, badges, nudges and readiness scores either break a stated principle or rest on weak evidence, and the report says which.

## 1. Executive summary

**The answer.** Professional apps make progress visible through many kinds of record and a per-exercise chart. The literature says to estimate strength only from low-rep sets, to treat changes under about 4% as noise, to measure dose in hard sets rather than tonnage, and to give feedback on competence rather than rewards. Lift Log can adopt nearly all of this without breaking its principles. The work is mostly in pure functions over data it already stores.

**Key findings.**

1. **The industry record set is standard, and Lift Log covers about half of it.** Hevy, Boostcamp, Strong and JEFIT all track heaviest weight, e1RM, best set volume, session volume and a rep-max table ([Hevy](https://www.hevyapp.com/features/exercise-performance/); [Boostcamp](https://www.boostcamp.app/features/personal-records); [JEFIT](https://www.jefit.com/features/one-rep-max)). Lift Log has heaviest weight, e1RM and most reps. It has no rep-max table, no yearly records and no records baseline date.
2. **Lift Log's e1RM rules match the field.** Boostcamp, Stronglifts and (reportedly) Strong all cap the estimate at 12 reps ([Boostcamp](https://www.boostcamp.app/features/personal-records); [Stronglifts](https://support.stronglifts.com/article/138-one-rep-max-calculator)). The classic formulas agree within about 6–8% at 5–10 reps but spread 25% at 15 reps ([Wikipedia](https://en.wikipedia.org/wiki/One-repetition_maximum), spread computed by the researchers). So the choice of formula matters less than the rep cap. Epley capped at 12 is sound and should stay.
3. **Noise is the missing concept.** A tested 1RM varies by a median 4.2% between days ([Grgic et al. 2020](https://pmc.ncbi.nlm.nih.gov/articles/PMC7367986)). An estimate from submaximal sets is noisier still. Lift Log's chart summary reports "change since the first session" with no noise floor. A neutral up / holding / down label that only moves past about 4% would be both more honest and more motivating.
4. **Sets beat tonnage as a dose metric.** The best current dose-response meta-regression counts weekly sets per muscle, with 0.5 credit for indirect work ([Pelland et al. 2026](https://www.ebi.ac.uk/europepmc/webservices/rest/search?query=DOI:10.1007/s40279-026-02432-5%20OR%20(TITLE:%22dose-response%22%20AND%20AUTH:%22Pelland%22)&resultType=core&format=json)). Lift Log's muscle split counts tonnage only. As the code reads, an unloaded pull-up adds zero kilograms to "back".
5. **Feedback is the active ingredient; rewards are the risk.** Positive feedback raises intrinsic motivation (d ≈ +0.33). Expected, contingent rewards lower it (d −0.28 to −0.40) ([Deci, Koestner & Ryan 1999](https://doi.org/10.1037/0033-2909.125.6.627)). Gamified apps beat plain ones only by a "trivial" margin ([Nishi et al. 2024](https://doi.org/10.1016/j.eclinm.2024.102798)). Feedback ranks as the most important game element ([Yu et al. 2025](https://doi.org/10.2196/64410)).
6. **Self-chosen weekly goals with slack are the strongest consistency mechanic.** Only the self-chosen goal arm of the ENGAGE trial beat control, by +1,384 steps a day ([Patel et al. 2021](https://pmc.ncbi.nlm.nih.gov/articles/PMC8411363/)). Goals with built-in "emergency reserves" were met up to 40% more often ([Sharif & Shu, UCLA Anderson Review](https://anderson-review.ucla.edu/emergency-reserves/)). Daily streaks fit lifting badly, because rest days are part of the program.
7. **Fatigue and readiness models are not worth building.** The Banister fitness-fatigue model is "not yet a practical predictive tool" ([Ceddia et al. 2025, preprint](https://arxiv.org/html/2505.20859v1)). Fitbod calls its own recovery percentage "a model, not a measurement" ([Fitbod Help, snippet](https://help.fitbod.me/hc/en-us/articles/43492170863895-How-does-Fitbod-know-my-muscles-are-still-recovering)). Excluding them costs Lift Log nothing in rigour.
8. **Lift Log's load model has a real gap.** As the code reads, pull-ups, dips and hanging leg raises are not "bodyweight" exercises, so an unloaded set has weight 0 and can never be a record. Assisted machines treat more assistance as a heavier, record-setting lift. Hevy avoids both by switching record types per exercise type ([Hevy Help, snippet](https://help.hevyapp.com/hc/en-us/articles/35649367857175-Personal-Records-PRs-and-Set-Records-Explained-How-They-Work-in-the-Hevy-App)).

**Top recommendations**, all of which fit the principles as written:

1. Fix the load model for pull-ups, dips and assisted exercises (S).
2. Add rep-max records (best weight at 1–12 reps), yearly bests and a records baseline date (S–M).
3. Replace "change since first session" with a noise-aware up / holding / down trend label over rolling windows (S–M).
4. Count working sets per muscle group beside tonnage, with a deterministic warm-up rule or an optional warm-up flag (M).
5. Show what would count as a record at the weight already entered ("At 100 kg, 6 reps is a record") (S).
6. Add a user-opened "what moved today" summary on the workout page (S–M).
7. Offer an opt-in, self-set weekly session target with slack and no streak count, if the author reads principle 5 as allowing it (M; decision required).

## 2. How professional apps track progress

### Every major logger converges on five records and one chart

Hevy shows a metric-switchable graph (heaviest weight, 1RM, set volume, session volume, and reps for some exercises) over 3 months, 1 year or all time. Under it sit record tiles and a "Set Records" table of the heaviest weight lifted for each rep count ([Hevy: Exercise Performance](https://www.hevyapp.com/features/exercise-performance/)). Its records depend on exercise type. Weighted exercises get heaviest weight, best 1RM, best set volume and best session volume. Bodyweight exercises get reps. Weighted-bodyweight exercises get heaviest weight and set volume. Assisted exercises fall back to reps ([Hevy Help, snippet](https://help.hevyapp.com/hc/en-us/articles/35649367857175-Personal-Records-PRs-and-Set-Records-Explained-How-They-Work-in-the-Hevy-App)). That last rule sidesteps the trap where more assistance reads as more strength. Hevy's v3.4.0 added **yearly PRs**, a badge for beating your best of the calendar year ([Hevy App Store](https://apps.apple.com/us/app/hevy-workout-tracker-gym-log/id1458862350)).

Boostcamp documents its rules most fully. It tracks top weight, max set volume, e1RM from sets of 1–12 reps using **Brzycki** (weight × 36 / (37 − reps)), actual 1RM, rep-count PRs and a "Best Performance" table for 1–12 reps with dates. **Warm-up sets do not count toward records.** A user can set a **"PR start date"** that resets the baseline and keeps history. A PR badge sits on the completed set, and unchecking the set removes it ([Boostcamp: Personal Records](https://www.boostcamp.app/features/personal-records)). Strong has a similar "Start History From" date that records respect, per its own release notes, and lets users tag sets as warm-up, failure or drop ([Strong App Store](https://apps.apple.com/us/app/strong-workout-tracker-gym-log/id464254577)). Strong does not publish its e1RM formula. Third-party reviews say Brzycki.

JEFIT puts an e1RM label on every set, so the strongest set stands out when reps differ. It also labels the e1RM trend as "going up, holding, or dropping", a categorical readout rather than a drawn trend line ([JEFIT](https://www.jefit.com/features/one-rep-max)). StrengthLog marks both a "Yearly Record (YR!)" and a "Personal Best (PR!)" on the set where each happens, and keeps one records tab per year ([StrengthLog help](https://help.strengthlog.com/?p=535)). Stronglifts estimates e1RM from weight, reps and an assumed RPE, and shows "NA" above 12 reps ([Stronglifts](https://support.stronglifts.com/article/139-understanding-your-estimated-1-rep-max-e1rm)). Its worked examples match the RTS RPE chart, not Epley or Brzycki. That is the researchers' arithmetic, not a Stronglifts statement.

Liftosaur is open source, so its formula can be read from code. It converts RPE to reps-to-failure (reps + 10 − RPE) and lets the user pick Epley, Brzycki, Lombardi or an RTS fit ([Liftosaur weight.ts](https://raw.githubusercontent.com/astashov/liftosaur/master/src/models/weight.ts)). Its "Week Insights" panel shows the week's sets, volume, PRs and sets per muscle against a target range ([Liftosaur Features](https://www.liftosaur.com/features)).

### Composite scores split into percentiles and formulas

Two families exist. **Percentile standards** rank you against other users. Strength Level builds them from 195 million self-entered lifts by 27.9 million users, with tiers at 5%, 20%, 50%, 80% and 95% ([Strength Level](https://strengthlevel.com/)). Hevy shows a Beginner-to-Elite badge for squat, bench and deadlift only, from an unpublished source ([Hevy: Gym Progress](https://www.hevyapp.com/features/gym-progress/)). **Formula scores** normalise by bodyweight without population data. Boostcamp's 0–100 Strength Score weights five movement categories (squat 25%, deadlift 25%, horizontal press 25%, vertical press 12.5%, pull 12.5%). It converts the best lift to e1RM with Wathan, normalises with DOTS, and adjusts for age outside 23–40 ([Boostcamp: Strength Score](https://www.boostcamp.app/features/strength-score)). Symmetric Strength uses Wilks plus a 0–100 symmetry score ([Symmetric Strength](https://symmetricstrength.com/)). Fitbod's per-muscle "mStrength" sets 50 as the average Fitbod user and publishes no formula (vendor claim, snippet only) ([Fitbod Help](https://help.fitbod.me/hc/en-us/articles/35065164178327-How-Fitbod-Tracks-Your-Strength-Gains-with-Real-Time-Metrics-and-Scores)).

### Sets per muscle with half credit is the de facto standard

Boostcamp's Muscle Tracker credits each muscle with "completed sets × how much the exercise targets each muscle": a bench set is 1 chest set plus 0.5 triceps sets. It excludes warm-up and skipped sets, and compares each period with the previous one of equal length ([Boostcamp: Muscle Tracker](https://www.boostcamp.app/features/muscle-tracker)). Fitbod counts secondary sets as 0.5, but only primary sets count toward weekly targets (snippet only) ([Fitbod Help](https://help.fitbod.me/hc/en-us/articles/24739986755223-Weekly-Set-Targets)). Strava's muscle map gives full credit to primary and half to secondary muscles (snippet only) ([Strava Help](https://support.strava.com/hc/en-us/articles/15401529-muscle-map-for-strength-activities)). Hevy's blog recommends the same 1 / 0.5 rule but does not say whether its own chart uses it ([Hevy: How many sets](https://www.hevyapp.com/how-many-sets/)).

### Reports, streaks and paywalls

Hevy has the richest periodic reporting: a Monthly Report with month-over-month comparison, and a Year in Review from early December. Its streak counts **consecutive weeks** with at least one workout, not days ([Hevy: Gym Progress](https://www.hevyapp.com/features/gym-progress/)). Its free plan caps graphs at 3 months. StrengthLog sells monthly and yearly reports as Premium ([StrengthLog](https://www.strengthlog.com/app/)). User sentiment is thinly sourced. One aggregator of "200+ Reddit threads" (paraphrased, low reliability) says charts drive retention and that users trade Hevy's analytics against Strong's logging speed ([Cora Health](https://www.corahealth.app/blog/best-workout-tracker-reddit)). Complaints cluster around flaky PR detection: Strong's own release notes show recurring "0 PRs" and missing-datapoint bugs ([Strong App Store](https://apps.apple.com/us/app/strong-workout-tracker-gym-log/id464254577)).

### Comparison table

| App | e1RM formula (published?) | Rep cap | Rep-max table | Warm-up exclusion | Period / baseline records | Sets per muscle | Composite score |
|---|---|---|---|---|---|---|---|
| Hevy | % table, values unpublished (snippet) | none; 50% floor above 30 | Yes | Reportedly a setting (third party) | Yearly PRs | Yes; fractional rule undocumented | Strength Level badge (3 lifts) |
| Strong | Not published; reviews say Brzycki | ~12 (reviews) | Not confirmed | Warm-up tags; chart exclusion per review | "Start History From" | Not documented | No |
| Boostcamp | Brzycki (yes) | 12 | Yes, 1–12 with dates | Yes, documented | PR start date; This Week board | Yes, per-exercise % | Yes, DOTS-based |
| Fitbod | "Modified Brzycki" (vendor, snippet) | 20 in public tester | Not confirmed | Not documented | Not documented | Yes, 0.5 secondary | mStrength (unpublished) |
| JEFIT | "Standard formula", unnamed | ~10 advised | Not confirmed | Not documented | No | Not documented | No |
| StrengthLog | Not published | — | Per rep-max progress | Not documented | Yearly records (YR!) | Weekly set goals (Premium) | Strength Levels |
| Liftosaur | Selectable, RPE-aware (code) | Formula-dependent | Yes | — | — | Yes, vs target range | No |
| Stronglifts | RPE-chart based (inferred) | 12 | — | — | — | — | Total (S+B+D) |
| **Lift Log** | **Epley (yes)** | **12** | **No** | **No** | **No** | **No (tonnage only)** | **No** |

Sources: the app pages cited in this section. "—" means the notes found no documentation.

## 3. The science: measuring strength and hypertrophy progress

### Rep-based e1RM is good to 10 reps and useless past 15

The classic equations (Epley, Brzycki, Lander, Lombardi, Mayhew, O'Conner, Wathan) predict 1RM from a weight and the reps taken to failure ([Wikipedia](https://en.wikipedia.org/wiki/One-repetition_maximum)). Computed from their published forms, their multipliers spread **5.8% at 5 reps, 7.8% at 10, 12.6% at 12, 24.8% at 15 and 56.9% at 20**. Below 10 reps the choice of formula matters less than day-to-day noise. Above about 12 reps, no formula can be trusted. Validation studies agree. Reynolds and colleagues found a **5RM** gave the most accurate predictions (R² 0.974 for leg press, 0.993 for chest press) and advised "no more than 10 repetitions" ([Reynolds et al. 2006](https://www.ebi.ac.uk/europepmc/webservices/rest/search?query=TITLE:%22Prediction%20of%20one%20repetition%20maximum%20strength%20from%20multiple%20repetition%20maximum%20testing%22&resultType=core&format=json)). Mayhew and colleagues found fewer than 10 reps more accurate, both before and after 12 weeks of training ([Mayhew et al. 2008](https://www.ebi.ac.uk/europepmc/webservices/rest/search?query=TITLE:%22Prediction%20of%20one%20repetition%20maximum%20strength%20from%20multiple%20repetition%20maximum%20testing%22%20OR%20TITLE:%22accuracy%20of%20prediction%20equations%20for%20determining%20one%20repetition%20maximum%20bench%20press%22&resultType=core&format=json)).

Errors also depend on the exercise. Every equation LeSuer tested **underestimated deadlift 1RM by 9–14%** (secondary citation via [Eston & Evans 2009](https://pmc.ncbi.nlm.nih.gov/articles/PMC3761544)). A meta-regression of 952 reps-to-failure tests found leg press allows more reps than bench press at the same %1RM ([Nuzzo et al. 2024](https://www.ebi.ac.uk/europepmc/webservices/rest/search?query=(TITLE:%22maximal%20number%20of%20repetitions%22%20AND%20AUTH:%22Nuzzo%22)&resultType=core&format=json)). The practical rule follows: **compare e1RM within one exercise over time, never across exercises.**

A newer model deserves a flag. Fitbod's head of data science fitted a load-dependent Epley to 303,494 near-failure sets: 1RM = w × (1 + (r − 1)^0.85 / (−2.55 + 4.58 × ln w)). It is a **single-author preprint**, not peer reviewed. Its dataset has no measured 1RMs, so its "accuracy" is self-consistency ([Marzagao 2026, arXiv preprint](https://arxiv.org/abs/2603.17495)). A competitor's review notes it inflates light isolation sets: 13 kg × 10 curls gives about 22.1 kg, against about 17.3 kg with Epley or Brzycki (competitor claim) ([LIFTAG](https://liftag.fit/journal/fitbod-1rm-formula)). It is not a reason to change formula.

### RPE and RIR are accurate only near failure

The RIR-based RPE scale sets RPE 10 = 0 reps in reserve, 9 = 1 RIR, 8 = 2 RIR ([Helms et al. 2016](https://pmc.ncbi.nlm.nih.gov/articles/PMC4961270/)). Across 12 studies, lifters **underpredicted their remaining reps by 0.95 on average**, with very high heterogeneity. Predictions were better closer to failure, with heavier loads and in later sets ([Halperin et al. 2022](https://www.ebi.ac.uk/europepmc/webservices/rest/search?query=EXT_ID:34542869&resultType=core&format=json)). At 75% of 1RM on bench, absolute error was 0.65 reps, within a ±1 rep band ([Refalo et al. 2024](https://www.ebi.ac.uk/europepmc/webservices/rest/search?query=(TITLE:%22repetitions%20in%20reserve%22%20AND%20TITLE:%22accuracy%22)&resultType=core&format=json)). In high-rep squats at 70%, errors grew to **2.05 reps at a called 1 RIR and 5.15 reps at 5 RIR** ([Zourdos et al. 2021](https://www.ebi.ac.uk/europepmc/webservices/rest/search?query=EXT_ID:30747900&resultType=core&format=json)). Training experience barely mattered in most studies. Helms and colleagues still advise that novices log RIR without letting it drive load until they show accuracy ([Helms et al. 2016](https://pmc.ncbi.nlm.nih.gov/articles/PMC4961270/)).

So an RPE-adjusted e1RM (feed reps + RIR into the formula) is reasonable for sets of 1–8 reps at RPE 7 or above. Far from failure, an RIR error of 2–5 reps shifts the estimate by roughly 6–15% at Epley's ~3.3% per rep (the researchers' calculation). The popular RTS percentage chart has no peer-reviewed validation, and Tuchscherer himself called it a guide (snippet only) ([Fitness Volt](https://fitnessvolt.com/rpe-training/guides/tuchscherer-chart-explained)).

### Velocity tracking is not worth it without sensors

An individual-participant meta-analysis found load-velocity profiles **overestimate 1RM by 4.5 kg (3.7%)**, with a standard error of about 9.8% of 1RM ([Greig et al. 2023](https://pmc.ncbi.nlm.nih.gov/articles/PMC10432349/)). That is no better than rep-based estimates near failure. Phone-camera velocity apps performed worst among tested devices (snippet only) ([PMC11575817](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC11575817/)). For an offline, sensor-free app, velocity is not a sound core metric.

### Count hard sets, not tonnage

The strongest current evidence is a dose-response meta-regression of 67 studies. More weekly volume increased both hypertrophy and strength, with diminishing returns that were "considerably more pronounced" for strength ([Pelland et al. 2026](https://www.ebi.ac.uk/europepmc/webservices/rest/search?query=DOI:10.1007/s40279-026-02432-5%20OR%20(TITLE:%22dose-response%22%20AND%20AUTH:%22Pelland%22)&resultType=core&format=json)). It counts a direct set as 1 and an indirect set as 0.5. Per Stronger By Science's reading of the preprint data, strength gains rose with volume only up to about **4–5 sets a week** before further benefit fell below the smallest detectable effect ([Stronger By Science](https://www.strongerbyscience.com/volume/)). Hypertrophy kept responding. Snippet-only efficiency tiers put 5–10 fractional sets a week as "higher efficiency", and suggest no detectable gain past about 31 weekly or 11 per-session fractional sets ([Pelland et al., ResearchGate, snippet](https://www.researchgate.net/publication/398333408_The_Resistance_Training_Dose_Response_Meta-Regressions_Exploring_the_Effects_of_Weekly_Volume_and_Frequency_on_Muscle_Hypertrophy_and_Strength_Gains_The_Resistance_Training_Dose_ResponseJ_C_Pelland_et)). The per-session figure also appears in a SportRxiv **preprint** ([Remmert, Pelland et al.](https://sportrxiv.org/index.php/server/preprint/download/537/1148/1071)). Older work agrees in direction: each extra weekly set added about 0.37% muscle growth ([Schoenfeld et al. 2017](https://www.ebi.ac.uk/europepmc/webservices/rest/search?query=TITLE:%22Dose-response%20relationship%20between%20weekly%20resistance%20training%20volume%20and%20increases%20in%20muscle%20mass%22&resultType=core&format=json)), and 12–20 weekly sets per muscle suited trained young men ([Baz-Valle et al. 2022](https://www.ebi.ac.uk/europepmc/webservices/rest/search?query=TITLE:%22effects%20of%20different%20resistance%20training%20volumes%20on%20muscle%20hypertrophy%22&resultType=core&format=json)).

Proximity to failure matters for growth, not strength. Strength gain had a negligible relationship with RIR, while hypertrophy rose as sets ended closer to failure ([Robinson et al. 2024](https://www.ebi.ac.uk/europepmc/webservices/rest/search?query=DOI:10.1007/s40279-026-02432-5%20OR%20(TITLE:%22dose-response%22%20AND%20AUTH:%22Pelland%22)&resultType=core&format=json)). A practical "hard set" ends at about 0–3 RIR. Tonnage, by contrast, rises whenever a lifter switches to lighter, higher-rep work, with no extra stimulus. No study directly compared tonnage with set counts as predictors, but the whole dose literature is built on sets. Two implications follow for Lift Log. Strength progress (e1RM) and training dose (sets) should be separate readouts. And tonnage is a cumulative figure, not a dose.

### Normalise only when bodyweight moves

Plain load ÷ bodyweight favours lighter lifters. Theory puts the bodyweight exponent near **0.67**, with fitted values from 0.55 in weightlifting to above 0.67 in powerlifting ([Hrčak](https://hrcak.srce.hr/file/43521); [Folland et al. 2008](https://pubmed.ncbi.nlm.nih.gov/18172672/)). For powerlifting totals, IPF GL and DOTS are current and fully published ([OpenPowerlifting goodlift.rs](https://gitlab.com/openpowerlifting/opl-data/-/raw/main/crates/coefficients/src/goodlift.rs); [dots.rs](https://gitlab.com/openpowerlifting/opl-data/-/raw/main/crates/coefficients/src/dots.rs)). Normative tables exist only for competitors. In 809,986 powerlifting entries, the 90th-percentile bench for men aged 18–35 was 1.95× bodyweight ([van den Hoek et al. 2024](https://www.ebi.ac.uk/europepmc/webservices/rest/search?query=(AUTH:%22Latella%20C%22%20AND%20TITLE:%22powerlifting%22)&resultType=core&format=json)). Those norms overstate typical gym-goers, and they drift upward over time. For one person tracked over time, **absolute e1RM is the right metric**. Relative strength helps only when bodyweight changes a lot.

### A 4% day-to-day swing sets the noise floor

A systematic review of 32 studies found tested-1RM coefficients of variation from 0.5% to 12.1%, **median 4.2%**, regardless of experience, exercise or sex ([Grgic et al. 2020](https://pmc.ncbi.nlm.nih.gov/articles/PMC7367986)). From that CV, the researchers calculate that two single readings must differ by about 11% to be reliable at 95% (√2 × 1.96 × CV). Averaging n sessions shrinks the threshold by about √n. That 11% figure is their own derivation, not a published e1RM threshold. No study measured the day-to-day variability of e1RM from logged submaximal sets, which is certainly larger. The practical rule: compare rolling bests or averages over 3–4 exposures, and need more than about 3–5% change, or a trend held over 3+ weeks, before calling progress or regression.

### Expected rates fall from weeks to years

Untrained women added **28 ± 21%** to bench press in 12 weeks ([Mayhew et al. 2008](https://www.ebi.ac.uk/europepmc/webservices/rest/search?query=TITLE:%22accuracy%20of%20prediction%20equations%20for%20determining%20one%20repetition%20maximum%20bench%20press%22&resultType=core&format=json)). Competitive powerlifters gained about **7.5–12.5% in their first year** and about 20% over ten years. Women progressed faster in relative terms, and men over 69 lost about 0.35% a year ([Latella et al. 2024](https://www.ebi.ac.uk/europepmc/webservices/rest/search?query=(AUTH:%22Latella%20C%22%20AND%20TITLE:%22powerlifting%22)&resultType=core&format=json)). Put that beside a 4% noise floor and the design consequence is plain. A beginner sees real change within weeks. A lifter of several years may see none that clears the noise for months. **Trend windows must lengthen with training age**: 4 weeks early on, 8–12 weeks later. No validated classification of training age from logs exists.

## 4. Progression models and plateau detection

### Named programs reduce to a few state machines

Most programs fit a handful of deterministic rules over logged sets. **Linear progression** adds a fixed step after success. StrongLifts repeats a failed weight for up to three workouts, then cuts about 10%, and microloads bench and press in 2.5 lb steps ([StrongLifts: Failure](https://stronglifts.com/stronglifts-5x5/failure/)). **Staged progression** (GZCLP) changes the set scheme before resetting: T1 moves 5×3+ → 6×2+ → 10×1+. Liftosaur's code resets to 85% after the last stage, while its FAQ says 90%, so the reset value should be a parameter ([Liftosaur GZCLP](https://www.liftosaur.com/programs/gzclp)). **Training-max waves** (5/3/1) work from a TM of 80–90% of max and do not raise it if any rep misses the technique standard ([Jim Wendler](https://www.jimwendler.com/blogs/jimwendler-com/101065094-5-3-1-for-a-beginner)). **AMRAP tiers** set the next load from a plus set. nSuns adds 0, 5, 10 or 15 lb for 0–1, 2–3, 4–5 or 6+ reps ([Liftosaur nSuns](https://www.liftosaur.com/programs/nsuns)). DAPRE and APRE do the same with kilograms ([Larsen et al. 2021](https://pmc.ncbi.nlm.nih.gov/articles/PMC7810043)). **Double progression** holds the weight until every set reaches the top of a rep range, then adds load. RippedBody's autoregulated version moves load **about 4% per rep** outside the range ([RippedBody](https://rippedbody.com/progression/)).

Liftosaur shows how small the vocabulary can be: `lp(5lb, 2, 1, 10lb, 3)` adds 5 lb after two successes and removes 10 lb after three failures, `dp(5lb, 8, 12)` is double progression, and `sum(30, 5lb)` adds load when total reps pass 30 ([Liftoscript docs](https://www.liftosaur.com/doc/liftoscript)). Boostcamp's auto-progression is fully specified. If every working set hits its target, add one step and reset reps. If some sets miss, hold. If a logged RPE is above prescription, hold. If no set reaches the bottom of the range, estimate a 1RM and round the new load down to a plate step ([Boostcamp: Auto Progression](https://www.boostcamp.app/features/auto-progression)). Both are deterministic rules a user can read. Juggernaut AI, RP Hypertrophy and Fitbod use questionnaires and unpublished thresholds instead ([JTS help](https://help.jtsstrength.com/en/articles/3-how-juggernautai-is-individualized-to-you); [RP Hypertrophy App Store](https://apps.apple.com/us/app/rp-hypertrophy/id1555614554)).

The evidence for autoregulation is real but modest. All protocols in a review of 14 studies raised 1RM, and RIR-based RPE showed small benefits over fixed percentages ([Larsen et al. 2021](https://pmc.ncbi.nlm.nih.gov/articles/PMC7810043)). A meta-analysis found autoregulation beat fixed loading (ES 0.64), with APRE at 0.78 and RPE at a non-significant 0.17 ([Zhang et al. 2021](https://www.frontiersin.org/articles/10.3389/fphys.2021.651112/full)).

### No one has a validated plateau detector

No standard quantitative definition of a plateau exists. Barbell Medicine defines it as a period where measurable strength progress stops despite training, and warns that short dips from fatigue, sleep or stress are not plateaus ([Barbell Medicine](https://www.barbellmedicine.com/blog/strength-training-plateau/)). Practitioners use about three weeks of no progress as a convention (search summaries only). Expectations depend on training status. Novices add load or reps most sessions. Intermediates add reps week to week, or load month to month. Advanced lifters may add 1–2 reps a month ([RippedBody](https://rippedbody.com/progression/)). Programs that publish rules use session triggers: three failures in StrongLifts, a missed final stage in GZCLP, 0–1 reps on the nSuns plus set.

A noise-aware detector is an inference, not a published algorithm. Compute the best e1RM per session. Compare the best of the last 3–4 weeks with the previous window. Call a stall only when the slope over 4–6 weeks is at or below zero and the new best does not exceed the old by more than about 2–4%. Because e1RM from submaximal sets is noisier than a tested 1RM, wider bands or longer windows suit it better.

### Fatigue models are heuristics; deloads follow the athlete

The Banister fitness-fatigue model has fits for weightlifters, but its predictive ability was not tested, and it is linear and data-hungry ([Ceddia et al. 2025, preprint](https://arxiv.org/html/2505.20859v1)). The acute:chronic workload ratio has been heavily criticised as a statistical artefact with no causal support (search summary only) ([PMC7534938](https://pmc.ncbi.nlm.nih.gov/articles/PMC7534938)). Per-muscle recovery percentages are proprietary heuristics. For a lifting log, the defensible outputs are descriptive: weekly sets per muscle, e1RM trend, and tonnage as a cumulative figure.

Deload practice is well described but not experimentally optimised. In 246 competitive athletes, deloads came every **5.6 ± 2.3 weeks** and lasted 6.4 ± 1.7 days. Most cut sets (78.9%) and effort (84.9% on multi-joint lifts) ([Rogerson et al. 2024](https://pmc.ncbi.nlm.nih.gov/articles/PMC10948666)). A Delphi panel of coaches agreed unanimously that deload frequency should follow the athlete's response, not a fixed interval. It also agreed that deloads cut sets, reps, days and proximity to failure while keeping the same exercises ([Bell et al. 2023](https://pmc.ncbi.nlm.nih.gov/articles/PMC10511399/)). A "reset" (lowering working weight after repeated failure) and a "deload" (a temporary drop, after which the old load resumes) are different operations. Charts should not read either as regression.

## 5. Engagement and motivation

### A log already is the strongest behaviour-change technique

Self-monitoring explained the most variation between interventions in a meta-regression of 122 evaluations. Interventions that paired it with one more self-regulation technique (goal setting, feedback, or reviewing goals) were significantly more effective: **0.42 against 0.26** ([Michie et al. 2009](https://doi.org/10.1037/a0016136)). Progress monitoring raised goal attainment (d = 0.40), more so "when the information was physically recorded" ([Harkin et al. 2016](https://doi.org/10.1037/bul0000025)). Apps and trackers with continuous self-monitoring and feedback raised activity by an SMD of 0.35 across 28 RCTs ([Laranjo et al. 2021](https://doi.org/10.1136/bjsports-2020-102892)). Lift Log already does the monitoring. The evidence says the next gains come from **a goal the user chose, feedback against it, and a periodic review**. Points and badges come after those.

Self-determination theory points the same way. Across 66 studies, competence satisfaction and intrinsic motives predicted exercise participation, and intrinsic motivation predicted long-term adherence best ([Teixeira et al. 2012](https://doi.org/10.1186/1479-5868-9-78)). Autonomy matters for goals too. In the ENGAGE trial, only the **self-chosen** goal arm consistently beat control. Assigned goals gave weaker, inconsistent effects ([Patel et al. 2021](https://pmc.ncbi.nlm.nih.gov/articles/PMC8411363/)).

### Rewards decay; feedback lasts

A meta-analysis of 128 experiments found engagement-, completion- and performance-contingent rewards undermined intrinsic motivation (d = −0.40, −0.36, −0.28). All expected and all tangible rewards did too. **Positive feedback enhanced it** (d = +0.33) ([Deci, Koestner & Ryan 1999](https://doi.org/10.1037/0033-2909.125.6.627)). Gamification adds a small effect that fades. Across 16 RCTs, physical activity rose by g = 0.42, falling to g = 0.15 about 14 weeks after the intervention ended ([Mazeas et al. 2022](https://doi.org/10.2196/26779)). Gamified apps beat non-gamified apps by a "trivial" +489 steps a day, with high certainty ([Nishi et al. 2024](https://doi.org/10.1016/j.eclinm.2024.102798)). In cardiac patients, the most important game element was **feedback** ([Yu et al. 2025](https://doi.org/10.2196/64410)). One gap matters here: almost all of this evidence measures steps or general activity. The notes found no trial of engagement mechanics in resistance-training apps.

### Streaks work by loss aversion, which cuts both ways

Duolingo's own A/B tests (vendor data) show streak changes raised day-14 retention by 3.3%, and allowing two streak freezes raised daily actives by 0.38% without more skipping ([Duolingo blog](https://blog.duolingo.com/improving-the-streak/); [Duolingo streak research](https://blog.duolingo.com/duolingo-streak-research/)). Duolingo also admits that losing a long streak can demotivate people enough that they avoid starting again. Academic work confirms this. Across seven studies, highlighting a broken streak reduced later engagement, more so when people blamed themselves, and less when the streak could be repaired ([Silverman & Barasch 2023](https://www.colorado.edu/business/faculty-research/2023/04/19/or-track-how-broken-streaks-affect-consumer-decisions)). Apple added "Pause Rings" for up to 90 days in watchOS 11 because a single missed day used to end a streak ([9to5Mac](https://9to5mac.com/2024/07/16/close-your-ringsbut-in-watchos-11-its-okay-if-you-dont/)). Hevy counts weeks rather than days and lets a later week's session extend the earlier streak ([Hevy: Gym Consistency](https://www.hevyapp.com/features/gym-consistency/)).

### Slack and weeks are the right units for lifting

Goals with built-in slack did better than strict ones. In a one-month field study, groups with "emergency reserves" (2 skips a week or 8 a month) hit their goals **up to 40% more often**. They rebounded the day after a miss 55% of the time, against 37% for a strict daily goal. Offered a choice, most people picked the reserve option ([Sharif & Shu, UCLA Anderson Review](https://anderson-review.ucla.edu/emergency-reserves/)). Habit formation takes months. The mean time to peak automaticity was **66 days** (range 18 to about 254). Exercise took about 1.5× longer than eating behaviours, and a single missed day had little effect ([BPS Research Digest on Lally et al.](https://bps.org.uk/research-digest/how-form-habit)). Strava's claim that weekly-goal setters were 10× more likely to hit ten weeks in a row comes from a secondary source with garbled text. Strava's own press release does not contain it ([Garmin Rumors](https://garminrumors.com/strava-releases-2025-year-in-sport-trend-report/)). Treat it as unverified.

### How the mechanics rank for a no-social, on-device lifting log

| Mechanic | Fit for lifting | Evidence | Main risk |
|---|---|---|---|
| Several record types (rep-max, yearly, e1RM) | Strong | Feedback is the top element; positive feedback raises motivation | Celebration that reads as a payout |
| Self-set weekly target with slack | Strong | ENGAGE; Sharif & Shu; Michie | Becoming a streak by another name |
| Cumulative counters (sessions, years, lifetime tonnage) | Good | Duolingo milestone +1.7% retention (vendor, other domain) | Tonnage chasing if made a target |
| Month / year review | Plausible ("review of goals") | No efficacy data found | None significant if user-opened |
| Daily streak | Poor | Broken-streak harm; rest is prescribed | Guilt; training through illness |
| Weekly streak with freezes | Moderate | Duolingo, Hevy, Apple precedents | Loss aversion; "0" screens |
| Badges, XP, levels | Weak | Expected rewards undermine motivation; trivial gamified premium | Rewarding logging over training |
| Readiness / recovery % | Weak | Banister untested; vendor "model, not a measurement" | False precision |

Two mitigations come straight from the evidence. Never show a "streak lost" screen or a bare zero. And always let the user pause for illness or travel ([Mobbin](https://mobbin.com/blog/streaks-are-about-losing-a-study-of-859-streak-designs); [Silverman & Barasch 2023](https://www.colorado.edu/business/faculty-research/2023/04/19/or-track-how-broken-streaks-affect-consumer-decisions)).

## 6. UI patterns for progress

### The exercise screen has a canonical layout

The leading loggers agree on one shape. A line chart sits at the top with a metric switch (e1RM, heaviest, best-set volume, session volume, reps) and a range switch. Record tiles come next, then a rep-max table, then a history list where each row opens the session ([Hevy](https://www.hevyapp.com/features/exercise-performance/); [Boostcamp](https://www.boostcamp.app/features/personal-records)). JEFIT offers 14 days to lifetime and summarises the range's max e1RM, min e1RM and volume ([JEFIT](https://www.jefit.com/features/one-rep-max)). None of the documented apps draws trend lines, smoothing or PR markers on the chart. Hevy's 3-month free cap is a monetisation choice, not a design one.

### Charts should show every session and a quiet trend

Datawrapper's guidance fits sparse, irregular lifting data. Line charts suit "values with different time intervals". Add dots when the intervals matter. Line charts need not start at zero, but bar charts must. Avoid spline smoothing, "since smoothing can distort the data". Label lines directly instead of using a legend ([Datawrapper: line charts](https://www.datawrapper.de/academy/what-to-consider-when-creating-line-charts); [Datawrapper: zero baselines](https://www.datawrapper.de/academy/why-our-column-and-bar-charts-start-at-zero)). Apple's guidance adds a descriptive headline above each chart, accessibility labels for values, and a list or table where the data needs no analysis ([Apple HIG: Charting data](https://developer.apple.com/design/human-interface-guidelines/charting-data)). Tufte's sparklines are "word-sized" graphics. A dot on the last point should tie to a specific number, and a grey band can show a normal range ([Tufte](https://www.edwardtufte.com/notebook/sparkline-theory-and-practice-edward-tufte/)). Apple Fitness compares the last 90 days with the last 365 before showing a trend arrow, and counts "maintaining" as success ([Apple Support](https://support.apple.com/en-us/HT210343)). Put together, the pattern is grey dots for each session, one accent trend line, a distinct marker shape for records, and a sentence above the chart.

### Live records are banners, badges and markers, not confetti

Hevy fires a banner when a completed set beats a best. It skips first-time exercises and ties, and the notification can be turned off ([Hevy: Live PR](https://www.hevyapp.com/features/live-pr/)). Boostcamp's badge follows the set's completion state ([Boostcamp](https://www.boostcamp.app/features/personal-records)). StrengthLog marks PR! and YR! on the set ([StrengthLog help](https://help.strengthlog.com/?p=535)). None of these pages mentions sound, confetti or animation. Haptics are weak on the web. `navigator.vibrate` is unsupported in every iOS Safari version ([caniuse](https://caniuse.com/mdn-api_navigator_vibrate)). WebKit fixed a bug that let JavaScript trigger the iOS switch haptic without a user tap ([WebKit bug 285120](https://bugs.webkit.org/show_bug.cgi?id=285120)). A library README claims Apple patched the remaining workaround in iOS 26.5, which is unverified ([ios-haptics](https://unpkg.com/ios-haptics@3.1.1/README.md)). Lift Log's visual stamp is the right answer.

### Dashboards: bars over gauges, lists over body maps

NN/g rates radial gauges as space-hungry and "harder to interpret than linear graphs". It rates area and angle as poorly judged, and says colour should not encode magnitude ([NN/g](https://www.nngroup.com/articles/dashboards-preattentive/)). That rules against radar charts for muscle balance and favours sorted horizontal bars with numbers, which is what Lift Log's muscle split already draws. Body maps are popular (Hevy, Fitbod, Garmin), but they encode magnitude by colour, and Garmin users report the map often fails to appear ([Garmin forum](https://forums.garmin.com/apps-software/mobile-apps-web/f/garmin-connect-web/398653/garmin-connect-almost-never-shows-muscle-map-or-strenght-activity-although)). If a strength standard is ever shown, a horizontal segmented bar with a marker beats a dial.

### Plateau copy should be neutral and offer more ways to win

No lifting app publishes a style guide for plateau copy. The patterns that exist are neutral three-state vocabulary ("going up, holding, or dropping", [JEFIT](https://www.jefit.com/features/one-rep-max)), reachable secondary records ([StrengthLog's YR!](https://help.strengthlog.com/?p=535); [Boostcamp's PR start date](https://www.boostcamp.app/features/personal-records)), and a streak that resumes rather than resets ([Hevy](https://www.hevyapp.com/features/gym-consistency/)). Hevy frames volume with equivalences ("That's like lifting a truck!") on its share cards ([Hevy: Shareables](https://www.hevyapp.com/features/shareable/)). No Spanish-language examples were researched.

## 7. Strategies for Lift Log: logic

Each strategy builds on what `client/src/lib` already does. Effort is S (a pure function plus a small UI change), M (a new surface or an optional stored field) or L (data-model and catalog work plus new UI). Principle fit is **(a)** fits the principles as written, or **(b)** needs a stated principle changed.

| # | Strategy | Effort | Fit |
|---|---|---|---|
| L1 | Load model per exercise (fix pull-ups, dips, assisted) | S–M | (a) |
| L2 | Rep-max records, 1–12 reps | S | (a) |
| L3 | Yearly bests and a records baseline date | S–M | (a) |
| L4 | Noise-aware trend label over rolling windows | S–M | (a) |
| L5 | Working sets: warm-up rule or flag | M | (a) |
| L6 | Sets per muscle group, later with half credit | M → L | (a); literature bands (b) |
| L7 | Optional effort (RIR) per set | M–L | (a) if optional |
| L8 | Relative strength over time | S | (a) |
| L9 | Deload and pause markers | S–M | (a) |
| L10 | User-authored progression rules | L | (b) |
| L11 | Plateau prompts, readiness and recovery scores | M–L | (b), and weak evidence |
| — | Keep Epley capped at 12 | none | (a) |

### Keep: Epley capped at 12 reps

**What.** Do not change formula. **Why.** At 5–10 reps the classic formulas differ by 6–8%, less than day-to-day noise ([Wikipedia](https://en.wikipedia.org/wiki/One-repetition_maximum); [Grgic et al. 2020](https://pmc.ncbi.nlm.nih.gov/articles/PMC7367986)). Boostcamp and Stronglifts use the same 12-rep cap. The only newer formula is an unvalidated preprint ([Marzagao 2026](https://arxiv.org/abs/2603.17495)). **How.** `E1RM_MAX_REPS` and `estimatedOneRepMax` in `records.ts` stay. One small refinement: estimates from 11–12 reps are less reliable than those from 3–6 ([Reynolds et al. 2006](https://www.ebi.ac.uk/europepmc/webservices/rest/search?query=TITLE:%22Prediction%20of%20one%20repetition%20maximum%20strength%20from%20multiple%20repetition%20maximum%20testing%22&resultType=core&format=json)). The chart could draw them as hollow points. **Data model.** None. **Effort.** None to S. **Fit.** (a).

### L1. A load model per exercise

**What.** Give every exercise one of four load models, following Hevy's exercise types: external load; bodyweight plus added load; assisted (assistance subtracts); reps only. Records, charts and volume then read the right figure for each.

**Why.** As the code reads, `isBodyweightExercise` is keyed strictly off `equipment === 'bodyweight'`, so pull-ups, chin-ups, dips and hanging leg raises (`pull-up-bar`, `dip-station`) take the weighted path. An unloaded set has weight 0. `estimatedOneRepMax` returns null for weight 0, and `0 > 0` is never a weight record. So **an unloaded pull-up can never be a record**, and it adds zero tonnage to "back" in the muscle split. `assisted-dip` and `assisted-pull-up` are `machine` exercises, so **more assistance reads as a heavier-weight record**, the inversion Hevy avoids by switching assisted exercises to reps ([Hevy Help, snippet](https://help.hevyapp.com/hc/en-us/articles/35649367857175-Personal-Records-PRs-and-Set-Records-Explained-How-They-Work-in-the-Hevy-App)). Also, a weighted push-up (`bodyweight` equipment, +10 kg) gets reps-only records, so adding load never counts. Hevy gives weighted-bodyweight exercises heaviest-weight and set-volume records. Boostcamp's Strength Score counts dips and pull-ups as bodyweight plus added load ([Boostcamp](https://www.boostcamp.app/features/strength-score)). Flaky or missing PRs are the most common complaint about record features ([Strong App Store](https://apps.apple.com/us/app/strong-workout-tracker-gym-log/id464254577)).

**How in Lift Log.** Replace `isBodyweightExercise` at the record and chart call sites with `loadModelOf(exerciseTypeId)`. For bodyweight-plus-added, compare reps at equal added load, and compare added load when it rises. Optionally compute e1RM on effective load, which `effectiveLoad` and `bodyweightOn` already provide. For assisted, use reps only, or "less assistance at equal reps" as the record. `recordKinds`, `markRecords`, `exerciseRecords`, `recordBoard` and `progressSeries` all branch on the model. **Data model.** A static `loadModel` on catalog entries in `data/exercises.ts` (98 entries, by the file's count). Custom exercises infer it from equipment, with an optional stored override. No change to stored sets. CLAUDE.md already notes that equipment cannot cross the bodyweight boundary once sets exist. The same guard applies to the load model. **Effort.** S–M. **Fit.** (a). This is a correctness fix.

### L2. Rep-max records

**What.** Track the best weight at each rep count from 1 to 12, with dates. Tag a set "5RM" when it beats the best weight ever lifted for 5 reps.

**Why.** Hevy's Set Records and Boostcamp's Best Performance table are standard ([Hevy](https://www.hevyapp.com/features/exercise-performance/); [Boostcamp](https://www.boostcamp.app/features/personal-records)). They keep competence feedback flowing when e1RM stalls. A lifter who cannot beat their e1RM can still set an 8-rep best. Feedback is the mechanic with the best evidence ([Deci et al. 1999](https://doi.org/10.1037/0033-2909.125.6.627)). The tables are also **exact**, since they need no formula.

**How in Lift Log.** Add `repMaxes: Map<number, DatedRecord>` to `ExerciseRecords` and extend `withSet` / `bestOf` to carry `bestAtReps`. A new `RecordKind` (`'repMax'`) joins `recordKinds`. To avoid tag noise, a rep-max tag should show only when no stronger kind (weight, e1RM) applies, and only on reps that already have history. The first time a rep count is done is a baseline, like the first day. **Data model.** None. **Effort.** S. **Fit.** (a). It extends the existing PR tag, which is a value, not a badge.

### L3. Yearly bests and a records baseline date

**What.** Mark "best this year" (StrengthLog's YR!, Hevy's yearly PRs). Let the user set a date from which records count, per exercise or for the whole log (Boostcamp's PR start date, Strong's "Start History From").

**Why.** After an injury, a long break or a change of technique, all-time bests can be out of reach for months. Latella's data show gains of only a few percent a year after the first years ([Latella et al. 2024](https://www.ebi.ac.uk/europepmc/webservices/rest/search?query=(AUTH:%22Latella%20C%22%20AND%20TITLE:%22powerlifting%22)&resultType=core&format=json)), and men over 69 decline. Period records give honest, reachable wins without inventing progress ([StrengthLog help](https://help.strengthlog.com/?p=535); [Boostcamp](https://www.boostcamp.app/features/personal-records)).

**How in Lift Log.** `readPriorBests` already filters sets by date. A yearly best is `bestOf` over the sets from January 1st to the day before, computed beside the all-time best. The tag order would be PR > YR. The baseline date is a filter on the same read. **Data model.** Yearly: none. Baseline: a preference (global, or a map by exercise id) kept through `lib/prefs.ts` and synced as a local kind like the bodyweight log. **Effort.** S for yearly, M for the baseline. **Fit.** (a).

### L4. A noise-aware trend label

**What.** Replace "change since the first session" with a three-state label per exercise: climbing, holding or dipping. It moves only when the rolling best e1RM changes by more than a noise threshold.

**Why.** A tested 1RM varies by a median 4.2% between days, and estimates are noisier ([Grgic et al. 2020](https://pmc.ncbi.nlm.nih.gov/articles/PMC7367986)). Practitioners want three or more weeks before calling a trend ([Barbell Medicine](https://www.barbellmedicine.com/blog/strength-training-plateau/)). Apple Fitness compares 90 days with 365 ([Apple Support](https://support.apple.com/en-us/HT210343)), and JEFIT uses "up, holding, dropping" ([JEFIT](https://www.jefit.com/features/one-rep-max)). "Change since first session" mixes the beginner's rise with the current state, and a single good day can swing it.

**How in Lift Log.** A pure function in `trends.ts` over `oneRepMaxSeries`. Take the best e1RM in the last 4 weeks and in the 4 weeks before. Need at least two sessions in each window. Call it climbing above +4%, dipping below −4%, and holding otherwise. The window widens to 8 or 12 weeks when the exercise has more than a year of history. These thresholds are proposals derived from the CV, not a published rule. Bodyweight exercises use best reps. Under-sampled exercises get no label rather than a guess. **Data model.** None. **Effort.** S for the function, M with the copy and tests. **Fit.** (a). It is description, in the same spirit as the muscle split's "description, not a verdict".

### L5. Working sets: a warm-up rule or a warm-up flag

**What.** Separate warm-ups from working sets, so set counts, tonnage and charts describe training rather than ramp-ups.

**Why.** Boostcamp excludes warm-ups from records and from muscle sets ([Boostcamp: Personal Records](https://www.boostcamp.app/features/personal-records); [Muscle Tracker](https://www.boostcamp.app/features/muscle-tracker)). Strong lets sets be tagged as warm-ups ([Strong App Store](https://apps.apple.com/us/app/strong-workout-tracker-gym-log/id464254577)). Lift Log's baseline rule already stops a first day's warm-up ramp from reading as records. But warm-ups still inflate tonnage and would inflate any set count (L6).

**How in Lift Log.** Two options. *Inferred:* a deterministic rule in a new `workingSets.ts`, for example "a set below 70% of that exercise's heaviest set that day is a warm-up". It costs no taps and is explainable in one line, but the 70% is a heuristic, not sourced. *Explicit:* a warm-up toggle on the set row, set after logging (principle 3, fix in place), never in the logging path. A hybrid is possible: infer by default and let the flag override. **Data model.** Inferred: none. Explicit: `warmup?: true` on `WorkoutSet`. `isWorkoutSet` in `backup.ts` and the sync payload must keep the field. Sync treats `data` as opaque, so the server needs no change. **Effort.** M. **Fit.** (a).

### L6. Sets per muscle group

**What.** Count working sets per muscle group per week beside tonnage. Later, add half credit for secondary muscles.

**Why.** The dose literature counts sets, with 0.5 for indirect work ([Pelland et al. 2026](https://www.ebi.ac.uk/europepmc/webservices/rest/search?query=DOI:10.1007/s40279-026-02432-5%20OR%20(TITLE:%22dose-response%22%20AND%20AUTH:%22Pelland%22)&resultType=core&format=json)). Tonnage rises with lighter, higher-rep work with no extra stimulus. It reads zero for unloaded bodyweight work, and it cannot be compared across muscle groups (a leg press set moves far more kilograms than a curl). Open-source tracker requests consistently ask for weekly hard sets per muscle ([liftTracker #29](https://github.com/GodOfPolenta/liftTracker/issues/29)).

**How in Lift Log.** `computeDailyActivity` already walks each set and its muscle group. Add `setsByMuscle` beside `volumeByMuscle`. Let `MuscleSplit` switch between sets and volume, and keep the sorted bars it already draws. Phase two adds `secondary?: MuscleGroup[]` to catalog entries, credited at 0.5. With only seven coarse groups, secondary credit matters mostly across groups (bench → arms, shoulders; squat → core is arguable). **Data model.** Phase one: none. Phase two: a `secondary` field on the 98 catalog entries and an optional field on custom exercises, which `isCustomExercise` must accept. **Effort.** M, then L for the catalog work. **Fit.** (a) as a count. Shading the bars with literature bands (say 10–20 sets) is **(b)**: it breaks `muscleVolume.ts`'s rule that "nothing here marks a share as too low", which applies principle 5's "instrument" to this readout. The (a) alternative is a weekly set target per muscle that the user sets, like StrengthLog's custom weekly set goals ([StrengthLog](https://www.strengthlog.com/app/)).

### L7. Optional effort (RIR) per set

**What.** An optional reps-in-reserve value per set (0, 1, 2, 3, 4+).

**Why.** It unlocks three things the evidence supports. The first is an RPE-adjusted e1RM: feed reps + RIR into Epley, trusted for 1–8 reps at RIR 0–3. The second is a true hard-set count (RIR ≤ 3) for L6. The third is the first e1RM signal from sets stopped short of failure. Self-reports are accurate to about one rep near failure and poor far from it ([Halperin et al. 2022](https://www.ebi.ac.uk/europepmc/webservices/rest/search?query=EXT_ID:34542869&resultType=core&format=json); [Zourdos et al. 2021](https://www.ebi.ac.uk/europepmc/webservices/rest/search?query=EXT_ID:30747900&resultType=core&format=json)). Stronglifts, Liftosaur and Boostcamp Pro use RPE-aware estimates. The cost is friction: principle 2 makes the ten seconds between sets the scarcest resource.

**How in Lift Log.** One optional row of chips under weight and reps, collapsed until the user turns it on in settings. It remembers the last value per exercise, and it can be added afterwards from the set's edit view. `estimatedOneRepMax(weight, reps, rir?)` uses `reps + rir` only when rir ≤ 3 and reps + rir ≤ 12, and labels such estimates as RIR-adjusted. Because lifters underpredict RIR by about one rep, RIR-adjusted estimates will run slightly low. That is the safe direction for records. **Data model.** `rir?: number` on `WorkoutSet`, accepted by `isWorkoutSet` and carried through sync and backup. **Effort.** M–L. **Fit.** (a) if it is off by default and never required. If it becomes a default field in the logging path, it trades directly against principle 2.

### L8. Relative strength over time

**What.** For lifters whose bodyweight changes, a secondary line of e1RM ÷ bodyweight^0.67 on the exercise chart.

**Why.** Absolute e1RM is the right metric for one person, but a lifter cutting 8 kg can lose absolute strength while gaining relative strength. The 0.67 exponent is the theory-backed default for single lifts ([Hrčak](https://hrcak.srce.hr/file/43521); [Folland et al. 2008](https://pubmed.ncbi.nlm.nih.gov/18172672/)). **How.** `bodyweightOn(log, date)` already gives each day's bodyweight. Show the line only when the log's weigh-ins in the window differ by more than a few percent. **Data model.** None. **Effort.** S. **Fit.** (a). Population standards (Strength Level percentiles, DOTS against competitor norms) also fit as written. They are not recommended now: they need a sex field, a bundled static table, and norms biased toward competitors ([van den Hoek et al. 2024](https://www.ebi.ac.uk/europepmc/webservices/rest/search?query=(AUTH:%22Latella%20C%22%20AND%20TITLE:%22powerlifting%22)&resultType=core&format=json); [Strength Level](https://strengthlevel.com/strength-standards/bench-press/kg)). The one stated user preference found was to "review your improvements against yourself" (snippet only) ([WeLift App Store](https://apps.apple.com/us/app/id6449750649)).

### L9. Deload and pause markers

**What.** Let the lifter mark a week as a deload, or a span as a pause (illness, injury, travel). Charts annotate these spans. Trend labels (L4) and any weekly target (U6) skip them.

**Why.** Deloads every 5–6 weeks are normal practice ([Rogerson et al. 2024](https://pmc.ncbi.nlm.nih.gov/articles/PMC10948666)), and a deload should never read as regression. Apple's 90-day pause is the precedent for not punishing illness ([9to5Mac](https://9to5mac.com/2024/07/16/close-your-ringsbut-in-watchos-11-its-okay-if-you-dont/)). **How.** A dated span list beside the bodyweight log. `weeklyTrend` and the L4 function read it. The weekly chart draws the span as a band. **Data model.** A `{ start, end, kind }` list in settings, synced as a local kind. **Effort.** S–M. **Fit.** (a). The user marks the span. The app never suggests one.

### L10. User-authored progression rules (b)

**What.** Let a routine entry carry a rule the lifter writes, such as "double progression 8–12, +2.5 kg" or "linear +2.5 kg, −10% after 3 misses". After each session the rule updates that entry's next targets, which already prefill the log form.

**Why.** Every named program reduces to a few deterministic rules ([Liftoscript docs](https://www.liftosaur.com/doc/liftoscript); [Boostcamp: Auto Progression](https://www.boostcamp.app/features/auto-progression)). Autoregulated load progression beat fixed loading (ES 0.64, APRE 0.78) ([Zhang et al. 2021](https://www.frontiersin.org/articles/10.3389/fphys.2021.651112/full)). This is the feature serious lifters miss most when a log has none. It is also what MacroFactor Workouts and Apple's new Gym Strength sell ([MacroFactor](https://macrofactor.com/workouts/); [9to5Mac](https://9to5mac.com/2026/11/03/apple-announces-fitness-gym-strength-program-with-personalized-workout-plans/)).

**How.** A `progression?: { kind: 'lp' | 'dp' | 'sum', step, min?, max?, failLimit?, resetPct? }` on `RoutineExercise`. A pure function `nextTargets(entry, loggedSets)` runs when a planned day is trained. The reset percentage is a parameter, because sources disagree (85% vs 90%) ([Liftosaur GZCLP](https://www.liftosaur.com/programs/gzclp)). **Data model.** A new optional field on routines, plus a rounding step for plates. **Effort.** L. **Fit.** (b). It breaks two stated rules. One is "No AI in the product… no suggestions", which a rule the lifter wrote arguably does not breach, since it is the lifter's own plan executing. The other is the decision in `types/workout.ts` that "nothing marks a set as short of its target, because scoring a session against a prescription is the judging this product refuses". A progression rule must compare reps logged against reps prescribed. The trade-off: the evidence for autoregulated progression is positive but modest, and it is the main reason lifters choose program apps over loggers.

### L11. Plateau prompts, readiness and recovery scores (b)

**What.** Prompts such as "Bench has stalled for 6 weeks, consider a deload", or Fitbod-style recovery percentages per muscle.

**Why not.** This breaks principle 5 ("no nudges") and the no-suggestions line. The evidence is weak too. Banister-style models are not predictive ([Ceddia et al. 2025, preprint](https://arxiv.org/html/2505.20859v1)). ACWR is disputed (search summary only) ([PMC7534938](https://pmc.ncbi.nlm.nih.gov/articles/PMC7534938)). Fitbod calls its own recovery score "a model, not a measurement" (snippet only). Coaches agree deloads should follow the athlete's response ([Bell et al. 2023](https://pmc.ncbi.nlm.nih.gov/articles/PMC10511399/)), and L4 plus L9 already give the lifter that information. **Fit.** (b). Even if principle 5 changed, the evidence does not justify building these.

## 8. Strategies for Lift Log: UI and engagement

| # | Strategy | Effort | Fit |
|---|---|---|---|
| U1 | One exercise screen: chart, tiles, rep-max table, history | M | (a) |
| U2 | Sparklines on the record board | S | (a) |
| U3 | "What counts as a record at this weight" in the log form | S | (a) |
| U4 | "What moved today" on the workout page | S–M | (a) |
| U5 | Neutral trend vocabulary, EN and ES | S | (a) |
| U6 | Self-set weekly session target with slack | M | (a), borderline |
| U7 | Lifetime and this-year counters | S | (a) |
| U8 | Month and year review | M | (a) |
| U9 | Share card | M | (a), low priority |
| U10 | Weekly streak | S–M | (b) |
| U11 | Badges, achievements, milestone celebrations | M | (b) |
| U12 | Reminders and notifications | M | (b) |

### U1. One exercise screen

**What.** A dedicated view per exercise in the canonical order: headline figure and trend label (L4), chart, record tiles, rep-max table (L2), then a history list that opens each day.

**Why.** This layout is what lifters coming from Hevy or Boostcamp expect ([Hevy](https://www.hevyapp.com/features/exercise-performance/); [Boostcamp](https://www.boostcamp.app/features/personal-records)). Today Lift Log's record board opens a chart further down History, which offers 12-week and all-time ranges.

**How.** Plot every session as a grey dot on a true time axis. Draw the rolling best e1RM as the single accent line, not a spline ([Datawrapper](https://www.datawrapper.de/academy/what-to-consider-when-creating-line-charts)). Mark records with a different shape, never colour alone. Under the palette law, yellow stays reserved for the selected point. Ranges: 3M, 1Y, All. `readExerciseHistory` already reads an exercise's whole history, so a 1-year range does not depend on History's six-month load. Put a sentence above the chart ("e1RM 112.5 kg · holding over 8 weeks") that doubles as the screen-reader summary, and keep the existing table fallback ([Apple HIG](https://developer.apple.com/design/human-interface-guidelines/charting-data)). **Data model.** None. **Effort.** M. **Fit.** (a).

### U2. Sparklines on the record board

**What.** A word-sized e1RM (or reps) trend in each record board row, with the last point tied to the printed figure.

**Why.** A sparkline gives a glance at every lift without opening each chart ([Tufte](https://www.edwardtufte.com/notebook/sparkline-theory-and-practice-edward-tufte/)). It matches the HIG's advice that a small chart expands into a large one with the same marks. **How.** `oneRepMaxSeries` per board row, drawn as a static SVG in ink. **Data model.** None. **Effort.** S. **Fit.** (a).

### U3. What counts as a record at this weight

**What.** When weight is entered in the log form, the "best to beat" line also shows the reps that would set a record at that weight. For example: "At 100 kg: 6 reps is a record (e1RM)", or "any set is a record (weight)".

**Why.** It turns the existing number to beat into something actionable in the ten seconds between sets, with no extra tap. It is a fact computed from the lifter's own log, not a suggestion. It is the same arithmetic `markRecords` will apply after the set lands, just shown before it. **How.** Invert Epley against `todayPriorBests`: the smallest reps r ≤ 12 with w(1 + r/30) > best e1RM, plus the rep-max entry for that weight once L2 exists. **Data model.** None. **Effort.** S. **Fit.** (a). It describes the threshold and does not tell the lifter what to do.

### U4. What moved today

**What.** A short section on each workout day's page: records set (by kind), per-exercise top-set change against last time ("+2.5 kg on top set", "+1 rep at 80 kg"), working sets per muscle group, duration and total volume.

**Why.** Post-workout record lists are standard ([JEFIT](https://www.jefit.com/features/one-rep-max); [Hevy](https://www.hevyapp.com/features/shareable/)). They deliver positive informational feedback, which raises intrinsic motivation ([Deci et al. 1999](https://doi.org/10.1037/0033-2909.125.6.627)), at the moment it is most meaningful. **How.** Everything is already computed somewhere: `markRecords`, the last-session read in `workoutStore`, and `computeDailyActivity`. The section lives on `WorkoutDetail` and is only seen when the user opens it. No screen pops up when a session "ends", since a Lift Log workout is a calendar day with no end event. **Data model.** None. **Effort.** S–M. **Fit.** (a).

### U5. Neutral trend vocabulary

**What.** One three-word vocabulary for L4, used everywhere: "Climbing / Holding / Dipping" in English, "Subiendo / Manteniendo / Bajando" in Spanish. Pair each word with an arrow glyph, and never use red or green.

**Why.** JEFIT's "going up, holding, or dropping" and Apple's "maintaining counts as success" normalise plateaus ([JEFIT](https://www.jefit.com/features/one-rep-max); [Apple Support](https://support.apple.com/en-us/HT210343)). Colour must not carry meaning alone ([Datawrapper](https://www.datawrapper.de/blog/colorblindness-part2)). That also fits Lift Log's achromatic-field law. **How.** Catalog keys, mindful of the Spanish pixel budget. "Holding" should read as a state, not a failure. **Data model.** None. **Effort.** S. **Fit.** (a).

### U6. A self-set weekly session target with slack

**What.** An opt-in target the user sets ("3 sessions a week"), shown as a quiet fill on the History week row or the weekly chart. It allows one spare week a month and respects L9 pauses. There is no count of consecutive weeks, no notification, and no "missed" state.

**Why.** Goal setting plus self-monitoring is the most effective combination in the behaviour-change literature (0.42 vs 0.26) ([Michie et al. 2009](https://doi.org/10.1037/a0016136)). Self-chosen goals beat assigned ones ([Patel et al. 2021](https://pmc.ncbi.nlm.nih.gov/articles/PMC8411363/)). Slack helps people recover after a miss (55% vs 37% next-day rebound) ([Sharif & Shu](https://anderson-review.ucla.edu/emergency-reserves/)). Weeks match how lifting is programmed, and a single miss barely affects habit formation ([BPS on Lally et al.](https://bps.org.uk/research-digest/how-form-habit)). **How.** `weeklyTrend` already counts workouts per week, so the target is a horizontal line or fill on that chart. **Data model.** A synced preference (`weeklyTarget: number | null`). **Effort.** M. **Fit.** (a), borderline. It has no streak, badge or nudge, and it adds no reason to open the app that the log does not already have. But a lifter may read a target as a quieter streak, and routine targets are "a starting point, not a verdict". The author should decide (see section 9).

### U7. Lifetime and this-year counters

**What.** Plain figures on History: sessions logged, weeks trained this year (e.g. "38 of 49"), years since the first log, and lifetime tonnage ("1,240 t").

**Why.** Cumulative figures always rise, even during a plateau. Lifetime tonnage is the one place tonnage reads well, as an accumulation rather than a target to beat. Duolingo's milestone data (+1.7% 7-day retention) is vendor data from a different domain ([Duolingo](https://blog.duolingo.com/duolingo-streak-research/)). The figures are offered here as description, not as an engagement lever. **How.** Sums over `computeDailyActivity`. They need all history, not History's six months, so read them once in an idle slice. **Data model.** None. **Effort.** S. **Fit.** (a), as long as they are figures and not milestone celebrations (U11).

### U8. Month and year review

**What.** A user-opened page per month or year: sessions, weeks trained, records set, per-exercise e1RM change (start vs end of period, noise-aware), top exercises, sets per muscle group.

**Why.** "Review of goals and outcomes" is a recognised behaviour-change technique, and long-horizon strength trends are invisible from session to session. Hevy's Monthly Report and Year in Review are the reference ([Hevy: Gym Progress](https://www.hevyapp.com/features/gym-progress/)). The notes found **no independent efficacy data** for year-in-review features. **How.** It is all local computation. It surfaces from a "This year" link on History, never pushed. **Data model.** None. **Effort.** M. **Fit.** (a).

### U9. Share card

**What.** A PNG of a record or a review, rendered on the device and handed to the Web Share API.

**Why.** Hevy auto-generates several shareables per workout, with transparent backgrounds for overlays ([Hevy: Shareables](https://www.hevyapp.com/features/shareable/)). For Lift Log it is user-initiated export, not a feed. **Caveats.** File sharing from iOS standalone PWAs was not researched. Hevy's volume equivalences need careful Spanish number formatting. **Data model.** None. **Effort.** M. **Fit.** (a), low priority.

### U10. Weekly streak (b)

**What.** Hevy's count of consecutive weeks trained, with freezes and repair.

**Why it is tempting.** Duolingo's vendor data show streaks raise retention (+3.3% day-14), and freezes add more without extra skipping ([Duolingo](https://blog.duolingo.com/improving-the-streak/)). Some lifters value long weekly streaks: Boostcamp markets a 119-week one (search summary only) ([Boostcamp](https://www.boostcamp.app/)). **Why it conflicts.** Principle 5 says "No streaks". The evidence also shows the harm: broken streaks reduce engagement, especially when people blame themselves ([Silverman & Barasch 2023](https://www.colorado.edu/business/faculty-research/2023/04/19/or-track-how-broken-streaks-affect-consumer-decisions)). The gamified premium over a plain tracker is trivial ([Nishi et al. 2024](https://doi.org/10.1016/j.eclinm.2024.102798)). U6 and U7 capture most of the benefit without loss aversion. **Fit.** (b), principle 5.

### U11. Badges, achievements, milestone celebrations (b)

**What.** Unlockables such as "first 100 kg squat" or "100 workouts".

**Why it conflicts.** Principle 5 says "No badges". Expected, contingent rewards undermine intrinsic motivation (d −0.28 to −0.40) ([Deci et al. 1999](https://doi.org/10.1037/0033-2909.125.6.627)). If the author ever relaxes the principle, the evidence favours few, informational, unexpected recognitions tied to real strength, never to logging volume. The PR tag already is the informational form. **Fit.** (b), principle 5.

### U12. Reminders and notifications (b)

**What.** "You usually train on Tuesdays" or "Your weekly target is one session short".

**Why it conflicts.** Principle 5 says "no nudges", and CLAUDE.md notes that iOS PWAs cannot schedule reliable background notifications anyway. The trade-off is real: text-messaging features were among the more effective parts of tracker interventions ([Laranjo et al. 2021](https://doi.org/10.1136/bjsports-2020-102892)). Fear-based urgency patterns are not supported by habit research ([Mobbin](https://mobbin.com/blog/streaks-are-about-losing-a-study-of-859-streak-designs)). **Fit.** (b), principle 5 and the zero-network posture.

### Not recommended even though they fit

**Body maps.** They encode magnitude by colour, which NN/g discourages ([NN/g](https://www.nngroup.com/articles/dashboards-preattentive/)). With seven coarse groups, a map would imply precision the data lacks. The sorted bars in `MuscleSplit` are better. **Radar charts** for balance fail for the same reason. **Strength-standard gauges** are covered under L8.

## 9. Suggested roadmap

The ordering puts correctness and record breadth first, because they need no data-model change and make every later surface more trustworthy. Dose (sets) comes next, because it needs the warm-up decision. Optional fields and decision-gated work come last.

| Phase | Items | Effort | Impact | Depends on | Data-model change |
|---|---|---|---|---|---|
| 1. Honest records | L1 load model; L2 rep-max; L3 yearly bests; U3 record-at-this-weight | S–M each | High: fixes wrong or missing records; more competence feedback | — | Static catalog field only |
| 2. Honest trends | L4 trend label; U5 vocabulary; U2 sparklines; U4 what moved today | S–M | High: answers "is it moving?" without noise | L1, L2 for U4's record list | None |
| 3. Dose and context | L5 working sets; L6 sets per muscle (phase one); L9 deload and pause markers; L8 relative strength; U7 counters | M | Medium–high: a dose metric the literature supports | L5 before L6 | Optional `warmup`; settings spans |
| 4. One exercise screen | U1, with L3's baseline date | M | Medium: consolidates phases 1–3 | L2, L4 | Baseline-date preference |
| 5. Decision-gated | U6 weekly target; L7 RIR; L6 secondary muscles; U8 reviews; U9 share card | M–L | Medium; U6 has the best engagement evidence | Author decisions; L9 before U6 | `rir`, `secondary`, `weeklyTarget` |
| Not planned unless principles change | L10 progression rules; U10 streak; U11 badges; U12 reminders; L11 readiness | — | — | Principle change | — |

Every new optional field on `WorkoutSet` or the catalog must pass `isWorkoutSet` / `isCustomExercise` in `backup.ts`. Records stay derived from the merged log, never stored, which is already how Lift Log computes PR marks and what keeps them correct after sync. Every new computation should stay a pure function in `client/src/lib` with tests, as the existing modules are.

**Decisions the author must make.**

1. **Load model for pull-ups and dips.** Should their records use added load, total load (bodyweight plus added), or reps? And should assisted machines record reps only, or less assistance at equal reps?
2. **Warm-ups: inferred or flagged?** A deterministic threshold costs no taps but is a heuristic. A flag is exact but is a field the lifter must remember to set.
3. **Is a self-set weekly target a streak?** Principle 5 forbids streaks. A target with slack and no consecutive count has the strongest engagement evidence of anything here.
4. **Are reference bands a verdict?** Shading 10–20 weekly sets would break the muscle split's "description, not a verdict" rule. A user-set target per muscle would not.
5. **Is RIR worth its friction?** It unlocks hard-set counts and better estimates, but adds an input to the ten-second window.
6. **Are user-authored progression rules "suggestions"?** Rules the lifter writes keep the no-AI line, but they need the app to compare logged reps with prescribed reps, which `types/workout.ts` currently refuses.
7. **What does the trend threshold say to a stranger?** A 4% band with 4-week windows is defensible from the evidence. It also means an advanced lifter will mostly read "Holding", which is honest but needs good copy.

The bigger takeaway is that "professional" and "engaging" point the same way for this product. The apps that feel most professional are the ones whose records are trustworthy and transparent. The engagement mechanic with the best evidence is accurate feedback on competence. Lift Log's refusal of streaks and badges costs little measurable benefit, given the trivial gamified premium. Its real deficit is narrower and fixable: too few kinds of honest record, and no notion of noise.

## 10. Sources

### Section 2: Apps
- [Hevy: Exercise Performance](https://www.hevyapp.com/features/exercise-performance/)
- [Hevy: Gym Progress](https://www.hevyapp.com/features/gym-progress/)
- [Hevy: Gym Performance](https://www.hevyapp.com/features/gym-performance/)
- [Hevy: Gym Consistency](https://www.hevyapp.com/features/gym-consistency/)
- [Hevy: Live PR](https://www.hevyapp.com/features/live-pr/)
- [Hevy: Shareables](https://www.hevyapp.com/features/shareable/)
- [Hevy: How many sets](https://www.hevyapp.com/how-many-sets/)
- [Hevy Help: PRs and Set Records (snippet)](https://help.hevyapp.com/hc/en-us/articles/35649367857175-Personal-Records-PRs-and-Set-Records-Explained-How-They-Work-in-the-Hevy-App)
- [Hevy App Store listing](https://apps.apple.com/us/app/hevy-workout-tracker-gym-log/id1458862350)
- [Strong App Store listing](https://apps.apple.com/us/app/strong-workout-tracker-gym-log/id464254577)
- [Boostcamp: Personal Records](https://www.boostcamp.app/features/personal-records)
- [Boostcamp: Muscle Tracker](https://www.boostcamp.app/features/muscle-tracker)
- [Boostcamp: Strength Score](https://www.boostcamp.app/features/strength-score)
- [Boostcamp home (search summary)](https://www.boostcamp.app/)
- [Fitbod Help: Real-Time Metrics and Scores (snippet)](https://help.fitbod.me/hc/en-us/articles/35065164178327-How-Fitbod-Tracks-Your-Strength-Gains-with-Real-Time-Metrics-and-Scores)
- [Fitbod Help: Muscle recovery (snippet)](https://help.fitbod.me/hc/en-us/articles/43492170863895-How-does-Fitbod-know-my-muscles-are-still-recovering)
- [Fitbod Help: Weekly Set Targets (snippet)](https://help.fitbod.me/hc/en-us/articles/24739986755223-Weekly-Set-Targets)
- [JEFIT: One Rep Max](https://www.jefit.com/features/one-rep-max)
- [Liftosaur source: weight.ts](https://raw.githubusercontent.com/astashov/liftosaur/master/src/models/weight.ts)
- [Liftosaur Features](https://www.liftosaur.com/features)
- [Stronglifts: 1RM calculator](https://support.stronglifts.com/article/138-one-rep-max-calculator)
- [Stronglifts: Understanding e1RM](https://support.stronglifts.com/article/139-understanding-your-estimated-1-rep-max-e1rm)
- [StrengthLog app](https://www.strengthlog.com/app/)
- [StrengthLog help: records](https://help.strengthlog.com/?p=535)
- [MacroFactor Workouts](https://macrofactor.com/workouts/)
- [RP Hypertrophy App Store](https://apps.apple.com/us/app/rp-hypertrophy/id1555614554)
- [9to5Mac: Apple Fitness+ Gym Strength](https://9to5mac.com/2026/11/03/apple-announces-fitness-gym-strength-program-with-personalized-workout-plans/)
- [Strava Help: Muscle map (snippet)](https://support.strava.com/hc/en-us/articles/15401529-muscle-map-for-strength-activities)
- [Strength Level](https://strengthlevel.com/)
- [Strength Level: Bench press standards](https://strengthlevel.com/strength-standards/bench-press/kg)
- [Symmetric Strength](https://symmetricstrength.com/)
- [Cora Health: Reddit aggregator (low reliability)](https://www.corahealth.app/blog/best-workout-tracker-reddit)
- [Garmin forum: muscle map](https://forums.garmin.com/apps-software/mobile-apps-web/f/garmin-connect-web/398653/garmin-connect-almost-never-shows-muscle-map-or-strenght-activity-although)
- [liftTracker issue #29](https://github.com/GodOfPolenta/liftTracker/issues/29)

### Section 3: Science
- [Wikipedia: One-repetition maximum](https://en.wikipedia.org/wiki/One-repetition_maximum)
- [Reynolds et al. 2006 (Europe PMC)](https://www.ebi.ac.uk/europepmc/webservices/rest/search?query=TITLE:%22Prediction%20of%20one%20repetition%20maximum%20strength%20from%20multiple%20repetition%20maximum%20testing%22&resultType=core&format=json)
- [Mayhew et al. 2008 (Europe PMC)](https://www.ebi.ac.uk/europepmc/webservices/rest/search?query=TITLE:%22Prediction%20of%20one%20repetition%20maximum%20strength%20from%20multiple%20repetition%20maximum%20testing%22%20OR%20TITLE:%22accuracy%20of%20prediction%20equations%20for%20determining%20one%20repetition%20maximum%20bench%20press%22&resultType=core&format=json)
- [Eston & Evans 2009](https://pmc.ncbi.nlm.nih.gov/articles/PMC3761544)
- [Nuzzo et al. 2024 (Europe PMC)](https://www.ebi.ac.uk/europepmc/webservices/rest/search?query=(TITLE:%22maximal%20number%20of%20repetitions%22%20AND%20AUTH:%22Nuzzo%22)&resultType=core&format=json)
- [Marzagao 2026, arXiv (preprint)](https://arxiv.org/abs/2603.17495)
- [LIFTAG review of the Fitbod formula (competitor)](https://liftag.fit/journal/fitbod-1rm-formula)
- [Helms et al. 2016](https://pmc.ncbi.nlm.nih.gov/articles/PMC4961270/)
- [Halperin et al. 2022 (Europe PMC)](https://www.ebi.ac.uk/europepmc/webservices/rest/search?query=EXT_ID:34542869&resultType=core&format=json)
- [Zourdos et al. 2021 (Europe PMC)](https://www.ebi.ac.uk/europepmc/webservices/rest/search?query=EXT_ID:30747900&resultType=core&format=json)
- [RIR accuracy studies incl. Refalo 2024 (Europe PMC)](https://www.ebi.ac.uk/europepmc/webservices/rest/search?query=(TITLE:%22repetitions%20in%20reserve%22%20AND%20TITLE:%22accuracy%22)&resultType=core&format=json)
- [Fitness Volt: Tuchscherer chart (snippet)](https://fitnessvolt.com/rpe-training/guides/tuchscherer-chart-explained)
- [Greig et al. 2023](https://pmc.ncbi.nlm.nih.gov/articles/PMC10432349/)
- [Smartphone velocity apps validity (snippet)](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC11575817/)
- [Pelland et al. 2026 and Robinson et al. 2024 (Europe PMC)](https://www.ebi.ac.uk/europepmc/webservices/rest/search?query=DOI:10.1007/s40279-026-02432-5%20OR%20(TITLE:%22dose-response%22%20AND%20AUTH:%22Pelland%22)&resultType=core&format=json)
- [Pelland et al. on ResearchGate (snippet)](https://www.researchgate.net/publication/398333408_The_Resistance_Training_Dose_Response_Meta-Regressions_Exploring_the_Effects_of_Weekly_Volume_and_Frequency_on_Muscle_Hypertrophy_and_Strength_Gains_The_Resistance_Training_Dose_ResponseJ_C_Pelland_et)
- [Remmert, Pelland et al., SportRxiv (preprint, snippet)](https://sportrxiv.org/index.php/server/preprint/download/537/1148/1071)
- [Stronger By Science: More Training, More Gaining](https://www.strongerbyscience.com/volume/)
- [Schoenfeld et al. 2017 (Europe PMC)](https://www.ebi.ac.uk/europepmc/webservices/rest/search?query=TITLE:%22Dose-response%20relationship%20between%20weekly%20resistance%20training%20volume%20and%20increases%20in%20muscle%20mass%22&resultType=core&format=json)
- [Baz-Valle et al. 2022 (Europe PMC)](https://www.ebi.ac.uk/europepmc/webservices/rest/search?query=TITLE:%22effects%20of%20different%20resistance%20training%20volumes%20on%20muscle%20hypertrophy%22&resultType=core&format=json)
- [OpenPowerlifting: IPF GL coefficients](https://gitlab.com/openpowerlifting/opl-data/-/raw/main/crates/coefficients/src/goodlift.rs)
- [OpenPowerlifting: DOTS coefficients](https://gitlab.com/openpowerlifting/opl-data/-/raw/main/crates/coefficients/src/dots.rs)
- [Hrčak: allometric scaling](https://hrcak.srce.hr/file/43521)
- [Folland et al. 2008](https://pubmed.ncbi.nlm.nih.gov/18172672/)
- [van den Hoek et al. 2024 and Latella et al. 2024 (Europe PMC)](https://www.ebi.ac.uk/europepmc/webservices/rest/search?query=(AUTH:%22Latella%20C%22%20AND%20TITLE:%22powerlifting%22)&resultType=core&format=json)
- [Grgic et al. 2020](https://pmc.ncbi.nlm.nih.gov/articles/PMC7367986)

### Section 4: Progression and plateaus
- [StrongLifts: Failure](https://stronglifts.com/stronglifts-5x5/failure/)
- [Liftosaur GZCLP](https://www.liftosaur.com/programs/gzclp)
- [Liftosaur nSuns](https://www.liftosaur.com/programs/nsuns)
- [Liftoscript docs](https://www.liftosaur.com/doc/liftoscript)
- [Jim Wendler: 5/3/1 for a Beginner](https://www.jimwendler.com/blogs/jimwendler-com/101065094-5-3-1-for-a-beginner)
- [RippedBody: Progression](https://rippedbody.com/progression/)
- [Boostcamp: Auto Progression](https://www.boostcamp.app/features/auto-progression)
- [JTS help: JuggernautAI](https://help.jtsstrength.com/en/articles/3-how-juggernautai-is-individualized-to-you)
- [Larsen et al. 2021](https://pmc.ncbi.nlm.nih.gov/articles/PMC7810043)
- [Zhang et al. 2021](https://www.frontiersin.org/articles/10.3389/fphys.2021.651112/full)
- [Barbell Medicine: Strength Training Plateau](https://www.barbellmedicine.com/blog/strength-training-plateau/)
- [Ceddia, Bondell & Taylor 2025, arXiv (preprint)](https://arxiv.org/html/2505.20859v1)
- [ACWR critique (search summary)](https://pmc.ncbi.nlm.nih.gov/articles/PMC7534938)
- [Rogerson et al. 2024](https://pmc.ncbi.nlm.nih.gov/articles/PMC10948666)
- [Bell et al. 2023](https://pmc.ncbi.nlm.nih.gov/articles/PMC10511399/)

### Section 5: Engagement
- [Michie et al. 2009](https://doi.org/10.1037/a0016136)
- [Harkin et al. 2016](https://doi.org/10.1037/bul0000025)
- [Laranjo et al. 2021](https://doi.org/10.1136/bjsports-2020-102892)
- [Patel et al. 2021 (ENGAGE)](https://pmc.ncbi.nlm.nih.gov/articles/PMC8411363/)
- [Teixeira et al. 2012](https://doi.org/10.1186/1479-5868-9-78)
- [Deci, Koestner & Ryan 1999](https://doi.org/10.1037/0033-2909.125.6.627)
- [Mazeas et al. 2022](https://doi.org/10.2196/26779)
- [Nishi et al. 2024](https://doi.org/10.1016/j.eclinm.2024.102798)
- [Yu et al. 2025](https://doi.org/10.2196/64410)
- [Duolingo: Improving the streak (vendor)](https://blog.duolingo.com/improving-the-streak/)
- [Duolingo: Streak research (vendor)](https://blog.duolingo.com/duolingo-streak-research/)
- [Silverman & Barasch 2023 (CU Boulder summary)](https://www.colorado.edu/business/faculty-research/2023/04/19/or-track-how-broken-streaks-affect-consumer-decisions)
- [9to5Mac: watchOS 11 Pause Rings](https://9to5mac.com/2024/07/16/close-your-ringsbut-in-watchos-11-its-okay-if-you-dont/)
- [UCLA Anderson Review: Emergency reserves](https://anderson-review.ucla.edu/emergency-reserves/)
- [BPS Research Digest: How to form a habit (Lally et al.)](https://bps.org.uk/research-digest/how-form-habit)
- [Garmin Rumors: Strava Year in Sport (secondary, unverified)](https://garminrumors.com/strava-releases-2025-year-in-sport-trend-report/)
- [Mobbin: Streaks are about losing](https://mobbin.com/blog/streaks-are-about-losing-a-study-of-859-streak-designs)
- [WeLift App Store listing (search summary)](https://apps.apple.com/us/app/id6449750649)

### Section 6: UI
- [Datawrapper: Line charts](https://www.datawrapper.de/academy/what-to-consider-when-creating-line-charts)
- [Datawrapper: Why bar charts start at zero](https://www.datawrapper.de/academy/why-our-column-and-bar-charts-start-at-zero)
- [Datawrapper: Colorblindness part 2](https://www.datawrapper.de/blog/colorblindness-part2)
- [NN/g: Dashboards and preattentive attributes](https://www.nngroup.com/articles/dashboards-preattentive/)
- [Apple HIG: Charting data](https://developer.apple.com/design/human-interface-guidelines/charting-data)
- [Tufte: Sparkline theory and practice](https://www.edwardtufte.com/notebook/sparkline-theory-and-practice-edward-tufte/)
- [Apple Support: Fitness trends](https://support.apple.com/en-us/HT210343)
- [caniuse: navigator.vibrate](https://caniuse.com/mdn-api_navigator_vibrate)
- [WebKit bug 285120](https://bugs.webkit.org/show_bug.cgi?id=285120)
- [ios-haptics README (unverified claim)](https://unpkg.com/ios-haptics@3.1.1/README.md)
