import { describe, expect, it } from 'vitest'
import { EXERCISE_CATALOG } from '../../data/exercises'
import { en } from './messages/en'
import { es } from './messages/es'
import { EN_CATALOG } from './index'
import { LOCALES } from './types'
import type { LocaleCatalog, MessageKey, PluralForms } from './types'

/*
 * This file stands in for the component tests this project does not have. `tsc` catches a key
 * missing from a catalog; nothing else catches a placeholder dropped from one form of a plural,
 * a Spanish string left in English, or a nav tab that grew past the width it has to fit in.
 *
 * Weakening a case here is not a refactor — it is removing the only check between a broken
 * translation and a user.
 */

const CATALOGS: Record<string, LocaleCatalog> = { en: EN_CATALOG, es }

const KEYS = Object.keys(en) as MessageKey[]

/**
 * Keys whose Spanish is legitimately identical to their English: proper nouns, unit symbols, and
 * the handful of words the two languages spell the same. Everything else being identical means an
 * extraction that pasted English into `es.ts` and never came back.
 */
const SAME_IN_BOTH = new Set<MessageKey>([
  'app.brandLabel',
  'nav.plan',
  'route.plan',
  // Endonyms: the language picker names each option in its own language, in every locale.
  'locale.en',
  'locale.es',
  // Pure structure, no words: both languages put the unit in parentheses after the term.
  'field.withUnit',
  // "Core" is the word Spanish gyms use too; translating it to "zona media" would be less clear
  // to the reader than leaving the loanword alone. "Plan" and "Reps" are likewise the words used
  // in both, and "Reps" has a nav-width budget that "Repeticiones" would blow.
  'muscle.core',
  'plan.title',
  'session.reps',
  // The back-link to the Plan page, which is named "Plan" in both.
  'editor.backToPlan',
])

/**
 * Character budgets for strings living in chrome that cannot reflow. Measured in the face each
 * one is actually set in — the nav strip is Barlow Condensed 700 at 14px, where the four English
 * tabs fill their 320px row to within a pixel, so the Spanish four have no width to borrow.
 * A generous character count is a coarse proxy for a pixel width, but it is the guard that stops
 * `HISTORIAL` (219px, overflows) from replacing `DIARIO` (210px) in a later edit.
 */
const MAX_CHARS: Partial<Record<MessageKey, number>> = {
  // The nav strip, measured in Barlow Condensed 700 at 14px against a 320px row:
  // LOG/PLAN/EXERCISES/HISTORY is 215px and the row holds 216. HOY/PLAN/EJERCICIOS/DIARIO is
  // 210px; the same four with HISTORIAL is 219px and scrolls the page sideways.
  'nav.log': 4,
  'nav.plan': 4,
  'nav.exercises': 10,
  'nav.history': 7,
  // The primary action, in the same signage voice. ADD SET is 51px and AÑADIR is 45px; a literal
  // AÑADIR SERIE is 83px, on the one control the whole design points at.
  'log.addSet': 8,
  // Two buttons on one segmented row beside their label. 4 WKS/12 WKS is 160px, 4 SEM/12 SEM is
  // 154px, and the row has 288px at 320px viewport width.
  'history.window.4w': 6,
  'history.window.12w': 7,
}

function isPlural(value: unknown): value is PluralForms {
  return typeof value === 'object' && value !== null
}

function placeholders(value: string | PluralForms): string[] {
  const texts = typeof value === 'string' ? [value] : [value.one, value.other]
  const found = new Set<string>()
  for (const text of texts) for (const m of text.matchAll(/\{(\w+)\}/g)) found.add(m[1])
  return [...found].sort()
}

function entries(catalog: LocaleCatalog): Record<string, string | PluralForms> {
  return catalog.messages as unknown as Record<string, string | PluralForms>
}

describe.each(LOCALES.filter((locale) => locale !== 'en'))('%s catalog', (locale) => {
  const catalog = CATALOGS[locale]

  it('carries every English key', () => {
    const missing = KEYS.filter((key) => entries(catalog)[key] === undefined)
    expect(missing, `missing from ${locale}.ts: ${missing.join(', ')}`).toEqual([])
  })

  it('carries no key English does not have', () => {
    const known = new Set<string>(KEYS)
    const extra = Object.keys(entries(catalog)).filter((key) => !known.has(key))
    // An orphan is a rename that updated en.ts and left the old key behind here.
    expect(extra, `orphaned in ${locale}.ts: ${extra.join(', ')}`).toEqual([])
  })

  it('agrees with English on which keys are plurals', () => {
    const wrong = KEYS.filter((key) => isPlural(en[key]) !== isPlural(entries(catalog)[key]))
    expect(wrong, `plural shape differs: ${wrong.join(', ')}`).toEqual([])
  })

  it('uses the same placeholders in every form of every message', () => {
    const wrong = KEYS.filter((key) => {
      const mine = entries(catalog)[key]
      if (mine === undefined || isPlural(en[key]) !== isPlural(mine)) return false
      return placeholders(en[key]).join() !== placeholders(mine).join()
    })
    expect(wrong, `placeholders differ from English: ${wrong.join(', ')}`).toEqual([])
  })

  it('has both plural forms carrying the same placeholders as each other', () => {
    const wrong = KEYS.filter((key) => {
      const mine = entries(catalog)[key]
      if (!isPlural(mine)) return false
      // `{count}` vanishing from one form is invisible until someone logs exactly one set.
      return placeholders(mine.one).join() !== placeholders(mine.other).join()
    })
    expect(wrong, `one/other disagree on placeholders: ${wrong.join(', ')}`).toEqual([])
  })

  it('is actually translated', () => {
    const untranslated = KEYS.filter((key) => {
      if (SAME_IN_BOTH.has(key)) return false
      const mine = entries(catalog)[key]
      if (typeof mine !== typeof en[key]) return false
      return JSON.stringify(mine) === JSON.stringify(en[key])
    })
    expect(untranslated, `still English in ${locale}.ts: ${untranslated.join(', ')}`).toEqual([])
  })

  it('names only real exercises in its overrides', () => {
    const ids = new Set(EXERCISE_CATALOG.map((exercise) => exercise.id))
    const unknown = Object.keys(catalog.exercises).filter((id) => !ids.has(id))
    // A typo here is silent: the override is simply never looked up.
    expect(unknown, `not in EXERCISE_CATALOG: ${unknown.join(', ')}`).toEqual([])
  })

  it('names every exercise in the catalog', () => {
    // `exerciseName` falls back to the English name, so a gap here is a soft failure rather than
    // a broken screen — which is exactly why it needs a test. An exercise added to the catalog
    // and never translated would otherwise sit in English in a Spanish app indefinitely.
    const missing = EXERCISE_CATALOG.filter((exercise) => catalog.exercises[exercise.id] === undefined).map(
      (exercise) => exercise.id,
    )
    expect(missing, `untranslated in ${locale}.ts: ${missing.join(', ')}`).toEqual([])
  })
})

describe.each(LOCALES)('%s chrome budgets', (locale) => {
  const catalog = CATALOGS[locale]

  it('keeps every width-constrained string inside its budget', () => {
    const over: string[] = []
    for (const [key, max] of Object.entries(MAX_CHARS)) {
      const value = entries(catalog)[key]
      if (typeof value !== 'string' || max === undefined) continue
      if (value.length > max) over.push(`${key}="${value}" (${value.length} > ${max})`)
    }
    expect(over, `over budget in ${locale}: ${over.join('; ')}`).toEqual([])
  })
})

describe('English catalog', () => {
  it('ships no exercise overrides — the catalog entry is the English name', () => {
    expect(EN_CATALOG.exercises).toEqual({})
  })
})
