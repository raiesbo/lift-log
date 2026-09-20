import { useT } from '../store/localeStore'
import { useThemeStore } from '../store/themeStore'
import type { Theme } from '../store/themeStore'

const LABEL_KEYS = { light: 'theme.light', dark: 'theme.dark' } as const satisfies Record<Theme, string>
const OPTIONS: Theme[] = ['light', 'dark']

function ThemeSetting() {
  const t = useT()
  const { theme, toggleTheme } = useThemeStore()

  return (
    <div className="setting-row">
      <span className="setting-row-label" id="theme-setting-label">
        {t('settings.theme')}
      </span>
      <div className="segmented" role="group" aria-labelledby="theme-setting-label">
        {OPTIONS.map((option) => (
          <button
            key={option}
            type="button"
            className={option === theme ? 'is-active' : ''}
            aria-pressed={option === theme}
            onClick={() => {
              if (option !== theme) toggleTheme()
            }}
          >
            {t(LABEL_KEYS[option])}
          </button>
        ))}
      </div>
    </div>
  )
}

export default ThemeSetting
