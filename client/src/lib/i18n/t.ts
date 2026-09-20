import type { Locale, LocaleCatalog, MessageKey, PluralForms, TFunction, TParams } from './types'

const PLACEHOLDER = /\{(\w+)\}/g

const LINK_PLACEHOLDER = '{link}'

/**
 * An unsupplied placeholder renders as the literal `{name}` rather than as an empty string.
 * There are no component tests in this project, so a message that silently dropped a number would
 * reach a user; a visible `{reps}` does not survive one look at the screen. `splitLink` below
 * depends on this being the behaviour, not a diagnostic.
 */
function interpolate(template: string, params?: TParams): string {
  if (params === undefined) return template
  return template.replace(PLACEHOLDER, (whole, name: string) => {
    const value = params[name]
    return value === undefined ? whole : String(value)
  })
}

export function makeT(locale: Locale, catalog: LocaleCatalog): TFunction {
  // One PluralRules per locale rather than one per call: `session.setCount` renders once per
  // exercise group on every session list, and constructing an Intl object is the expensive half.
  const plurals = new Intl.PluralRules(locale)
  // Widened once: `Messages` maps each key to its own value type, so an indexed read narrows to
  // whichever shapes the catalog happens to contain today. The runtime handles both, always.
  const messages: Record<MessageKey, string | PluralForms> = catalog.messages

  return function t(key: MessageKey, params?: TParams): string {
    const entry = messages[key]
    if (typeof entry === 'string') return interpolate(entry, params)

    const count = params?.count
    if (typeof count !== 'number') return interpolate(entry.other, params)
    const category = plurals.select(count)
    const form = category === 'one' ? entry.one : entry.other
    return interpolate(form, params)
  }
}

export interface SplitMessage {
  before: string
  after: string
}

/**
 * A message carrying one `{link}`, split around it so the caller renders an element in the gap.
 * Two sentences in the app embed a link mid-sentence, and Spanish is free to put it anywhere in
 * the clause — including first or last, which is why this returns both halves rather than a
 * prefix the caller appends to.
 *
 * It works by *not* passing `link`, so `interpolate` leaves the placeholder literal and there is
 * no sentinel to collide with real copy. The alternative — markup in the catalog — would mean
 * parsing it, and this app inlines HTML in exactly one place (the exercise art) for reasons that
 * do not extend to translated prose.
 */
export function splitLink(t: TFunction, key: MessageKey, params?: TParams): SplitMessage {
  const rendered = t(key, params)
  const index = rendered.indexOf(LINK_PLACEHOLDER)
  if (index === -1) return { before: rendered, after: '' }
  return { before: rendered.slice(0, index), after: rendered.slice(index + LINK_PLACEHOLDER.length) }
}
