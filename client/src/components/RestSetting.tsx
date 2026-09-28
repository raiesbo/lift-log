import { formatClock } from '../lib/restTimer'
import { useT } from '../store/localeStore'
import { REST_OPTIONS, useSettingsStore } from '../store/settingsStore'
import Segmented from './Segmented'

function RestSetting() {
  const t = useT()
  const restSeconds = useSettingsStore((state) => state.restSeconds)
  const setRestSeconds = useSettingsStore((state) => state.setRestSeconds)

  return (
    <div className="rest-setting">
      {/* Stacked rather than one row: five options beside a label do not fit at 320px. */}
      <span className="setting-row-label" id="rest-setting-label">
        {t('settings.restTimer')}
      </span>
      <Segmented
        dense
        options={REST_OPTIONS}
        value={restSeconds}
        onChange={setRestSeconds}
        label={(option) => (option === null ? t('settings.restOff') : formatClock(option))}
        labelledBy="rest-setting-label"
      />

      <p className="setting-hint">{t('settings.restHint')}</p>
    </div>
  )
}

export default RestSetting
