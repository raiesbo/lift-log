---
target: history page
total_score: 30
max_score: 40
na_heuristics: 
p0_count: 0
p1_count: 0
target_identity: "file:/Users/raiesbo/Projects/lift-log/client/src/pages/History.tsx"
target_fingerprint: "sha256:7f865c1c20bec1c3cfa660c5e319b81af047e51a3e5a1e97416c2bac0247a67e"
target_path: /Users/raiesbo/Projects/lift-log/client/src/pages/History.tsx
timestamp: 2026-09-26T15-52-45Z
slug: client-src-pages-history-tsx
---
⚠️ DEGRADED: single-context (sub-agents reserved for explicit requests)

## Design Health Score (Operate): 30/40, Good

| # | Heuristic | Score | Key Issue |
|---|---|---|---|
| 1 | Visibility of System Status | 3 | The board-to-chart jump leaves no mark on the board of what the chart is showing |
| 2 | Match System / Real World | 3 | "12 WKS" means 84 rolling days in Muscle split and 12 Monday-weeks in the charts |
| 3 | User Control and Freedom | 3 | A weigh-in × has no undo |
| 4 | Consistency and Standards | 3 | Two window switches with different option sets and defaults |
| 5 | Error Prevention | 3 | — |
| 6 | Recognition Rather Than Recall | 3 | The Volume key is a sentence, the Max weight key is a legend |
| 7 | Flexibility and Efficiency | 3 | — |
| 8 | Aesthetic and Minimalist Design | 3 | Phone page ~3,380px; Max weight reached at ~2.9 screens |
| 9 | Error Recovery | 3 | — |
| 10 | Help and Documentation | 3 | e1RM defined; heat explained, including the first-week note |

## Priority issues
1. [P2] Two time windows that don't agree: Muscle split 4 WKS/12 WKS (28/84 rolling days, default 4) sits above Max weight 12 WKS/ALL (Monday weeks, default 12) and a fixed 12-week Volume chart. → harden/shape
2. [P2] Phone depth: 6 panels over ~3,380px; the Records board starts ~1.9 screens down and Max weight ~2.9. Muscle split (~500px) sits between the calendar and the answers. → distill/layout
3. [P3] Board → chart is one-way: the chevron reads as "open a page", and nothing marks the row being charted. → polish
4. [P3] Three small-print explanations (heat key, e1RM definition, Volume sentence) with two different key styles. → clarify
5. [P3] At 320px the heat key splits: "Heavier than your usual day" wraps below the swatches, away from "Lighter". → adapt

## Detector
- CLI: 0 findings across 6 files.
- Browser: phone has 1 finding (first-viewport-column-overflow, a false positive for a single-column phone stack); desktop reports "No anti-patterns found".
