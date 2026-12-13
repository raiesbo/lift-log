import { describe, expect, it } from 'vitest'
import { EXERCISE_CATALOG } from '../../data/exercises'
import { en } from './messages/en'
import { es } from './messages/es'
import { EN_CATALOG } from './index'
import { LOCALES } from './types'
import type { LocaleCatalog, MessageKey, PluralForms } from './types'

/*
 * Stands in for the component tests this project does not have. `tsc` catches a key missing from
 * a catalog; nothing else catches a placeholder dropped from one form of a plural, a Spanish
 * string left in English, or a nav tab that outgrew the width it has to fit in.
 *
 * Weakening a case here is not a refactor.
 */

const CATALOGS: Record<string, LocaleCatalog> = { en: EN_CATALOG, es }

const KEYS = Object.keys(en) as MessageKey[]

/** Keys whose Spanish is legitimately identical. Everything else matching means an extraction
 *  that pasted English into `es.ts` and never came back. */
const SAME_IN_BOTH = new Set<MessageKey>([
  'app.brandLabel',
  'nav.plan',
  'route.plan',
  // Endonyms: the language picker names each option in its own language, in every locale.
  'locale.en',
  'locale.es',
  // Pure structure, no words: the unit in parentheses after the term.
  'field.withUnit',
  // "Core" is the word Spanish gyms use too; translating it to "zona media" would be less clear
  // to the reader than leaving the loanword alone. "Plan" and "Reps" are likewise the words used
  // in both, and "Reps" has a nav-width budget that "Repeticiones" would blow.
  'muscle.core',
  'plan.title',
  'session.reps',
  // The back-link to the Plan page, which is named "Plan" in both.
  'editor.backToPlan',
  // "PR" is what Spanish-speaking gyms say too; the spoken label beside it is translated.
  'records.tag',
  // The same loanword, for the same reason, as the qualifier on an estimate-only record.
  'records.e1rmShort',
  // "5RM" is the gym notation in Spanish too.
  'records.repMaxShort',
  // Pure structure, no words: a week's volume, then its workouts.
  'trends.weekValue',
])

/**
 * Character budgets for chrome that cannot reflow — a coarse proxy for the measured pixel widths
 * in the comments below, but enough to stop a translation silently outgrowing the box it sits in.
 */
const MAX_CHARS: Partial<Record<MessageKey, number>> = {
  // Tab bar labels, Geist 500 at 12px under an icon: each tab has ~70px at 320px. `Ejercicios` is the
  // widest at 54px; `Diario` was chosen when the four shared one 216px strip and is kept as the settled term.
  'nav.log': 4,
  'nav.plan': 4,
  'nav.exercises': 10,
  'nav.history': 7,
  // The primary action stays short in both languages: `Añadir`, not a literal `Añadir serie`.
  'log.addSet': 8,
  // Two buttons on one row: EN 160px, ES 154px, and the row has 288px at 320px.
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
    expect(unknown, `not in EXERCISE_CATALOG: ${unknown.join(', ')}`).toEqual([])
  })

  it('names every exercise in the catalog', () => {
    // The fallback is silent, which is exactly why this needs a test.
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
