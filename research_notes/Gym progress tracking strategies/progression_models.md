# Progression models, autoregulation, and plateau/fatigue detection in strength programming and lifting apps

Research date: 2026-12-10. Every bullet cites a page opened in this session unless it is marked "(search summary only)". Search summaries come from result snippets and were not opened, so trust them less. Pages that could not be opened (403, 404, bot wall) are listed under Gaps.

---

## 1. Progression models: exact rules (increments, failure handling, deloads)

### Takeaway
Most named programs reduce to a few state machines: (a) **linear progression (LP)**, which adds a fixed increment after a success, repeats the weight after a failure, and resets about 10% after N failures; (b) **staged LP**, which changes the set/rep scheme after a failure before resetting (GZCLP); (c) **double progression**, which adds reps inside a range and then adds load and resets the reps; (d) **percentage-of-training-max** waves with a per-cycle TM bump (5/3/1); (e) **AMRAP-tiered TM bumps** (nSuns, APRE/DAPRE); and (f) **RPE/RIR targets**, where the lifter picks the load and the load moves about 4% per rep missed from the target.

### Cited findings

**Linear progression: StrongLifts 5x5**
- A set fails if all 5 reps are not completed. Partial range of motion counts as a failed set, and so does stopping early. — [StrongLifts: Failure](https://stronglifts.com/stronglifts-5x5/failure/)
- After a failed 5x5, repeat the same weight next workout, for up to three workouts. If the lifter still fails after three tries, deload: "Reduce the weight by about 10% and work your way back up." Do not deload after a single failed workout. — [StrongLifts: Failure](https://stronglifts.com/stronglifts-5x5/failure/)
- The standard jump is 5 lb. Once reps start failing, microload in steps of 2.5 lb (1.25 lb per side) or less. Microloading is strongly recommended for bench and OHP and optional for squat and deadlift. — [StrongLifts: Failure](https://stronglifts.com/stronglifts-5x5/failure/)
- The 5x5 → 3x5 → 3x3 transitions were not documented on the failure page that was opened (see Gaps).

**Linear progression: Starting Strength / novice LP**
- Rippetoe's own reset numbers could not be confirmed from a primary page in this session. Secondary sources say only the stalled lift is reset while the others keep progressing — [Progressive Rehab & Strength](https://www.progressiverehabandstrength.com/articles/barbell-training-reset) (search summary only). They also say most lifters can reset 2–3 times per lift before LP runs out — [SetGraph](https://setgraph.app/articles/starting-strength-program-complete-beginner-guide) (search summary only, third party).
- RippedBody's LP variant adds about 10 lb per session on compounds and about 5 lb (or 2.5 lb) on other exercises. If a set felt very hard, load goes up every second session instead. Sets stop short of failure. — [RippedBody: Progression](https://rippedbody.com/progression/)

**Staged LP: GZCLP (as implemented in Liftosaur)**
- **T1** (main lift) has three stages: 5x3+ → 6x2+ → 10x1+. The last set is an AMRAP. If all reps are completed, add 5 lb (bench, OHP) or 10 lb (squat, deadlift). If not, keep the weight and move to the next stage. — [Liftosaur GZCLP](https://www.liftosaur.com/programs/gzclp)
- **T1 after failing stage 3:** the lifter either finds a new 5RM and restarts stage 1 from it, or drops the weight 10% and returns to stage 1. Liftosaur's code resets to `completedWeights[1] * 0.85` (85%) and re-estimates 1RM with `rpeMultiplier(5, 10)`. The page's FAQ instead says "reset to 90% of your current weight", so the page contradicts itself (85% vs 90%). — [Liftosaur GZCLP](https://www.liftosaur.com/programs/gzclp)
- **T2** stages are 3x10 → 3x8 → 3x6, with no AMRAP and the same increments as T1. After failing 3x6, go back to the last stage-1 weight plus 15 lb (`stage3increase`; 10 lb by default and 15 lb for squat/deadlift T2) and restart at stage 1. — [Liftosaur GZCLP](https://www.liftosaur.com/programs/gzclp)
- **T3** is 3x15+ with the last set AMRAP. When the AMRAP reaches 25 or more reps, add 5 lb. — [Liftosaur GZCLP](https://www.liftosaur.com/programs/gzclp)
- Starting loads: T1 starts at 85% of 5RM (about 75% of 1RM) and T3 at 60%. The T2 start is given as 35% in the text but 62% in the planner, another inconsistency on the page. — [Liftosaur GZCLP](https://www.liftosaur.com/programs/gzclp)

**Percentage-based: Wendler 5/3/1**
- The training max (TM) is a percentage of the true max. Wendler's beginner article says "taking 80-85% of your max and working up slowly". If any rep in the cycle misses his technique standards, "YOU DO NOT INCREASE YOUR TRAINING MAX". When unsure, set the TM "too light". — [Jim Wendler: 5/3/1 for a Beginner](https://www.jimwendler.com/blogs/jimwendler-com/101065094-5-3-1-for-a-beginner)
- The original books used a 90% TM. Wendler's later material uses 85% or 80%. — [jimwendler.com: The Training Max](https://jimwendler.com/blogs/jimwendler-com/tagged/do-i-need-a-training-max) (search summary only)
- Week percentages of TM: W1 65/75/85% x5/5/5+; W2 70/80/90% x3/3/3+; W3 75/85/95% x5/3/1+; deload 40/50/60%. The last set of each main week is an AMRAP. — [Lift Vault](https://liftvault.com/resources/531-training-max-definition-examples/) (search summary only, secondary)
- Per-cycle TM increments: +5 lb (2.5 kg) on upper-body lifts and +10 lb (5 kg) on lower-body lifts. One secondary source resets the TM by 10–15% (about 3–4 cycles back) when prescribed non-AMRAP reps are missed. — search summaries of [Lift.net](https://www.lift.net/workout-routines/wendler-5-3-1/) and [BarBend](https://barbend.com/5-3-1-program/) (secondary; the official book was not accessible)

**AMRAP-driven: nSuns (Liftosaur implementation)**
- TM = 90% of 1RM. Liftosaur converts the program to percentages of 1RM. T1 sets: 1x5 67%, 1x3 76%, 1x1+ 85%, 1x3 81%, 1x3 76%, 1x3 72%, 1x5 67%, 1x5 63%, 1x5+ 58% (1RM). The 1+ set at 85% of 1RM (95% of TM) drives progression. — [Liftosaur nSuns](https://www.liftosaur.com/programs/nsuns)
- Bump tiers, verbatim: "0-1 reps: No increase", "2-3 reps: Increase 1RM by 5 lbs", "4-5 reps: Increase 1RM by 10 lbs", "6+ reps: Increase 1RM by 15 lbs". T2 lifts add 5 lb (upper) or 10 lb (lower) per successful session. — [Liftosaur nSuns](https://www.liftosaur.com/programs/nsuns)
- Boostcamp applies the same tiers to the TM rather than the 1RM. — search summary of [Boostcamp nSuns](https://www.boostcamp.app/methodology/nsuns)

**AMRAP-driven: DAPRE / APRE**
- Knight's (1979) DAPRE adjusts the load by the reps achieved on the 4th set: fewer than 2 reps → −2.5 to 5 kg; 3–4 → same; 5–6 → +2.5 to 5 kg; 7–10 → +5 to 7 kg; 11 or more → +5 to 10 kg. APRE (Siff 2000; Mann et al. 2010) works the same way: the last set goes to failure and its rep count sets the next session's load. — [Larsen et al. 2021, PeerJ (PMC7810043)](https://pmc.ncbi.nlm.nih.gov/articles/PMC7810043)
- A percentage version of APRE from Stronger By Science: plus-set reps of 9–10 → +3.5% of 1RM; 7–8 → +2%; 5–6 → +1%. — [Stronger By Science: Weekly load progression](https://strongerbyscience.com/weekly-load-progression/)
- In APRE, the load for set 4 rises if set-3 reps beat the target and falls otherwise. — [Zhang et al. 2021, Front Physiol](https://www.frontiersin.org/articles/10.3389/fphys.2021.651112/full)

**Double progression**
- Hold the weight until every working set reaches the top of the rep range. Then add load and restart at the bottom of the range (e.g. 3 x 8–12). — [Alpha Progression glossary](https://alphaprogression.com/en/glossary/double-progression) (search summary only); same rule in Liftosaur `dp(weight, minReps, maxReps)` — [Liftoscript docs](https://www.liftosaur.com/doc/liftoscript)
- **Autoregulated double progression** (RippedBody): stop set 1 at the upper RIR bound. If set 1 lands outside the rep range, change the load by **about 4% per rep outside the range**. Raise the load next session once set 1 hits the top of the range at the upper RIR bound. Judge progress by trends across weeks, not single sessions. — [RippedBody: Progression](https://rippedbody.com/progression/)

**Triple progression**
- Add reps, then sets, then weight (the example starts at a 4 x 10 goal). Usage is inconsistent between sources. — search summary of [Muscle & Strength: Triple Progression](https://www.muscleandstrength.com/node/958) (not opened)

**Wave / undulating periodisation**
- Daily undulating periodisation (DUP) trains hypertrophy, strength and power in the same week. In flexible nonlinear periodisation (Kraemer & Fleck 2007), the athlete picks the day's stimulus from readiness, for example on a 0–10 scale (McNamara & Stearne). Evidence for the flexible version is inconsistent. — [Larsen et al. 2021 (PMC7810043)](https://pmc.ncbi.nlm.nih.gov/articles/PMC7810043)
- Alpha Progression's example wave is a 5-week cycle. Weeks 1–4 hold reps at 8 and add 5 lb per week while RIR falls from about 3–4 to 0 (beginners start at 4 RIR and keep at least 1). Week 5 is a deload at the week-1 weight, 5 reps and about 6 RIR. The next cycle restarts at 3 RIR with more load. — [Alpha Progression blog](https://alphaprogression.com/en/blog/weight-progression-muscle-and-strength-gain)

**RPE/RIR autoregulation**
- The RIR-based RPE scale: RPE 10 = 0 RIR (failure), 9 = 1 RIR, 8 = 2 RIR, and so on. RPE 5–6 is grouped as 4–6 RIR. Example prescriptions are "3 x 10 at RPE 8–9", or a percentage plus an RIR cap (e.g. 3x3 at 90% with 0–1 RIR, adjusting load if the cap is breached). Roughly 83% of 1RM ≈ 6RM, so 6@0 RIR ≈ 5@1 ≈ 4@2 ≈ 3@3 RIR in load. — [Helms, Cronin, Storey, Zourdos 2016, SCJ (PMC4961270)](https://pmc.ncbi.nlm.nih.gov/articles/PMC4961270/)
- Accuracy: at 1RM, experienced squatters rated 9.80 ± 0.18 versus 8.96 ± 0.43 for novices. The SD of RIR ratings grows further from failure (0.32 at 100% 1RM up to 1.18 at 60%). Novices should log RIR without driving load from it until they have shown accuracy. — [Helms et al. 2016 (PMC4961270)](https://pmc.ncbi.nlm.nih.gov/articles/PMC4961270/)
- RPE-stop back-off sets (Helms et al. 2018b): back-off sets at −6%, −4% or −2% of load, ending when back-off RPE ≥ top-set RPE. The 6% drop produced more volume. Velocity variant: ±5% load when mean velocity is ±0.06 m/s off target. A velocity-loss cutoff of 10–30% is favoured for maximal strength. — [Larsen et al. 2021 (PMC7810043)](https://pmc.ncbi.nlm.nih.gov/articles/PMC7810043)
- RPE-target block example: add 5 kg when the average RPE falls below target (5–6 vs a 7–8 target). Hold the load when RPE is above target. — [SBS: Weekly load progression](https://strongerbyscience.com/weekly-load-progression/)
- Evidence: in a review of 14 studies and 356 participants, all autoregulation protocols increased 1RM. RIR-based RPE showed small benefits over percentage-based training, but the evidence is limited and mostly in men. — [Larsen et al. 2021 (PMC7810043)](https://pmc.ncbi.nlm.nih.gov/articles/PMC7810043). A meta-analysis of autoregulation versus fixed loading in athletes found ES = 0.64 (95% CI 0.43–0.85), with APRE ES 0.78, RPE 0.17 (ns) and VBT 0.43 (ns). Its text contradicts itself on the duration subgroup. — [Zhang et al. 2021](https://www.frontiersin.org/articles/10.3389/fphys.2021.651112/full). Hickmott et al. 2022 found RIR-RPE and VBT load autoregulation produced similar strength gains. A velocity loss of ≤25% was better for 1RM and >25% better for hypertrophy. — [Hickmott 2022 (PMC8762534)](https://pmc.ncbi.nlm.nih.gov/articles/PMC8762534) (search summary only)

### Inferences
- Most of these models fit one generic per-exercise state machine: `{weight, stage/setVariation, successStreak, failStreak, customState}`, updated after each session from `completedReps vs targetReps` (plus optional AMRAP reps and RPE). Liftosaur's `lp/dp/sum/custom` primitives (section 2) show that a small rule vocabulary covers StrongLifts, GZCLP, nSuns and double progression.
- The reset percentage (85% / 90% / "about 10%") differs between sources even for the same program. An implementation should make it a parameter rather than hard-code it.

### Gaps
- No primary 5/3/1 text with exact percentages, TM increments, or the "5's PRO", 7th-week deload and TM-test protocols from *Forever*. The books are paywalled, and the T-Nation URL tried returned an unrelated page. The figures above are secondary.
- Starting Strength's exact reset rule (Rippetoe's book or articles) was not opened. StrongLifts' 5x5 → 3x5 → 3x3 rule was not on the failure page.
- The GZCLP primary source (Cody LeFever's blog / r/Fitness wiki) could not be fetched (reddit blocked). The Liftosaur page was used instead and contradicts itself on the T1 reset percentage.
- The RPE → %1RM chart (Tuchscherer / RTS) was not retrieved as a table. The e1RM formulas (Epley, Brzycki) were not verified from a source this session.

---

## 2. How apps implement automatic progression and next-load suggestions

### Takeaway
Public documentation ranges from full specifications (Liftosaur's open-source scripting, Boostcamp's documented auto-progression rules) to "black box plus questionnaire" (Juggernaut AI, RP Hypertrophy, Fitbod, Dr. Muscle). Hevy and Strong-style loggers mainly show **previous values** and leave progression to the user, although Hevy has added a separate "Hevy Trainer" with auto-adjusted weights.

### Cited findings

**Liftosaur (open source; Liftoscript)**
- `lp(weightIncrease, increaseAttempts, currentIncreaseAttempt, weightDecrease, decreaseAttempts, currentDecreaseAttempt)`. Example: `lp(5lb, 2, 1, 10lb, 3)`, meaning add 5 lb after 2 successes and subtract 10 lb after 3 failures. Percent increments are allowed (`lp(5%)`). — [Liftoscript docs](https://www.liftosaur.com/doc/liftoscript)
- `dp(weightIncrease, minReps, maxReps)`, e.g. `dp(5lb, 8, 12)`. `sum(repsThreshold, weightIncrease)` adds weight when total reps across sets exceed the threshold, e.g. `sum(30, 5lb)` on `3x10+`. — [Liftoscript docs](https://www.liftosaur.com/doc/liftoscript)
- `custom(state…) {~ … ~}` takes persistent `state.*` variables. Read-only built-ins include `completedReps`, `completedWeights`, `reps`, `weights`, `RPE`, `completedRPE`, `rm1`, `day`, `week`, `setVariationIndex` and `numberOfSets`. Writable targets include `weights[week:day:setvariation:set]`. Functions include `calculate1RM`, `rpeMultiplier`, `roundWeight` and `calculateTrainingMax`. A `+` suffix on a state variable prompts the user after the last set. Tagged exercises can change each other's state. — [Liftoscript docs](https://www.liftosaur.com/doc/liftoscript)
- Built-in programs are written in the same language. The GZCLP and nSuns code is quoted on their program pages, e.g. nSuns: `if (completedReps[3] > 5) { rm1 += 15lb } else if (completedReps[3] >= 4) { rm1 += 10lb } else if (completedReps[3] >= 2) { rm1 += 5lb }`. — [Liftosaur nSuns](https://www.liftosaur.com/programs/nsuns), [Liftosaur GZCLP](https://www.liftosaur.com/programs/gzclp)

**Boostcamp (auto progression, fully specified on its feature page)**
- Inputs are logged weight and reps per set, the rep target or range, and optional RPE. — [Boostcamp Auto Progression](https://www.boostcamp.app/features/auto-progression)
- Rules:
  - Every working set hits its target (or the top of the range): +1 step, reps reset to the bottom.
  - Double progression: the weakest set sets the next rep target.
  - Logged RPE above prescription: hold. A blank RPE never holds.
  - Some sets miss: hold.
  - No set reaches the bottom of the range: estimate a 1RM, suggest a weight for the target reps, and round down to the step. — [Boostcamp Auto Progression](https://www.boostcamp.app/features/auto-progression)
- Settings: cadence is weekly (default) or every session. Step size defaults to 2x the smallest plate (1–25 lb / 0.5–15 kg). The feature skips %1RM-computed sets, bodyweight, timed and AMRAP targets. — [Boostcamp Auto Progression](https://www.boostcamp.app/features/auto-progression)
- Worked example: 3x8–12 @135 lb with a 5 lb step. At 12/12/12 the weight goes to 140 lb x 8. An RPE 9 at 140 holds. A 7/6/6 → suggests 135 x 8. — [Boostcamp Auto Progression](https://www.boostcamp.app/features/auto-progression)

**Juggernaut AI**
- Setup collects demographics, experience, strength, sticking points and lifestyle, and adjusts MEV/MRV from gender, height and bodyweight. — [JTS help: How JuggernautAI is individualized](https://help.jtsstrength.com/en/articles/3-how-juggernautai-is-individualized-to-you)
- A pre-session readiness questionnaire (sleep, mood, energy, soreness) changes that day's volume or weight. The lifter logs top-set and back-off RPE, and the remaining sets adjust. A readiness score is kept as a running weighted average. Week-end and block-end check-ins drive larger changes. — [JTS help](https://help.jtsstrength.com/en/articles/3-how-juggernautai-is-individualized-to-you)
- No thresholds or formulas are published. — same page

**RP Hypertrophy (Renaissance Periodization)**
- The app adjusts the plan "week-by-week" from user-reported pump, soreness and workload. — [App Store listing](https://apps.apple.com/us/app/rp-hypertrophy/id1555614554) (search summary only)
- RP's published method (Israetel et al.): start mesocycles at MEV and add sets based on feedback rather than a fixed schedule ("Autoregulated set additions and subtractions... are superior to pre-planned increases"). The rules:
  - Performance stable or improving: add volume. Performance declining: add none, consider cutting.
  - Still sore at the next session: volume is too high. Healed just in time: hold. Healed days early: adding is an option.
  - Mediocre pump or weakness: add sets. Extreme pump or weakness: do not add.
  - Recovery failure: cut back to near MEV.
  - RIR targets drop "every week or two", roughly 4 → 0 across a meso. Deload once MRV is exceeded.
  - Examples: 2 sets with no soreness or pump → 4 sets next time. Advanced lifters may add only about 2–3 sets per muscle per session over a 4-week accumulation. — [RP: In Defense of Set Increases](https://rpstrength.com/blogs/articles/in-defense-of-set-increases-within-the-hypertrophy-mesocycle)

**Fitbod** (all help and blog pages returned 403; search summaries only)
- Each muscle group gets a recovery percentage from 0–100%, based on how much it was trained (sets, reps, load across all exercises for that muscle, including cardio and connected apps). Muscles count as fully recovered after about 6 days (other Fitbod pages say up to 7). Users can override the percentage. — [Fitbod help: Muscle Recovery](https://help.fitbod.me/hc/en-us/articles/360006269014-Muscle-Recovery) (search summary only)
- No formula has been published.

**Alpha Progression**
- Recommendations follow double progression and use training history plus the sets already logged that session. If the next plate step is too large, the app adds reps instead or mixes weight and reps. Recommendations respect the gym's real increments. RIR is optional and not required by the algorithm. — search summaries of [alphaprogression.com](https://alphaprogression.com/en) and [Alpha Progression glossary](https://alphaprogression.com/en/glossary/progression)
- Its published periodisation model is the 5-week RIR wave in section 1. — [Alpha Progression blog](https://alphaprogression.com/en/blog/weight-progression-muscle-and-strength-gain)

**Dr. Muscle**
- Reps are chosen from goals and history, and weights are computed from the chosen reps. Example: a 2–3% predicted increase after a 3% gain. If increments cannot hit the target, another weight/rep combination is chosen. The app varies reps per workout (DUP) and offers rest-pause sets. Sets can rise to 6 work sets. When it detects a need to recover, it cuts sets by 50% per exercise and suggests a deload when strength goes down. — [Dr. Muscle: progressive overload app](https://dr-muscle.com/progressive-overload-app-gain-muscle-strength/)
- Other Dr. Muscle pages describe a 10% 1RM cut. The exact rule is inconsistent across their marketing pages. — search summary of [dr-muscle.com](https://dr-muscle.com/what-makes-dr-muscle-different/)

**Hevy / Strong (logger pattern)**
- Hevy's PREVIOUS column shows the last logged values. A setting chooses "Any workout" or "Same Routine" as the source, at Profile > Settings > Workout > Previous Workout Values. Changing it does not change the weight and reps inputs. A separate "Hevy Trainer" builds programs with "automatically adjust[ed] working weights". — [Hevy help: Previous Workout Values](https://help.hevyapp.com/hc/en-us/articles/36011896355479-How-to-Use-Previous-Workout-Values-to-Improve-Performance-in-Hevy) (search summary only)

### Inferences
- For an offline-first, deterministic client (like Lift Log), Boostcamp's documented rule set and Liftosaur's primitives are the most implementable references. Both are rules over logged sets, with plate-step rounding and an e1RM-based fallback after a miss.
- The "black box" apps (Juggernaut, RP, Fitbod) share a pattern: subjective check-ins (readiness, soreness, pump) feed adjustments to volume first and load second.

### Gaps
- Fitbod's algorithm pages (fitbod.me/blog/fitbod-algorithm and the help centre) returned 403. Strong's behaviour was not researched. RP Hypertrophy's in-app decision table and Juggernaut AI's numeric thresholds are not public.

---

## 3. Plateau and stall detection

### Takeaway
No standard quantitative definition exists. Practitioners use "no progress in weight or reps on key lifts for about 3+ weeks", ideally measured as e1RM so different rep/RPE sets can be compared. Noise thresholds should come from 1RM test-retest variability (median CV about 4.2%). Apps that publish rules use session-level triggers: N consecutive failures (StrongLifts: 3), a missed final stage (GZCLP), or a strength drop (Dr. Muscle).

### Cited findings
- Barbell Medicine defines a plateau as "a period where measurable progress in strength no longer occurs despite continued training". Short-term dips from fatigue, sleep or stress "do not necessarily indicate a true plateau". The proposed interventions are qualitative: adjust volume or intensity, let fatigue dissipate, change exercises, improve technique, fix recovery. — [Barbell Medicine: Strength Training Plateau](https://www.barbellmedicine.com/blog/strength-training-plateau/)
- Barbell Medicine also says a trend needs "at least three weeks, sometimes longer", that e1RM is needed to compare sets at different reps and RPEs, and that e1RM carries estimation error. Legion uses "same weight and reps for at least three weeks". — search summaries of [Barbell Medicine](https://www.barbellmedicine.com/?p=159179) and [Legion](https://legionathletics.com/weightlifting-plateau) (secondary; the 3-week figure is a practitioner convention)
- In a review of 40 studies, the average time to the first detectable 1RM increase was 4.3 weeks (range 1–12). — Barbell Medicine citation via search summary ([barbellmedicine.com](https://www.barbellmedicine.com/blog/novice-intermediate-advanced-strength-training/)), not opened
- Expected progress by training status (RippedBody):
  - Novice: adds load or reps most sessions.
  - Intermediate: adds reps at 10–20 reps week to week, or load at low reps month to month.
  - Advanced: 1–2 reps a month at 10–20 reps.
  Check for RIR drift (1 RIR becoming 3–5 RIR) before declaring a plateau. — [RippedBody: Progression](https://rippedbody.com/progression/)
- SBS: consistently missed reps mean progression is too fast, so taper and restart the block. RPE below target supports bigger jumps. Expect flat weeks and do not force progression. — [SBS: Weekly load progression](https://strongerbyscience.com/weekly-load-progression/)
- Measurement noise: in a systematic review of 32 studies of 1RM test-retest reliability, ICCs ran 0.64–0.99 (median 0.97) and CVs 0.5–12.1% (median CV 4.2%). Reliability was high regardless of experience, exercise or sex. — [Grgic et al. 2020, Sports Med Open (PMC7367986)](https://pmc.ncbi.nlm.nih.gov/articles/PMC7367986) (search summary only)
- The smallest worthwhile change is often computed as 0.2 x the between-subject SD. A change counts as practically meaningful only if it exceeds the test noise. — search summary of [PeerJ 14370](https://peerj.com/articles/14370.pdf)
- Session-level stall rules in programs:
  - StrongLifts: 3 failed workouts at one weight → −10%. — [StrongLifts](https://stronglifts.com/stronglifts-5x5/failure/)
  - GZCLP: failing the last stage → reset to 85–90% or a new 5RM. — [Liftosaur GZCLP](https://www.liftosaur.com/programs/gzclp)
  - nSuns: 0–1 reps on the 1+ set → no TM increase. — [Liftosaur nSuns](https://www.liftosaur.com/programs/nsuns)
  - Liftosaur `lp(..., decrease, decreaseAttempts)`: generic N-failure decrement. — [Liftoscript](https://www.liftosaur.com/doc/liftoscript)
  - Dr. Muscle: a strength (1RM) decline triggers a deload suggestion. — [Dr. Muscle](https://dr-muscle.com/progressive-overload-app-gain-muscle-strength/)

### Inferences
These are proposals derived from the cited findings, not published algorithms.
- A noise-aware stall detector could compute session e1RM per exercise, take a rolling best or moving average over about 3–4 weeks, and flag a stall when the regression slope over about 4–6 weeks is ≤0 **and** the best e1RM in the window does not exceed the previous window's best by more than about 2–4%. The 2–4% band comes from the median 1RM CV of about 4%. e1RM from submaximal sets is noisier than a tested 1RM, so wider bands or longer windows suit e1RM.
- Suggested interventions, in rough order of cost:
  1. Check RIR drift and recovery (sleep, stress) — RippedBody, Barbell Medicine.
  2. Hold the load or microload — StrongLifts.
  3. Change stage or rep scheme — GZCLP.
  4. Reset or deload by 10–15% — StrongLifts, 5/3/1 secondary sources.
  5. Swap the variation or change the rep range — Barbell Medicine (qualitative).

### Gaps
- No peer-reviewed or app-published algorithm was found that uses regression slopes or moving averages for stall detection. Those approaches are inferred here.
- Squat- and bench-specific minimal detectable change values were not retrieved, and the Grgic 2020 review was not opened directly.

---

## 4. Fatigue, readiness and recovery modelling

### Takeaway
The Banister fitness-fatigue model is the theoretical root of most load-tracking tools, but it is poorly validated for lifting: fits exist (e.g. weightlifters), but predictive validity was not tested and the model is not a practical predictive tool. ACWR has been heavily criticised as a statistical artefact without causal support. Session-RPE x duration is a validated general internal-load measure, with thinner evidence for resistance training. Per-muscle recovery percentages (Fitbod) are proprietary heuristics.

### Cited findings
- Banister model (discrete form): P(n) = P0 + Σ w(i)[k1·e^(−(n−i)/τ1) − k2·e^(−(n−i)/τ2)], where w(i) is the daily training impulse. Example fitted means from a 14-week cycle-ergometer study: P0 = 104.8, k1 = 0.048, k2 = 0.117, τ1 = 38 days, τ2 = 1.9 days. Limitations: it is not yet "a practical predictive tool"; it is linear (all training equally effective regardless of history); and daily impulses miss shorter-timescale effects. — [Ceddia, Bondell, Taylor 2025, arXiv:2505.20859](https://arxiv.org/html/2505.20859v1)
- Gains require the fatigue time constant to be shorter than the fitness one (τ2 < τ1). Busso et al. fitted Banister variants to Olympic weightlifters, but "the predictive ability of the model was not tested". Known limitations are the linearity, independence and deterministic assumptions, plus the need for modality-specific load weightings (hypertrophy, strength, power). — search summaries of reviews ([Springer s12283-020-00337-8](https://link.springer.com/article/10.1007/s12283-020-00337-8)); not opened
- In simulation, prediction error rose with measurement error and with sparse testing. Measurements with CV above about 4% give unsatisfactory predictions. — [Stephens Hemingway, RGU repository](https://rgu-repository.worktribe.com/output/682069) (search summary only)
- Daily performance = fitness − fatigue + "readiness" (random daily variation from sleep, nutrition, illness). This is the rationale for autoregulation. — [Larsen et al. 2021 (PMC7810043)](https://pmc.ncbi.nlm.nih.gov/articles/PMC7810043)
- ACWR criticism (Impellizzeri et al. 2020, IJSPP 15:907–913, and later papers):
  - Manipulating ACWR assumes a causal effect that no study has properly estimated.
  - The ratio fails to normalise and creates statistical artefacts and noise.
  - The Banister model was oversimplified into a ratio with arbitrary decays.
  - A 2021 paper, "Time to Dismiss ACWR and Its Underlying Theory", argues the theory is disproven.
  — search summaries of [PMC7534938](https://pmc.ncbi.nlm.nih.gov/articles/PMC7534938) and [Frontiers editorial PMC8138569](https://pmc.ncbi.nlm.nih.gov/articles/PMC8138569) (not opened)
- Session-RPE load = RPE x duration (min), in arbitrary units (e.g. 87 min x 4 = 348 AU). A 2001–2016 review supports its validity and reliability across sports. A 2014 JSCR criterion-validity study found poor reliability for RPE- and HR-based methods. — search summary of [Haddad et al. 2017, Front Neurosci (PMC5673663)](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC5673663/) (not opened); evidence specific to resistance training is thin
- Fitbod models per-muscle recovery as 0–100%, with full recovery after about 6–7 days. — [Fitbod help](https://help.fitbod.me/hc/en-us/articles/360006269014-Muscle-Recovery) (search summary only)
- Juggernaut AI keeps a running weighted readiness average from session check-ins (sleep, mood, energy, soreness). — [JTS help](https://help.jtsstrength.com/en/articles/3-how-juggernautai-is-individualized-to-you)

### Inferences
- For a lifting log, the defensible outputs are descriptive: weekly hard sets per muscle, tonnage, session-RPE load, and e1RM trend. Banister-style "readiness scores" and ACWR "risk zones" have weak support in lifting and should not be presented as predictive.
- An exponentially weighted per-muscle "fatigue" from recent sets (a Fitbod-style recovery %) is a heuristic UI device, not a validated physiological model.

### Gaps
- No Banister time constants fitted specifically to strength (1RM) outcomes in lifters were retrieved. The Impellizzeri papers and the session-RPE review were not opened directly.

---

## 5. Deload practice: evidence and common rules

### Takeaway
Athletes deload about every 5–6 weeks for about a week, mostly pre-planned. The usual method is to cut sets and proximity to failure, while load is often reduced too. Expert consensus rejects any fixed interval: frequency should follow the athlete's response. Experts agree on cutting sets, reps and days and on reducing proximity to failure, while keeping the same exercises.

### Cited findings
- **Rogerson, Nolan, Androulakis Korakakis, Immonen, Wolf, Bell 2024** (Sports Med Open 10:26; n = 246 competitive strength and physique athletes):
  - Deloads happen every 5.6 ± 2.3 weeks (range 1–12) and last 6.4 ± 1.7 days (range 1–14).
  - Weekly sets drop for 78.9% of athletes. Reps per set drop for 52.8%. Sessions per week are unchanged for 63.0%.
  - Multi-joint load drops for 83.7% and single-joint load for 60.2%. Effort drops for 84.9% (multi-joint) and 61.8% (single-joint).
  - Timing: 47.2% pre-plan only, 39.4% combine planned and reactive, 13.4% are reactive only.
  - Reasons: reduce fatigue 92.3%, prepare for a training change 64.6%, improve performance 59.8%.
  - Triggers: the program says so 65.4%, feeling "beat up" 62.6%, performance stalls or drops 54.1%.
  — [Rogerson et al. 2024 (PMC10948666)](https://pmc.ncbi.nlm.nih.gov/articles/PMC10948666)
- **Bell et al. 2023 Delphi** (Sports Med Open 9:87; 21 coaches in round 3, ≥70% consensus threshold):
  - Definition: "a period of reduced training stress designed to mitigate physiological and psychological fatigue, promote recovery, and enhance preparedness for subsequent training".
  - Timing: no fixed interval; frequency should depend on athlete response (100%). Deloads can be pre-planned, autoregulatory or both (100%). An athlete can deload when physically and mentally fatigued, regardless of mesocycle week (100%).
  - How: cut sets (100%), reps (100%) and training days (100%). Reduce proximity to failure (100%). Keep the same exercises (100%). Intensity may stay the same while volume drops (95.2%).
  - No consensus on a specific duration. The "every 4–6 / 4–8 weeks" figures come from the background literature, not the panel.
  — [Bell et al. 2023 (PMC10511399)](https://pmc.ncbi.nlm.nih.gov/articles/PMC10511399/)
- Bell et al. 2022 (Frontiers in Sports and Active Living) ran qualitative interviews with 18 strength and physique coaches. Themes were definitions, rationale and application. — search summary of [Frontiers fspor.2022.1073223](https://www.frontiersin.org/journals/sports-and-active-living/articles/10.3389/fspor.2022.1073223/epub)
- **Practitioner rules:**
  - RippedBody (reactive deload): answer five weekly yes/no questions — dreading the gym, worse sleep, loads or reps flat or falling, more stress, more aches. With 2 or more "yes", deload. A standard deload cuts sets 30–50% and keeps load, RIR and frequency, lasting about 1 week. A taper is different: it cuts volume 50–80%. A targeted deload reduces only the affected region. — [RippedBody](https://rippedbody.com/progression/)
  - Alpha Progression: a planned deload every 5th week, at week-1 load, 5 reps and about 6 RIR. — [Alpha Progression blog](https://alphaprogression.com/en/blog/weight-progression-muscle-and-strength-gain)
  - 5/3/1: the deload week is 40/50/60% of TM. — Lift Vault (search summary only)
  - Dr. Muscle: −50% sets per exercise, triggered by a strength decline. — [Dr. Muscle](https://dr-muscle.com/progressive-overload-app-gain-muscle-strength/)
  - RP: deload when MRV is exceeded, at the end of accumulation (about 4 weeks in their example). — [RP](https://rpstrength.com/blogs/articles/in-defense-of-set-increases-within-the-hypertrophy-mesocycle)
  - StrongLifts: a ~10% load reset after 3 failures. This is a "reset" rather than a fatigue deload. — [StrongLifts](https://stronglifts.com/stronglifts-5x5/failure/)

### Inferences
- A sensible default for an app: offer a planned deload every 4–6 weeks, plus a reactive prompt when stall or fatigue signals fire (e1RM flat or declining over about 3 weeks, repeated misses, or 2 or more yes answers on a short wellness checklist). Default the deload to about 30–50% fewer sets and higher RIR (≥3–4), with load unchanged or modestly reduced, and keep the same exercises.
- "Reset" (lowering the working weight after repeated failure, as in LP programs) and "deload" (a temporary drop in fatigue, after which the prior load resumes) are different operations and should be modelled separately.

### Gaps
- There is no experimental evidence on optimal deload frequency or duration for strength outcomes. The sources above are surveys, consensus and practitioner rules. The Bell 2024 "practical approach" paper (SHU repository) was blocked by a bot wall.
