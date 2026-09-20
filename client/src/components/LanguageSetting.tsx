import { LOCALES, type Locale } from '../lib/i18n'
import { useLocale, useLocaleStore, useT } from '../store/localeStore'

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
        <div className="segmented" role="group" aria-labelledby="language-setting-label">
          {LOCALES.map((option) => (
            <button
              key={option}
              type="button"
              // The option names itself in its own language, so this button is legible to
              // someone who cannot read the language the app is currently in.
              lang={option}
              className={option === locale ? 'is-active' : ''}
              aria-pressed={option === locale}
              onClick={() => {
                if (option !== locale) void setLocale(option)
              }}
            >
              {t(LABEL_KEYS[option])}
            </button>
          ))}
        </div>
      </div>

      <p className="setting-hint">{t('settings.languageHint')}</p>
    </div>
  )
}

export default LanguageSetting
