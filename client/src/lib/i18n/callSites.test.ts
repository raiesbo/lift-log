import { describe, expect, it } from 'vitest'
import { en } from './messages/en'
import type { PluralForms } from './types'

/*
 * A static check over the call sites, and the only thing that can catch a `t()` call whose params
 * do not match the message it renders. `catalog.test.ts` proves the two catalogs agree with each
 * other; nothing there — and nothing in `tsc`, which types the key but not the params — notices
 * that `t('session.editSet', { index, exercise, load })` forgot `reps`.
 *
 * Without component tests, the failure that would otherwise reach a user is a literal `{reps}`
 * rendered into a screen-reader label. This reads the source instead.
 *
 * It is deliberately conservative: a call whose params are spread or computed is skipped rather
 * than guessed at.
 *
 * Sources are read through `import.meta.glob(..., '?raw')` rather than through `node:fs`, because
 * `tsconfig.app.json` restricts ambient `types` to vite's — the same reason the tests import from
 * 'vitest' explicitly instead of using `globals: true`. It is also the idiom this repo already
 * uses to inline the exercise drawings.
 */

const SOURCES = import.meta.glob('/src/**/*.{ts,tsx}', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>

function declaredParams(value: string | PluralForms): Set<string> {
  const texts = typeof value === 'string' ? [value] : [value.one, value.other]
  const names = new Set<string>()
  for (const text of texts) for (const match of text.matchAll(/\{(\w+)\}/g)) names.add(match[1])
  return names
}

/**
 * `{ a: 1, b: exp(x, y), c }` -> ['a','b','c'] — top-level keys only, with nested parens and
 * braces skipped over. Shorthand (`{ unit }`) counts: it is how half these call sites are
 * written, and reading it as "no key" made the check report them all as missing that param.
 */
function objectKeys(source: string): string[] {
  const keys: string[] = []
  let depth = 0
  let atKey = true
  let token = ''

  const endSegment = () => {
    // No colon seen since the last comma: the segment is shorthand, and the token is the key.
    if (atKey && token.trim()) keys.push(token.trim())
    atKey = true
    token = ''
  }

  for (const char of source) {
    if (char === '(' || char === '[' || char === '{') depth++
    else if (char === ')' || char === ']' || char === '}') depth--
    if (depth > 0) continue
    if (char === ',') {
      endSegment()
      continue
    }
    if (char === ':' && atKey) {
      keys.push(token.trim())
      atKey = false
      token = ''
      continue
    }
    if (atKey) token += char
  }
  endSegment()
  return keys.filter(Boolean)
}

interface CallSite {
  where: string
  key: string
  params: string[]
}

/**
 * Whole-file rather than line-by-line, because the calls worth checking are the ones long enough
 * to wrap: the parameterised `aria-label`s are all four or five lines, and a line-scanner skipped
 * every one of them while reporting a healthy match count.
 */
function callSitesIn(source: string, file: string): CallSite[] {
  const found: CallSite[] = []
  const call = /(^|[^\w$.])t\(\s*'([\w.-]+)'/g

  for (const match of source.matchAll(call)) {
    const key = match[2]
    if (!(key in en)) continue

    let i = match.index + match[0].length
    while (i < source.length && /\s/.test(source[i])) i++

    let params: string[] = []
    if (source[i] === ',') {
      i++
      while (i < source.length && /\s/.test(source[i])) i++
      // Only an inline object literal is read. A spread or a variable is skipped rather than
      // guessed at — a check that invents an answer is worse than one that declines to give one.
      if (source[i] !== '{') continue
      const open = i
      let depth = 0
      for (; i < source.length; i++) {
        if (source[i] === '{') depth++
        else if (source[i] === '}' && --depth === 0) break
      }
      if (depth !== 0) continue
      params = objectKeys(source.slice(open + 1, i))
    } else if (source[i] !== ')') {
      continue
    }

    const line = source.slice(0, match.index).split('\n').length
    found.push({ where: `${file}:${line}`, key, params })
  }
  return found
}

function callSites(): CallSite[] {
  const found: CallSite[] = []
  for (const [file, source] of Object.entries(SOURCES)) {
    if (file.includes('/lib/i18n/') || file.endsWith('.test.ts')) continue
    found.push(...callSitesIn(source, file.replace('/src/', '')))
  }
  return found
}

describe('t() call sites', () => {
  const sites = callSites()

  it('finds the calls it is meant to be checking', () => {
    // A regex that silently stops matching would turn every case below into a vacuous pass.
    expect(sites.length).toBeGreaterThan(150)
    // The multi-line calls are the ones this check exists for, and a line-scanner found none of
    // them while still matching 201 calls — so the count alone is not evidence it is working.
    expect(sites.filter((site) => site.params.length > 0).length).toBeGreaterThan(30)
  })

  it('supplies every placeholder the message declares', () => {
    const wrong: string[] = []
    for (const site of sites) {
      const needed = declaredParams(en[site.key as keyof typeof en])
      const supplied = new Set(site.params)
      const missing = [...needed].filter((name) => !supplied.has(name))
      if (missing.length > 0) wrong.push(`${site.where} t('${site.key}') is missing {${missing.join('}, {')}}`)
    }
    expect(wrong, wrong.join('\n')).toEqual([])
  })

  it('passes no param the message has no slot for', () => {
    const wrong: string[] = []
    for (const site of sites) {
      const needed = declaredParams(en[site.key as keyof typeof en])
      // `count` is always meaningful: it selects the plural form even when no form prints it.
      const extra = site.params.filter((name) => !needed.has(name) && name !== 'count')
      if (extra.length > 0) wrong.push(`${site.where} t('${site.key}') passes unused ${extra.join(', ')}`)
    }
    expect(wrong, wrong.join('\n')).toEqual([])
  })
})
