import { syncConfigured } from '../lib/api'
import { useT } from '../store/localeStore'
import { useSettingsStore } from '../store/settingsStore'
import BodyweightSetting from './BodyweightSetting'
import DataSettings from './DataSettings'
import LanguageSetting from './LanguageSetting'
import RestSetting from './RestSetting'
import StorageSetting from './StorageSetting'
import SyncSettings from './SyncSettings'
import ThemeSetting from './ThemeSetting'
import UnitSetting from './UnitSetting'

/*
 * Split out of `SettingsDrawer` so that backup, restore and the whole sync client — none of which
 * a launch needs — load with the drawer rather than with the app. The shell (backdrop, panel,
 * head, the slide) stays eager, because it is what the gear has to animate on the first tap.
 */
function SettingsDrawerBody() {
  const unit = useSettingsStore((state) => state.unit)
  const t = useT()

  return (
    <>
      <section>
        <h3>{t('settings.languageSection')}</h3>
        <LanguageSetting />
      </section>

      <section>
        <h3>{t('settings.units')}</h3>
        <UnitSetting />
      </section>

      <section>
        <h3>{t('settings.bodyweightSection')}</h3>
        {/* Keyed on the unit so a toggle re-seeds the field by remounting rather than by
            writing state from an effect. */}
        <BodyweightSetting key={unit} />
      </section>

      <section>
        <h3>{t('settings.restSection')}</h3>
        <RestSetting />
      </section>

      <section>
        <h3>{t('settings.appearance')}</h3>
        <ThemeSetting />
      </section>

      {syncConfigured() && (
        <section>
          <h3>{t('settings.account')}</h3>
          <SyncSettings />
        </section>
      )}

      <section>
        <h3>{t('settings.data')}</h3>
        <StorageSetting />
        <DataSettings />
      </section>
    </>
  )
}

export default SettingsDrawerBody
