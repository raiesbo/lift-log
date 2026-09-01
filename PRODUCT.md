# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

The primary user today is the author: a software engineer who lifts, who trained for years with no tracking
system and built this to close that gap. He is the only real user, and the app is tuned to how he trains.

The stated intent is that Lift Log becomes a real product other lifters use. That makes generality load-bearing
rather than optional — first-run state, defaults, terminology, and empty screens have to make sense to a lifter
who has never seen the app and has no one to explain it. Design for a stranger's first session even while the
author is the only one having them.

## Product Purpose

Log every set you lift — exercise, weight, reps — against the calendar day you lifted it, so progression is a
record rather than a memory. Plan a day from a reusable routine, then train that plan and watch it check itself
off. Look back at what you actually did and whether the numbers are moving.

Success is behavioral, not analytical: the app is working when the author reaches for it mid-set without
resenting it, and when the log is complete enough that a training decision can be made from it.

## Positioning

**The log is yours, on your device.** No account, no cloud, no subscription, no telemetry, no data harvested.
The entire training history is a local database on the phone, exportable to a file the user holds. Offline is
not a degraded mode the app falls back to — it is the normal and only mode, and everything works in airplane
mode in a basement gym.

That is the claim a Hevy or a Strong cannot truthfully copy, because their business requires the account and
the server that Lift Log deliberately does without.

## Operating Context

- **The gym, mid-session.** The app is used standing up, between sets, on a phone held in one hand, often with
  the other hand still on a bar or a rack. Sessions are many short interactions, not one long sitting.
- **Installed, not visited.** It runs as a home-screen PWA in standalone display, frequently suspended and
  resumed rather than opened fresh. Connectivity at the moment of use is assumed absent.
- **The plan-then-train loop.** A routine is assigned to a future date; on that date it appears as the day's
  checklist and the sets logged against it tick it off. Plan and log are the same record, not two.
- **Portability is a file.** Export, restore, and clear over a backup file is the only way data leaves or
  enters the device today.

## Capabilities and Constraints

**Confirmed capabilities**

- Log a set (exercise + weight + reps) against the current calendar day; one `Workout` row per date.
- A static catalog of 83 exercises, each with a schematic drawing so near-identical names are distinguishable
  at a glance; a read-only reference library groups them by muscle.
- Reusable routines — ordered exercise lists. Six ship seeded into every database and are ordinary, deletable
  routines from then on; more can be authored. A routine assigned to a date drives that day's checklist.
- History: a calendar heatmap, per-workout detail, and trend charts of best set per day by weight or reps.
- A bodyweight setting that folds into load math so bodyweight exercises contribute real volume.
- Explicit light/dark theme, remembered per device.
- Backup export / validate / restore / clear (format version 2).
- Installable and fully functional offline.

**Durable constraints**

- **Zero network dependency.** No network calls, no assumption a round-trip will succeed. The app must work
  with the device offline, indefinitely.
- **No AI in the product.** No generated programs, no form coaching, no suggestions. This is a permanent line,
  stated in the README.
- **One-handed at the gym.** Every action that matters is reachable with a thumb on a phone: tap targets 44px
  and up, no hover-gated affordances, no drag-and-drop where touch would break it.
- **Local device is the source of truth.** Application state is a reactive cache over the on-device database,
  never an independent authority.
- **No accounts or sign-in — today.** There is no login screen and no email field, and identity is the device.
  This one is explicitly a current-state constraint rather than a permanent principle: if Lift Log becomes a
  real product, a real account system arrives with it.

**Terminology**

An *exercise* is a catalog entry. A *set* is one logged effort. A *workout* is one calendar day. A *routine*
is a reusable, ordered list of exercises. *Planning* is assigning a routine to a date.

**Open decisions**

- The shape and timing of a backend. A paused Go/Postgres server exists in `server/` for reference; nothing
  integrates with it. Whether it is revived, replaced, or deleted is undecided.
- What accounts look like when they arrive, and how they coexist with local-first ownership — undecided. Do
  not design account surfaces or sync affordances until this is settled.
- Monetization, pricing, and licensing: entirely undecided. Nothing may assume or imply any of them.

## Brand Commitments

- The name is **Lift Log**, abbreviated **LL**.
- The shipped product description is "Track your lifts, fully offline."
- `client/public/logo.svg` is the single source image; every icon and favicon is generated from it.
- The project is deliberately, self-admittedly overengineered as a learning exercise. That is an engineering
  stance, not a product claim, and it is never surfaced to a user.

## Evidence on Hand

- `README.md` — product framing, stack, and the no-AI commitment.
- `CLAUDE.md`, `client/CLAUDE.md` — the working record of architecture, data model, design system, PWA
  behavior, and UX principles. `client/CLAUDE.md` is unusually complete and is the authority on how the
  client is built.
- `client/src/data/exercises.ts` — the 83-entry catalog. `client/src/data/routineTemplates.ts` — the six
  seeded routines. `client/src/assets/exercises/` — the schematic drawings.
- **Absences that must not be invented:** there are no users besides the author, no testimonials, no reviews,
  no download or usage numbers, no press, no benchmarks, no pricing, no launch date, and no competitor
  comparison data. Do not fabricate any of these, in copy or in placeholder content.

## Product Principles

1. **The device owns the data.** Any feature that makes the app less useful offline, or that moves the source
   of truth off the phone, is working against the product's reason to exist.
2. **Friction between sets is the real cost.** The unit of design is the ten seconds between one set and the
   next. Taps, scrolls, and second-guessing in that window are more expensive than they look anywhere else.
3. **Anything you can create, you can fix in place.** One-way data entry is a defect. Correcting a mistake
   should cost about what making it cost, without a confirmation dialog for low-stakes actions.
4. **Legible to a stranger, tuned for the author.** Optimize for how this user actually trains, but never at
   the price of a screen a new lifter cannot read. First-run and empty states are product surface, not
   afterthoughts.
5. **An instrument, not an engagement product.** No streaks, no badges, no feeds, no nudges, no AI. Features
   that manufacture reasons to open the app are refused on principle.
