---
version: 1
slug: "client-src-index-css"
primary_target: "client/src/index.css"
related_targets: ["client/src/pages","client/src/components","client/src/layout"]
---

# Lift Log — app surfaces

Scope: all seven client surfaces (Log, Plan, Routine editor, Exercises, History, Workout detail, Settings drawer)
plus the shared shell. Visitor mode: **Operate**.

Audience: a lifter standing between sets in a dim room, phone in one hand, other hand still on the bar, ten
seconds, no signal. Task: log a set; check the day's plan; read whether the numbers are moving.
Constraints: offline always; one-handed; 44px targets; 320px supported; both themes first-class; no AI, no
streaks or badges; PRODUCT.md owns all product truth.

## Direction contract

THESIS: Built from the gym's own signage — bolted placards, floor tape, hazard striping — refusing the
rounded-card dark tracker with its hero metric.

OWN-WORLD: Rubber-mat charcoal ground, raised placard panel, bone ink, safety yellow the sole signal. Stencil
caps label; a tabular face sets every number. Floor-tape rules divide regions, not card borders; striping marks
destructive zones.

STORY: A lifter reads the day's placard at arm's length in bad light, logs a set in two taps, sees it stamped in.

FIRST VIEWPORT: A stencilled rack label names the exercise; two oversized tabular readouts take weight and reps;
ADD SET is a full-width yellow bar at thumb height; the log runs beneath as taped rows. Signature: a logged set
stamps lit yellow and holds until seen. Motion: stamp and tape-pull only.

FORM: Rack Placard, candidate 7 of the ordered grounded list, seed 44d8d8ad.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict,
DESIGN.md, and every shipping raster carrying its provenance

## Raises carried into the build

- From the botanical folio (declined): fixed-scale registration — a group's sets render on one shared measure.
- From the darkroom safelight (declined): one-illuminant discipline — no second light temperature anywhere.
- From the arcade phosphor (declined): palette law — every state a fixed assignment, never ad-hoc colour.
- From the iridescent edge (declined): achromatic field — colour only where it encodes state.

## Unresolved

- Light theme's rendition of the world: the scene named dim/evening, so dark leads. Light must still be a real
  placard (bone panel, charcoal ink, same yellow), not an inversion of convenience.
