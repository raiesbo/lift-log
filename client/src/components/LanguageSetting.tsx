import { LOCALES, type Locale } from '../lib/i18n'
import { useLocale, useLocaleStore, useT } from '../store/localeStore'
import Segmented from './Segmented'

const LABEL_KEYS = { en: 'locale.en', es: 'locale.es' } as const satisfies Record<Locale, string>

function LanguageSetting() {
  const t = useT()
  const locale = useLocale()
  const setLocale = useLocaleStore((state) => state.setLocale)

  return (
    <div className="language-setting">
      <div className="setting-row">
        <span className="setting-row-label" id="language-setting-label">
          {t('settings.language')}
        </span>
        <Segmented
          options={LOCALES}
          value={locale}
          onChange={(option) => void setLocale(option)}
          label={(option) => t(LABEL_KEYS[option])}
          // Named in its own language, so it is legible to someone who cannot read the one the app
          // is currently in.
          lang={(option) => option}
          labelledBy="language-setting-label"
        />
      </div>

      <p className="setting-hint">{t('settings.languageHint')}</p>
    </div>
  )
}

export default LanguageSetting
