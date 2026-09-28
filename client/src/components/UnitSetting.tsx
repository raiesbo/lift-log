import { WEIGHT_UNITS, type WeightUnit } from '../lib/units'
import { useT } from '../store/localeStore'
import { useSettingsStore } from '../store/settingsStore'
import Segmented from './Segmented'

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
        <Segmented
          options={WEIGHT_UNITS}
          value={unit}
          onChange={setUnit}
          label={(option) => LABELS[option]}
          labelledBy="unit-setting-label"
        />
      </div>

      <p className="setting-hint">{t('settings.unitHint')}</p>
    </div>
  )
}

export default UnitSetting
