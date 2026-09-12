import { WEIGHT_UNITS, type WeightUnit } from '../lib/units'
import { useSettingsStore } from '../store/settingsStore'

const LABELS: Record<WeightUnit, string> = {
  kg: 'Kg',
  lb: 'Lb',
}

function UnitSetting() {
  const unit = useSettingsStore((state) => state.unit)
  const setUnit = useSettingsStore((state) => state.setUnit)

  return (
    <div className="unit-setting">
      <div className="setting-row">
        <span className="setting-row-label" id="unit-setting-label">
          Weight unit
        </span>
        <div className="segmented" role="group" aria-labelledby="unit-setting-label">
          {WEIGHT_UNITS.map((option) => (
            <button
              key={option}
              type="button"
              className={option === unit ? 'is-active' : ''}
              aria-pressed={option === unit}
              onClick={() => {
                if (option !== unit) setUnit(option)
              }}
            >
              {LABELS[option]}
            </button>
          ))}
        </div>
      </div>

      <p className="setting-hint">
        Changes how weights are shown and entered. Nothing is rewritten — your log is stored once
        and read in whichever unit you pick, so you can switch back any time.
      </p>
    </div>
  )
}

export default UnitSetting
