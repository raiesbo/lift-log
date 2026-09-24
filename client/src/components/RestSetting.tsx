import { formatClock } from '../lib/restTimer'
import { useT } from '../store/localeStore'
import { REST_OPTIONS, useSettingsStore } from '../store/settingsStore'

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
      <div className="segmented is-dense" role="group" aria-labelledby="rest-setting-label">
        {REST_OPTIONS.map((option) => (
          <button
            key={option ?? 'off'}
            type="button"
            className={option === restSeconds ? 'is-active' : ''}
            aria-pressed={option === restSeconds}
            onClick={() => {
              if (option !== restSeconds) setRestSeconds(option)
            }}
          >
            {option === null ? t('settings.restOff') : formatClock(option)}
          </button>
        ))}
      </div>

      <p className="setting-hint">{t('settings.restHint')}</p>
    </div>
  )
}

export default RestSetting
