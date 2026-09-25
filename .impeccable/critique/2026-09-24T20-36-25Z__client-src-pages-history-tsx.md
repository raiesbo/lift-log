---
target: history page with all the graphs and content
total_score: 25
max_score: 40
na_heuristics: 
p0_count: 0
p1_count: 3
target_identity: "file:/Users/raiesbo/Projects/lift-log/client/src/pages/History.tsx"
target_fingerprint: "sha256:e04d14f16cb36b5d7940af01fd47aa0e6aca94ec79e28de367db34a9bab54ae1"
target_path: /Users/raiesbo/Projects/lift-log/client/src/pages/History.tsx
timestamp: 2026-09-24T20-36-25Z
slug: client-src-pages-history-tsx
---
⚠️ DEGRADED: single-context (sub-agents not spawned: this session's plan reserves them for explicit user requests)

## Design Health Score (Operate)

| # | Heuristic | Score | Key Issue |
|---|-----------|-------|-----------|
| 1 | Visibility of System Status | 3 | Read failures and empty states are distinct; chart ranges are never stated |
| 2 | Match System / Real World | 2 | Weeks you skipped vanish from Volume/Frequency; unitless volume axis; unexplained e1RM and heat colours |
| 3 | User Control and Freedom | 3 | Month paging, picker, board→chart; a bodyweight × deletes with no undo |
| 4 | Consistency and Standards | 2 | History picker in condensed caps (Log's is regular); Bodyweight has no head strip; different time windows on each panel |
| 5 | Error Prevention | 3 | Future days can't be opened; weigh-in validated |
| 6 | Recognition Rather Than Recall | 2 | No heat key; comparing volume vs frequency means holding one chart in mind while reading another |
| 7 | Flexibility and Efficiency | 3 | Record board → chart, calendar → day, 4/12-week window |
| 8 | Aesthetic and Minimalist Design | 2 | 8 panels, 4 equal-weight charts, ~4 phone screens, Frequency restates the calendar |
| 9 | Error Recovery | 3 | Plain read-failure copy, field errors beside their field |
| 10 | Help and Documentation | 2 | One intro line; nothing explains e1RM, heat levels or chart ranges |
| **Total** | | **25/40** | **Acceptable** |

## Priority issues
1. [P1] Volume and Frequency skip untrained weeks. `bucketActivityByPeriod` returns only weeks with activity, and both charts use a category axis, so a two-week break is invisible and Frequency never shows a zero. Fix: zero-fill every week from first to current, and use a time axis. → harden
2. [P1] The Max weight chart starts at 0. Bench going from 80 to 92.5kg (+16%) looks like a flat line in the top third of the plot. Bodyweight already fits its domain; Progress should too. → polish
3. [P1] Two visible consistency breaks. (a) The `.trend-exercise-select` label's condensed/700/uppercase styling is inherited by the select and every option: in Chromium the open picker lists all 83 exercises in caps, and the closed select uses the signage voice. (b) In BodyweightLog, `<LiveAnnouncer>` comes before the h2, so `.placard > h2:first-child` never matches and "Bodyweight" renders as plain sans with no strip and no gap. → polish
4. [P2] No lead, too long. 8 panels, 4 charts at the same 160–180px height, ~3,560 CSS px on a phone (4.2 screens). The board sits 2.5 screens down. Frequency restates the calendar. On desktop, column 1 ends ~1,000px above column 2. → distill + layout
5. [P2] Calendar heat is scaled to the month's heaviest day and has no key. In a steady block almost every day reaches level 4, so the colour only says "trained", and months can't be compared. → clarify/harden

## Minor
- Bodyweight y-axis prints "83" twice
- Volume y-axis has no unit (the tooltip has one)
- The monotone spline on weekly totals suggests continuity between separate weeks
- Bodyweight: the chart is separated from its summary figures by the form
- Chart ranges silently follow the calendar's loaded range: paging back months widens Volume and Frequency
- Record board and Max weight summary repeat the same two figures one after the other

## Detector
- CLI: 0 findings across 6 files.
- Browser (headless, injected): 20 findings. 19 × all-caps-body, all on `<option>` elements from one CSS inheritance (true positive, one root cause). 1 × first-viewport-column-overflow (a true positive on desktop column balance; the phone stacks by design).
