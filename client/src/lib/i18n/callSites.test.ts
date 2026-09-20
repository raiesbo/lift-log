import { describe, expect, it } from 'vitest'
import { en } from './messages/en'
import type { PluralForms } from './types'

/*
 * The only check that catches a `t()` call whose params do not match the message it renders:
 * `tsc` types the key but not the params, so nothing else notices that
 * `t('session.editSet', { index, exercise, load })` forgot `reps`. Without component tests the
 * result reaching a user is a literal `{reps}` in a screen-reader label.
 *
 * Conservative on purpose: a call whose params are spread or computed is skipped rather than
 * guessed at. Sources come through `import.meta.glob(..., '?raw')` rather than `node:fs`, which
 * `tsconfig.app.json`'s restricted `types` would reject.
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

/** `{ a: 1, b: exp(x, y), c }` -> ['a','b','c']. Shorthand counts — half these call sites use it. */
function objectKeys(source: string): string[] {
  const keys: string[] = []
  let depth = 0
  let atKey = true
  let token = ''

  const endSegment = () => {
    // No colon since the last comma: the segment is shorthand, so the token is the key.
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

/** Whole-file rather than line-by-line: the calls worth checking are the ones long enough to
 *  wrap, and a line-scanner skipped every one while reporting a healthy match count. */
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
      // Only an inline object literal is read.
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
    expect(sites.length).toBeGreaterThan(150)
    // A line-scanner matched 201 calls and none of the multi-line ones, so a count alone is not
    // evidence this is working.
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
