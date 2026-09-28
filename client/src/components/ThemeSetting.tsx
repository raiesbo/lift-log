import { useT } from '../store/localeStore'
import { useThemeStore } from '../store/themeStore'
import type { Theme } from '../store/themeStore'
import Segmented from './Segmented'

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
      <Segmented
        options={OPTIONS}
        value={theme}
        onChange={toggleTheme}
        label={(option) => t(LABEL_KEYS[option])}
        labelledBy="theme-setting-label"
      />
    </div>
  )
}

export default ThemeSetting
