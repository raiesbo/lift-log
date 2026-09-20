/*
 * The source of truth for the key union: every other catalog is type-checked against this one,
 * and `catalog.test.ts` asserts they agree on keys, shapes and placeholders.
 *
 * Keys are flat and dotted rather than nested. A nested catalog needs recursive key-path types to
 * stay checkable, and those are exactly what degrades to `string` without `strict` — which this
 * project does not set. `keyof typeof en` on a flat object does not degrade.
 *
 * A value is either a string or a `{ one, other }` pair. The pair is selected with
 * `Intl.PluralRules`, never with `count === 1`: English and Spanish both need only those two
 * categories, but a language that needs `few`/`many` then costs a catalog entry rather than a
 * rewrite. See `t.ts`.
 *
 * Placeholders are `{named}`. A whole sentence is one key — never a sentence assembled from
 * fragments at the call site, because Spanish reorders and agrees ("una serie", "un día") and a
 * fragment has nowhere to carry that.
 */
export const en = {
  // Brand and chrome
  'app.skipToContent': 'Skip to content',
  'app.brandLabel': 'Lift Log',
  'app.settings': 'Settings',
  'settings.language': 'Language',
  'settings.languageSection': 'Language',
  'settings.languageHint':
    'Changes the words, not your log. Your sets, routines and history are stored the same way in either language.',
  /* Language names are endonyms in every locale — a picker that renders "Spanish" to someone who
     only reads Spanish is naming the option in the one language they cannot use. */
  'locale.en': 'English',
  'locale.es': 'Español',
  /** Mirrors index.html's own <meta name="description">, which is the pre-JS floor. */
  'app.description': 'Track your lifts, fully offline.',

  // Navigation. Held to a character budget — see MAX_CHARS in catalog.test.ts.
  'nav.log': 'Log',
  'nav.plan': 'Plan',
  'nav.exercises': 'Exercises',
  'nav.history': 'History',

  // Route titles, spoken by RouteAnnouncer on navigation.
  'route.log': 'Log',
  'route.plan': 'Plan',
  'route.exercises': 'Exercises',
  'route.history': 'History',
  'route.routineNotFound': 'Routine not found',
  'route.notADay': 'Not a day',
  'route.error': 'Something broke',

  // Domain vocabulary. Keyed by the stable ids in `types/workout.ts`, so a logged set never
  // depends on how its exercise is spelled.
  'exercise.unknown': 'Unknown exercise',

  'muscle.chest': 'Chest',
  'muscle.back': 'Back',
  'muscle.legs': 'Legs',
  'muscle.shoulders': 'Shoulders',
  'muscle.arms': 'Arms',
  'muscle.core': 'Core',
  'muscle.full-body': 'Full Body',

  'equipment.barbell': 'Barbell',
  'equipment.dumbbell': 'Dumbbell',
  'equipment.kettlebell': 'Kettlebell',
  'equipment.machine': 'Machine',
  'equipment.smith-machine': 'Smith machine',
  'equipment.cable': 'Cable',
  'equipment.bodyweight': 'Bodyweight',
  'equipment.pull-up-bar': 'Pull-up bar',
  'equipment.dip-station': 'Dip station',
  'equipment.ab-wheel': 'Ab wheel',
  'equipment.plyo-box': 'Plyo box',

  /** The bodyweight mark inside a formatted load: 'BW', 'BW+10kg'. Two characters, because it
      sits in the same row as the figure it qualifies. See `lib/load.ts`. */
  'load.bodyweightTerm': 'BW',

  // History: the muscle split readout.
  'muscleSplit.title': 'Muscle split',
  'muscleSplit.subtitle': 'by volume',
  'muscleSplit.window': 'Window',
  'muscleSplit.notTrained': 'Not trained',
  'muscleSplit.empty': 'No sets logged in the last {phrase}.',
  'muscleSplit.missingBodyweight': 'Bodyweight sets count as zero volume until you set your bodyweight in settings.',
  'history.window.4w': '4 wks',
  'history.window.12w': '12 wks',
  'history.window.4w.phrase': '4 weeks',
  'history.window.12w.phrase': '12 weeks',

  // History: the calendar.
  'heatmap.previousMonth': 'Previous month',
  'heatmap.nextMonth': 'Next month',
  'heatmap.cellFuture': '{date} — not yet',
  'heatmap.cellLogged': '{date} — {volume}, open this workout',
  'heatmap.cellEmpty': '{date} — nothing logged, open this day',

  // History: the trend charts.
  'trends.volume': 'Volume',
  'trends.volumeCaption': 'Total volume by week',
  'trends.frequency': 'Frequency',
  'trends.frequencyCaption': 'Sessions trained by week',
  'trends.sessions': 'Sessions',
  'trends.weekOf': 'Week of {date}',
  'trends.maxReps': 'Max reps',
  'trends.maxWeight': 'Max weight',
  'trends.exercise': 'Exercise',
  'trends.noSets': 'No sets logged for this exercise yet.',
  'trends.perDayCaption': '{metric} per day, {exercise}',
  'trends.workoutCount': { one: '{count} workout', other: '{count} workouts' },
  'trends.repCount': { one: '{count} rep', other: '{count} reps' },

  // The session list and the inline set editor.
  'session.setCount': { one: '{count} set', other: '{count} sets' },
  'session.groupSummary': '{exercise}, {sets}, top {load} by {reps} reps',
  'session.topSet': 'top {load}',
  'session.editSet': 'Edit set {index} of {exercise}, {load} by {reps} reps',
  'session.removeSet': 'Remove set {index} of {exercise}',
  'session.reps': 'Reps',
  'session.save': 'Save',
  'session.cancel': 'Cancel',

  // The Log page's plan checklist.
  'today.planTitle': "Today's plan",
  'today.reading': "Reading today's plan…",
  'today.noPlan': 'No plan for today. {link} and you can start from it here.',
  'today.noPlanLink': 'Build a routine',
  'today.startFrom': 'Start from a routine',
  'today.chooseRoutine': 'Choose a routine…',
  'today.clearPlan': "Clear today's plan",
  'today.noExercises': 'This routine has no exercises yet. {link}.',
  'today.noExercisesLink': 'Add some',
  'today.progress': '{done} of {total} done',
  'today.tally': '{logged} of {target} sets',

  // Live-region announcements. The stamp is purely visual, so without these a screen-reader user
  // logs a set and is told nothing at all.
  'log.announceLogged': 'Logged {exercise} set {index}, {load} by {reps} reps.',
  'log.announceUpdated': 'Set updated to {load} by {reps} reps.',
  'log.announceRemoved': 'Set removed.',

  // The Log page.
  'log.title': 'Log a set',
  'log.exercise': 'Exercise',
  'log.browseAll': 'Browse all',
  'log.lastTime': 'Last time ({date})',
  'log.addSet': 'Add set',
  'log.todaysWorkout': "Today's workout",
  'log.reading': 'Reading today…',
  'log.empty': 'Nothing logged yet — pick an exercise above and add your first set.',

  // The day route: one past calendar day, editable.
  'day.backToHistory': 'History',
  'day.notADayTitle': 'Not a day',
  'day.future': "That day hasn't happened yet — a future day is something you plan, not something you log.",
  'day.invalid': '“{date}” isn\'t a date this log can show. Dates look like 2026-09-11.',
  'day.planADay': 'Plan a day',
  'day.backToHistoryAction': 'Back to history',
  'day.addSet': 'Add a set',
  'day.today': 'today',
  'day.catchingUp': 'catching up',
  'day.session': 'Session',
  'day.reading': 'Reading this day…',
  'day.empty': 'Nothing logged on this day yet — add the first set above.',

  // The exercise library.
  'exercises.title': 'Exercises',
  'exercises.intro': '{count} movements you can log, grouped by what they train. Pick one to load it.',

  // The Plan page.
  'plan.title': 'Plan',
  'plan.intro': "Days you've committed to, and the routines you build them from.",
  'plan.scheduled': 'Scheduled',
  'plan.reading': 'Reading your schedule…',
  'plan.emptyNoRoutines': 'Nothing planned yet — build a routine below, then pick a day for it.',
  'plan.empty': 'Nothing planned yet — pick a routine and a day below.',
  'plan.today': 'Today',
  'plan.unknownRoutine': 'Unknown routine',
  'plan.noExercisesYet': 'No exercises yet',
  'plan.removePlanFor': 'Remove the plan for {date}',
  'plan.routine': 'Routine',
  'plan.day': 'Day',
  'plan.planThisDay': 'Plan this day',
  'plan.pickRoutine': 'Pick a routine to plan.',
  'plan.pickDay': 'Pick a day to plan it on.',
  'plan.dayHasPassed': 'That day has already been — you can log it from History, but not plan it.',
  'plan.routines': 'Routines',
  'plan.noRoutines': 'No routines left — build one and you can drop it onto any day.',
  'plan.editRoutine': 'Edit {name}',
  'plan.delete': 'Delete',
  'plan.cancel': 'Cancel',
  'plan.deleteRoutine': 'Delete routine',
  'plan.deleteWarningPlanned': { one: "It's planned on {count} day, which will be cleared.", other: "It's planned on {count} days, which will be cleared." },
  'plan.deleteWarning': 'This routine will be gone for good.',
  'plan.newRoutine': '+ New routine',
  'plan.newRoutinePlaceholder': 'Push A',
  'plan.create': 'Create',
  'plan.nameRequired': 'Give the routine a name — "Push A", "Legs", whatever you call it.',

  // The routine editor.
  'editor.backToPlan': 'Plan',
  'editor.notFoundTitle': 'Routine not found',
  'editor.notFound': "This routine couldn't be found — it may have been deleted.",
  'editor.name': 'Name',
  'editor.exercises': 'Exercises',
  'editor.noExercises': "No exercises yet — add the first one below, in the order you'll train them.",
  'editor.targetsHint':
    'Targets are optional. Add sets to an exercise and the log form arrives pre-filled on the day you train it, one set at a time — so reps can differ set to set.',
  'editor.moveUp': 'Move {exercise} up',
  'editor.moveDown': 'Move {exercise} down',
  'editor.remove': 'Remove {exercise}',
  'editor.targetReps': '{exercise}, set {index} reps',
  'editor.targetWeight': '{exercise}, set {index} weight in {unit}',
  'editor.removeTargetSet': 'Remove set {index} of {exercise}',
  'editor.addSet': 'Add set',
  'editor.addExercise': 'Add an exercise',
  'editor.chooseExercise': 'Choose an exercise…',
  'editor.deleteRoutine': 'Delete routine',
  'editor.cancel': 'Cancel',
  'editor.deleteWarningPlanned': { one: "It's planned on {count} day, which will be cleared. Workouts you've already logged keep their sets.", other: "It's planned on {count} days, which will be cleared. Workouts you've already logged keep their sets." },
  'editor.deleteWarning': "This can't be undone.",

  // The route error boundary.
  'error.brokeTitle': 'Something broke',
  'error.brokeBody': "This screen didn't load. Your log is untouched — it's on this device, not in the part that failed.",
  'error.backToLog': 'Back to the log',

  // The History page.
  'history.title': 'History',
  'history.intro': 'Every day you trained, and whether the numbers are moving.',
  'history.empty': "No workouts logged yet — log today's first set, or tap any day above to fill one in.",
  'history.logFirstSet': 'Log your first set',

  // The settings drawer.
  'settings.title': 'Settings',
  'settings.close': 'Close settings',
  'settings.units': 'Units',
  'settings.weightUnit': 'Weight unit',
  'settings.unitHint':
    'Changes how weights are shown and entered. Nothing is rewritten — your log is stored once and read in whichever unit you pick, so you can switch back any time.',
  'settings.bodyweightSection': 'Bodyweight',
  'settings.bodyweight': 'Your bodyweight',
  'settings.bodyweightUnset':
    'Set this to include push-ups, planks and other bodyweight exercises in your volume. Until then they count as zero.',
  'settings.bodyweightSet':
    'Used to calculate volume for bodyweight exercises. Applies to your whole history, not just future workouts.',
  'settings.appearance': 'Appearance',
  'settings.theme': 'Theme',
  'theme.light': 'Light',
  'theme.dark': 'Dark',
  'settings.account': 'Account',
  'settings.data': 'Data',

  // The Data section: export, import, clear.
  'data.exportBackup': 'Export backup',
  'data.chooseAndReplace': 'Choose file & replace',
  'data.importBackup': 'Import backup',
  'data.deleteEverything': 'Delete everything',
  'data.clearAll': 'Clear all data',
  'data.cancel': 'Cancel',
  'data.exported': 'Exported {workouts} workouts, {sets} sets and {routines} routines.',
  'data.exportFailed': "Couldn't create the export.",
  'data.importFailed': 'Import failed.',
  'data.clearFailed': "Couldn't clear your data.",
  'data.importWarning': 'Importing replaces everything currently logged. Export first if unsure.',
  'data.clearWarning': 'This permanently deletes every workout and set on this device.',
  'data.hint': 'A backup file is yours to keep, wherever you put it. Export now and then, or after a big session.',

  // The Account section. Note: a message the *server* wrote is shown as it arrived — see api.ts.
  'sync.email': 'Email',
  'sync.password': 'Password',
  'sync.emailRequired': 'Enter the email address for your account.',
  'sync.passwordRequired': 'Enter your password.',
  'sync.passwordTooShort': 'Use at least {min} characters — this is the only thing standing between someone and your log.',
  'sync.working': 'Working…',
  'sync.createAccount': 'Create account',
  'sync.signIn': 'Sign in',
  'sync.haveAccount': 'I have an account',
  'sync.createOne': 'Create one',
  'sync.registerHint':
    'An account keeps a copy of your log on the server so you can restore it on another device. Pick a password of {min} to 72 characters.',
  'sync.signInHint': 'Sign in to back up your log, or to restore it onto this device.',
  'sync.signedInAs': 'Signed in as',
  'sync.lastBackup': 'Last backup',
  'sync.noBackupYet': 'None yet',
  'sync.unknownTime': 'Unknown',
  'sync.backUpNow': 'Back up now',
  'sync.replaceAndRestore': 'Replace & restore',
  'sync.restoreFromServer': 'Restore from server',
  'sync.signOut': 'Sign out',
  'sync.deleteServerCopy': 'Delete server copy',
  'sync.cancel': 'Cancel',
  'sync.restoreWarning':
    "This replaces everything on this device with the server's copy. Back up first if this device has newer sets.",
  'sync.deleteWarning': 'This deletes every stored copy from the server. Your log stays on this device.',
  'sync.backUpHint': "Backing up replaces the server's copy. The last five are kept, so a mistake can be undone.",
  'sync.sessionExpired': 'Your session expired — sign in again.',
  'sync.backedUp': 'Backed up {workouts} workouts and {sets} sets.',
  'sync.serverCopyRemoved': 'Removed every copy from the server.',
  'sync.somethingWentWrong': 'Something went wrong.',

  // Field validation. `lib/setInput.ts` names the key; the four forms render it.
  'setInput.weightRequired': 'Enter the weight you lifted.',
  'setInput.weightNotANumber': 'Weight has to be a number, 0 or more.',
  'setInput.repsRequired': 'Enter how many reps you did.',
  'setInput.repsNotWhole': 'Reps has to be a whole number, 1 or more.',

  // What the weight field is asking for. A bodyweight exercise already carries the lifter, so
  // the number means the plate or vest on top of it — "Weight" would be a lie about what is
  // stored. The unit goes in a separate key because where the parenthetical sits is a per-
  // language choice.
  'field.weightTerm': 'Weight',
  'field.addedTerm': 'Added',
  'field.withUnit': '{term} ({unit})',

  // Storage failures. See `lib/storageError.ts` for why there are exactly two.
  'error.writeFailed':
    "Couldn't save that — this device's storage refused the write. Your numbers are still here, so you can try again.",
  'error.readFailed':
    "Couldn't read your log from this device's storage. Close and reopen the app to try again.",

  // Network failures the client itself produces. A message the *server* sent is shown as it
  // arrived — see `lib/api.ts`.
  'error.notConfigured': 'This build has no sync server configured.',
  'error.network': "Couldn't reach the server. Check your connection and try again.",
  'error.unreadable': 'The server sent a response the app could not read.',
  'error.serverProblem': 'The server had a problem. Try again in a moment.',
  'error.rejected': 'The server rejected that request.',

  // Backup validation, thrown by `lib/backup.ts` and rendered by the Data section.
  'backup.notJson': "That file isn't valid JSON.",
  'backup.notABackup': "That doesn't look like a Lift Log backup.",
  'backup.newerVersion': 'That backup was made by a newer version of Lift Log.',
  'backup.badWorkouts': 'That backup has malformed workout records.',
  'backup.badSets': 'That backup has malformed set records.',
  'backup.badRoutines': 'That backup has malformed routine records.',
  'backup.duplicateDate': 'That backup has more than one workout on the same day.',
  'backup.duplicateWorkoutId': 'That backup has more than one workout with the same id.',
  'backup.duplicateSetId': 'That backup has more than one set with the same id.',
  'backup.duplicateRoutineId': 'That backup has more than one routine with the same id.',
  'backup.orphanedSets': 'That backup has sets belonging to a workout it does not contain.',
  'backup.orphanedRoutineRef': 'That backup has workouts pointing at a routine it does not contain.',
} as const
