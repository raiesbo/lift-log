import type { Locale, LocaleCatalog, MessageKey, PluralForms, TFunction, TParams } from './types'

const PLACEHOLDER = /\{(\w+)\}/g

const LINK_PLACEHOLDER = '{link}'

/** An unsupplied placeholder renders as the literal `{name}`. `splitLink` depends on that. */
function interpolate(template: string, params?: TParams): string {
  if (params === undefined) return template
  return template.replace(PLACEHOLDER, (whole, name: string) => {
    const value = params[name]
    return value === undefined ? whole : String(value)
  })
}

export function makeT(locale: Locale, catalog: LocaleCatalog): TFunction {
  const plurals = new Intl.PluralRules(locale)
  const messages: Record<MessageKey, string | PluralForms> = catalog.messages

  return function t(key: MessageKey, params?: TParams): string {
    const entry = messages[key]

    // Every string on every screen passes through here, and reading a missing entry throws inside
    // render — which React turns into a blank page. A visible key is diagnosable; a blank page is
    // not. `MessageKey` should make this unreachable, which is not a thing to bet the app on.
    if (entry === undefined) return key
    if (typeof entry === 'string') return interpolate(entry, params)

    const count = params?.count
    const category = typeof count === 'number' ? plurals.select(count) : 'other'
    const form = (category === 'one' ? entry.one : entry.other) ?? entry.other
    return form === undefined ? key : interpolate(form, params)
  }
}

export interface SplitMessage {
  before: string
  after: string
}

/**
 * A message carrying one `{link}`, split around it so the caller renders an element in the gap.
 * Spanish can put the link anywhere in the clause, which is why both halves come back rather than
 * a prefix the caller appends to. Passing no `link` param is what leaves the placeholder literal.
 */
export function splitLink(t: TFunction, key: MessageKey, params?: TParams): SplitMessage {
  const rendered = t(key, params)
  const index = rendered.indexOf(LINK_PLACEHOLDER)
  if (index === -1) return { before: rendered, after: '' }
  return { before: rendered.slice(0, index), after: rendered.slice(index + LINK_PLACEHOLDER.length) }
}
