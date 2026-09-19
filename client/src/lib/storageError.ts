/*
 * What the app says when Dexie rejects.
 *
 * Every other failure surface in this product is a network one and lives in `lib/api.ts`, which
 * exists precisely so a failed request becomes a sentence rather than a thrown rejection. Local
 * storage had no equivalent: the three stores over Dexie awaited every read and write with no
 * catch, so a rejection left the form untouched and the session list unchanged — indistinguishable
 * from a tap that missed, in the one moment this app is not allowed to be ambiguous.
 *
 * Named for what the user can act on rather than for the exception. A `QuotaExceededError`, a
 * private-browsing `InvalidStateError` and an evicted store are one problem from where they are
 * standing — this device will not hold the write — and the recovery is the same for all three.
 *
 * These are the only two strings, because the distinction that matters is not which call failed
 * but whether the numbers they just typed still exist. On a failed write they do, and the message
 * says so; there is no undo to offer and no retry button, because the form itself is the retry.
 */

/** A write was refused. The fields still hold what was typed, which is the whole of the recovery. */
export const WRITE_FAILED =
  "Couldn't save that — this device's storage refused the write. Your numbers are still here, so you can try again."

/** A read was refused. Nothing is lost; the app simply could not open the log on this launch. */
export const READ_FAILED = "Couldn't read your log from this device's storage. Close and reopen the app to try again."
