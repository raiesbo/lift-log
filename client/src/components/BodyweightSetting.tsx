import { useState } from 'react'
import { formatNumber, toDisplayWeight, toStoredWeight, weightStep } from '../lib/units'
import { useSettingsStore } from '../store/settingsStore'
import './BodyweightSetting.css'

function BodyweightSetting() {
  const bodyweight = useSettingsStore((state) => state.bodyweight)
  const setBodyweight = useSettingsStore((state) => state.setBodyweight)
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
    // Only a blank field clears the setting. A non-blank but unusable entry ('0', '-5', 'abc')
    // is rejected without touching the stored value — silently wiping it would zero out the
    // volume of every bodyweight set in the user's history.
    const typed = draft.trim() === '' ? null : Number(draft)
    const isValid = typed !== null && Number.isFinite(typed) && typed > 0
    // The field is read in the user's unit; the store is kilograms.
    const parsed = isValid ? toStoredWeight(typed, unit) : null
    const next = typed === null || isValid ? parsed : bodyweight

    if (next !== bodyweight) setBodyweight(next)
    // Snap the field back to what is actually stored, so a rejected entry doesn't linger.
    setDraft(shown(next))
  }

  return (
    <div className="bodyweight-setting">
      <label className="setting-row">
        <span className="setting-row-label">Your bodyweight</span>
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
        {bodyweight === null
          ? 'Set this to include push-ups, planks and other bodyweight exercises in your volume. Until then they count as zero.'
          : 'Used to calculate volume for bodyweight exercises. Applies to your whole history, not just future workouts.'}
      </p>
    </div>
  )
}

export default BodyweightSetting
