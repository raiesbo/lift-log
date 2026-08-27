import { useState } from 'react'
import { useSettingsStore } from '../store/settingsStore'
import './BodyweightSetting.css'

function BodyweightSetting() {
  const bodyweight = useSettingsStore((state) => state.bodyweight)
  const setBodyweight = useSettingsStore((state) => state.setBodyweight)
  const [draft, setDraft] = useState(bodyweight === null ? '' : String(bodyweight))

  function commit() {
    // Only a blank field clears the setting. A non-blank but unusable entry ('0', '-5', 'abc')
    // is rejected without touching the stored value — silently wiping it would zero out the
    // volume of every bodyweight set in the user's history.
    const parsed = draft.trim() === '' ? null : Number(draft)
    const isValid = parsed !== null && Number.isFinite(parsed) && parsed > 0
    const next = parsed === null || isValid ? parsed : bodyweight

    if (next !== bodyweight) setBodyweight(next)
    // Snap the field back to what is actually stored, so a rejected entry doesn't linger.
    setDraft(next === null ? '' : String(next))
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
            step="0.5"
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
          kg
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
