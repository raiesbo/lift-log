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
 * These are the only two, because the distinction that matters is not which call failed but
 * whether the numbers they just typed still exist. On a failed write they do, and the message
 * says so; there is no undo to offer and no retry button, because the form itself is the retry.
 *
 * They are message **keys** rather than sentences now: the prose is read in whichever language
 * the app is set to, so it lives in the catalog and every caller already holds a `t`. The two
 * names stay, because what a caller wants to say is "the write was refused", not a catalog path.
 */
import type { MessageKey } from './i18n'

/** A write was refused. The fields still hold what was typed, which is the whole of the recovery. */
export const WRITE_FAILED: MessageKey = 'error.writeFailed'

/** A read was refused. Nothing is lost; the app simply could not open the log on this launch. */
export const READ_FAILED: MessageKey = 'error.readFailed'
