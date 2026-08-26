import { useThemeStore } from '../store/themeStore'
import type { Theme } from '../store/themeStore'
import './ThemeSetting.css'

const OPTIONS: { value: Theme; label: string }[] = [
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
]

function ThemeSetting() {
  const { theme, toggleTheme } = useThemeStore()

  return (
    <div className="setting-row">
      <span className="setting-row-label" id="theme-setting-label">
        Theme
      </span>
      <div className="theme-segmented" role="group" aria-labelledby="theme-setting-label">
        {OPTIONS.map((option) => (
          <button
            key={option.value}
            type="button"
            className={option.value === theme ? 'is-active' : ''}
            aria-pressed={option.value === theme}
            onClick={() => {
              if (option.value !== theme) toggleTheme()
            }}
          >
            {option.label}
          </button>
        ))}
      </div>
    </div>
  )
}

export default ThemeSetting
