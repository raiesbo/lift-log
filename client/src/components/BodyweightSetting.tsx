import { useState } from 'react'
import { toISODate } from '../lib/date'
import { formatShortDate } from '../lib/formatDate'
import { formatNumber, toDisplayWeight, toStoredWeight, weightStep } from '../lib/units'
import { useLocale, useT } from '../store/localeStore'
import { useSettingsStore } from '../store/settingsStore'
import './BodyweightSetting.css'

/**
 * The quick way in: the number here is the latest weigh-in, and changing it logs today's. The full
 * log — past days, corrections, the trend — is History's `BodyweightLog`.
 */
function BodyweightSetting() {
  const t = useT()
  const locale = useLocale()
  const bodyweightLog = useSettingsStore((state) => state.bodyweightLog)
  const bodyweight = useSettingsStore((state) => state.bodyweight)
  const logBodyweight = useSettingsStore((state) => state.logBodyweight)
  const removeBodyweight = useSettingsStore((state) => state.removeBodyweight)
  const latest = bodyweightLog.at(-1) ?? null
  const unit = useSettingsStore((state) => state.unit)
  const shown = (kg: number | null) => (kg === null ? '' : formatNumber(toDisplayWeight(kg, unit)))
  /*
   * The draft is seeded once. The unit toggle sits directly above this field, so the number has
   * to follow it — but that re-seed is a *remount* (`SettingsDrawer` keys this on the unit),
   * not an effect: writing state from an effect to mirror a prop is the cascading render the
   * React Compiler refuses, and the same trap `Home.tsx`'s `?exercise` seed documents.
   */
  const [draft, setDraft] = useState(() => shown(bodyweight))

  function commit() {
    const today = toISODate(new Date())
    // Blank takes back today's weigh-in, and only today's: clearing a field in a settings drawer
    // must not reach into last month's log. A non-blank but unusable entry ('0', '-5', 'abc') is
    // rejected without touching anything.
    if (draft.trim() === '') {
      if (latest?.date === today) removeBodyweight(today)
    } else {
      const typed = Number(draft)
      // The field is read in the user's unit; the store is kilograms.
      if (Number.isFinite(typed) && typed > 0) {
        const next = toStoredWeight(typed, unit)
        if (next !== bodyweight) logBodyweight({ date: today, weight: next })
      }
    }
    // Snap the field back to what is actually stored, so a rejected entry doesn't linger.
    setDraft(shown(useSettingsStore.getState().bodyweight))
  }

  return (
    <div className="bodyweight-setting">
      <label className="setting-row">
        <span className="setting-row-label">{t('settings.bodyweight')}</span>
        <span className="bodyweight-input">
          <input
            className="control"
            type="number"
            inputMode="decimal"
            min="1"
            step={weightStep(unit)}
            placeholder="—"
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            onBlur={commit}
            onKeyDown={(event) => {
              if (event.key === 'Enter') {
                event.preventDefault()
                event.currentTarget.blur()
              }
            }}
          />
          {unit}
        </span>
      </label>

      <p className="setting-hint">
        {latest === null
          ? t('settings.bodyweightUnset')
          : t('settings.bodyweightSet', { date: formatShortDate(latest.date, locale) })}
      </p>
    </div>
  )
}

export default BodyweightSetting
