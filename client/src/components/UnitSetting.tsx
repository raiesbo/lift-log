import { WEIGHT_UNITS, type WeightUnit } from '../lib/units'
import { useT } from '../store/localeStore'
import { useSettingsStore } from '../store/settingsStore'

// Unit symbols, the same in every language.
const LABELS: Record<WeightUnit, string> = {
  kg: 'Kg',
  lb: 'Lb',
}

function UnitSetting() {
  const t = useT()
  const unit = useSettingsStore((state) => state.unit)
  const setUnit = useSettingsStore((state) => state.setUnit)

  return (
    <div className="unit-setting">
      <div className="setting-row">
        <span className="setting-row-label" id="unit-setting-label">
          {t('settings.weightUnit')}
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

      <p className="setting-hint">{t('settings.unitHint')}</p>
    </div>
  )
}

export default UnitSetting
