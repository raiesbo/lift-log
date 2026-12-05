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

**The log is yours, on your device.** No subscription, no telemetry, no data harvested. The entire training
history is a local database on the phone, exportable to a file the user holds. Offline is not a degraded mode
the app falls back to — it is the normal mode, and everything works in airplane mode in a basement gym.

An account is **optional and additive**: it buys a copy of the log on a server so a new phone can restore it.
It is never the source of truth, nothing requires it, and an unreachable server changes nothing about how the
app behaves. A user who never signs in has the product in full.

That is still the claim a Hevy or a Strong cannot truthfully copy, because their business requires the account
Lift Log makes optional — the difference is not whether a server exists, but whether the app needs one.

## Operating Context

- **The gym, mid-session.** The app is used standing up, between sets, on a phone held in one hand, often with
  the other hand still on a bar or a rack. Sessions are many short interactions, not one long sitting.
- **Installed, not visited.** It runs as a home-screen PWA in standalone display, frequently suspended and
  resumed rather than opened fresh. Connectivity at the moment of use is assumed absent.
- **The plan-then-train loop.** A routine is assigned to a future date; on that date it appears as the day's
  checklist and the sets logged against it tick it off. Plan and log are the same record, not two.
- **Portability is a file, or an account.** Export, restore, and clear over a backup file works with no
  account at all. With one, the same document can be pushed to and pulled from the server — the wire format
  *is* the backup file format. Both are explicit user actions; nothing syncs on its own.

## Capabilities and Constraints

**Confirmed capabilities**

- Log a set (exercise + weight + reps) against any day up to today; one `Workout` row per date. A logged set is
  editable and removable in place, from the current day and from any past one — the future stays plannable only.
- A static catalog of 83 exercises, each with a schematic drawing so near-identical names are distinguishable
  at a glance; a read-only reference library groups them by muscle.
- **Favorite exercises.** Any catalog entry can be marked — from the log form itself, or from the library — and
  marked entries appear in a collapsible section at the top of the library and in a Favorites group at the top of
  every exercise picker. Nothing marked means neither surface exists. The list travels with the backup file and
  the server snapshot.
- Reusable routines — ordered exercise lists, each entry optionally prescribing a list of sets, with reps and a
  weight per set so a pyramid or a ramp is expressible. Six ship seeded into every database and are ordinary,
  deletable routines from then on; more can be authored. A routine assigned to a date drives that day's
  checklist; where it prescribes sets the checklist counts against them ("2 of 4 sets"), and tapping the row
  prefills the log form from the next unlogged set.
- History: a calendar heatmap shaded against the last six months of training, per-workout detail, a chart of
  best set per day by weight or reps with an estimated one-rep-max line and how far it has moved, and twelve
  weeks of weekly volume with the workouts each week — the weeks not trained included.
- **Personal records.** A set that beats every earlier day's best for its exercise is tagged PR where it is
  logged, and said so aloud; a record earned only through the estimated 1RM says so. A first session establishes
  a baseline and marks nothing. The Log page shows the best to beat before the set, and History keeps a record
  board of every trained exercise's bests that opens each one's progress chart.
- **A rest timer** that starts when a set is logged on the Log page, counts up past a chosen target, and keeps
  the screen awake while it runs. Off is an option.
- **A dated bodyweight log**, on History and in settings. Each day's bodyweight sets count at the weigh-in
  closest before them, so bodyweight exercises contribute real volume without rewriting the past.
- The app asks the browser to keep its storage rather than evict it, and shows the answer in the Data settings.
- Kilograms or pounds, switchable at any time. Weights are stored once, in kilograms, and read in whichever
  unit is set — switching rewrites nothing and loses nothing.
- Explicit light/dark theme, remembered per device.
- **English and Spanish**, detected from the device and overridable in settings, remembered per device.
  The whole interface translates, including the exercise catalog, muscle groups and equipment; dates
  follow the chosen language, weights keep a period decimal separator in both. No account, no network,
  and nothing about the log changes — switching language rewrites nothing.
- **Custom exercises.** A lifter can add their own — name, muscle group, equipment — from the library page, and
  it joins every picker, routine, chart and backup like a catalog entry. Its name is shown as typed in every
  language. It can be renamed at any time, but not deleted while sets reference it.
- Backup export / validate / restore / clear (format version 2, or 3 when the file carries custom exercises).
- Optional account (email + password) with manual backup to and restore from a server. Uploads replace the
  server's copy; the five most recent are kept so an overwrite from a stale device can be undone. Absent from
  the build entirely when no server is configured.
- Installable and fully functional offline.

**Durable constraints**

- **Zero network dependency.** No feature may require a round-trip to succeed. The app must work with the
  device offline, indefinitely. Sync is the one place network calls exist, it is always user-initiated, and
  every failure is a message rather than a blocked screen.
- **No AI in the product.** No generated programs, no form coaching, no suggestions. This is a permanent line,
  stated in the README.
- **One-handed at the gym.** Every action that matters is reachable with a thumb on a phone: tap targets 44px
  and up, no hover-gated affordances, no drag-and-drop where touch would break it.
- **Local device is the source of truth.** Application state is a reactive cache over the on-device database,
  never an independent authority.
- **An account is never required.** Sign-in exists, but it is one optional section of the settings drawer.
  No screen, no feature, and no first run may depend on having an account, and the app must never ask for one
  to do something it could do locally.

**Terminology**

An *exercise* is a catalog entry. A *set* is one logged effort. A *workout* is one calendar day. A *routine*
is a reusable, ordered list of exercises. *Planning* is assigning a routine to a date.

This glossary is now **per-locale**: the Spanish surface has its own settled vocabulary (*serie*,
*entreno*, *rutina*, *ejercicio*), and chrome labels are chosen against a pixel budget rather than
translated literally — each tab label has about 70px of the bottom tab bar at 320px.

**Settled decisions**

- **Sync replaced backup, and accounts became invite-only** (December 2026). Every change on one device reaches
  the others, record by record, automatically — the newest change to a record wins, and deletions are kept so a
  stale device can't bring a record back. That is what made automatic safe where the September design's
  whole-database snapshots were not. Accounts are Sign in with Google, with **no sign-up**: only accounts on an
  allowlist kept in Google Cloud can sync, and everyone else uses the app on their device exactly as before. The
  server (Go on Cloud Run, Firestore) never interprets a record, and is built to stay inside the free tiers.
  Signed out, the app sends nothing anywhere.
  *Superseded:* the September 2026 backend — Go/Postgres, email-and-password accounts, whole-database snapshots
  uploaded by a button and never automatically, because under snapshot last-write-wins a silent upload from a
  stale device would have destroyed the other device's session.

- **Server error prose is still English** (September 2026). The Go service's ~13 user-facing messages
  reach the account panel verbatim, because the API carries no stable error code to map them by. The
  client's own failures — offline, unreadable response, generic 4xx/5xx — do translate. Giving the
  responses a code is a server change, deferred to the next time that side is open.

**Open decisions**

- **Per-record sync.** Today two devices don't merge — the later upload replaces the earlier one, and snapshot
  history is the safety net. Real merging needs per-record timestamps and tombstones the client doesn't have.
  Undecided whether it's worth it for a product whose user has one phone.
- **Hosting.** The server runs locally under Docker Compose. Where it would actually live, and who pays for it,
  is undecided — which is why nothing in the product promises a server that is always reachable.
- **Password reset and email verification.** Neither exists; both need an email provider. A forgotten password
  today means the local log is still fine and the server copy is unreachable.
- Monetization, pricing, and licensing: entirely undecided. Nothing may assume or imply any of them.

## Brand Commitments

- The name is **Lift Log**, abbreviated **LL**.
- The shipped product description is "Track your lifts, fully offline."
- `client/scripts/brand.ts` holds the mark's geometry, and every icon, favicon, the Android monochrome
  layer, the link-preview card and the in-app header mark are generated from it. The mark is a loaded bar
  with rounded corners, drawn in bone on the app's own near-black ground — **it carries no yellow**, because
  in this system yellow encodes state and a brand that spends it on decoration spends the signal.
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
   of truth off the phone, is working against the product's reason to exist. The server holds a copy; a copy is
   not ownership, and the moment the app starts reading from it by default that line has been crossed.
2. **Friction between sets is the real cost.** The unit of design is the ten seconds between one set and the
   next. Taps, scrolls, and second-guessing in that window are more expensive than they look anywhere else.
3. **Anything you can create, you can fix in place.** One-way data entry is a defect. Correcting a mistake
   should cost about what making it cost, without a confirmation dialog for low-stakes actions.
4. **Legible to a stranger, tuned for the author.** Optimize for how this user actually trains, but never at
   the price of a screen a new lifter cannot read. First-run and empty states are product surface, not
   afterthoughts.
5. **An instrument, not an engagement product.** No streaks, no badges, no feeds, no nudges, no AI. Features
   that manufacture reasons to open the app are refused on principle.
