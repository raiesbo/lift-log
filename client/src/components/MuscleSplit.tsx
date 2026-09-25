import { useMemo, useState } from 'react'
import type { DailyActivity } from '../lib/dailyActivity'
import { muscleKey } from '../lib/exerciseCatalog'
import { MUSCLE_VOLUME_WINDOWS, muscleVolumeBreakdown, windowStart } from '../lib/muscleVolume'
import { formatVolume } from '../lib/units'
import { todayISO } from '../lib/workoutDay'
import { useLocale, useT } from '../store/localeStore'
import { useSettingsStore } from '../store/settingsStore'
import './MuscleSplit.css'

/**
 * A group worth a real but tiny fraction rounds to `0%`, which reads as the zero that means
 * nothing happened. Those are different answers, so the small one gets its own form.
 */
function formatShare(share: number): string {
  const percent = Math.round(share * 100)
  return share > 0 && percent === 0 ? '<1%' : `${percent}%`
}

interface MuscleSplitProps {
  activityByDate: Map<string, DailyActivity>
}

function MuscleSplit({ activityByDate }: MuscleSplitProps) {
  const t = useT()
  const locale = useLocale()
  const unit = useSettingsStore((state) => state.unit)
  const bodyweight = useSettingsStore((state) => state.bodyweight)
  const [windowId, setWindowId] = useState(MUSCLE_VOLUME_WINDOWS[0].id)
  const selectedWindow = MUSCLE_VOLUME_WINDOWS.find((option) => option.id === windowId) ?? MUSCLE_VOLUME_WINDOWS[0]

  const slices = useMemo(
    () =>
      muscleVolumeBreakdown([...activityByDate.values()], windowStart(selectedWindow, todayISO()), (group) =>
        t(muscleKey(group)),
      ),
    [activityByDate, selectedWindow, t],
  )

  // Channels fill against the heaviest group rather than against the window total: across seven
  // groups every share is small, and a run of stubs compares far worse than a run that fills.
  const heaviest = slices[0]?.volume ?? 0
  const trained = slices.filter((slice) => slice.trained)
  const untrained = slices.filter((slice) => !slice.trained)
  const trainedAny = trained.length > 0
  const missingBodyweight = bodyweight === null && slices.some((slice) => slice.trained && slice.volume === 0)

  return (
    <section className="placard trend-placard muscle-split">
      <h2>
        {t('muscleSplit.title')} <span className="title-qualifier">· {t('muscleSplit.subtitle')}</span>
      </h2>

      <div className="window-switch">
        <span className="field-label stencil" id="muscle-split-window-label">
          {t('muscleSplit.window')}
        </span>
        <div className="segmented" role="group" aria-labelledby="muscle-split-window-label">
          {MUSCLE_VOLUME_WINDOWS.map((option) => (
            <button
              key={option.id}
              type="button"
              className={option.id === selectedWindow.id ? 'is-active' : ''}
              aria-pressed={option.id === selectedWindow.id}
              onClick={() => setWindowId(option.id)}
            >
              {t(`history.window.${option.id}`)}
            </button>
          ))}
        </div>
      </div>

      {trainedAny ? (
        <>
          <ul className="muscle-split-list">
            {trained.map((slice) => (
              <li key={slice.muscleGroup} className="muscle-split-row">
                <span className="muscle-split-name stencil">{t(muscleKey(slice.muscleGroup))}</span>
                <span className="muscle-split-figure">
                  <span className="muscle-split-share tabular">{formatShare(slice.share)}</span>
                  <span className="muscle-split-volume tabular">{formatVolume(slice.volume, unit)}</span>
                </span>

                {/* The figures are the content; the channel restates them, so a reader getting the
                    row as text rather than as a picture is not read the same number twice. */}
                <span className="muscle-split-trough" aria-hidden="true">
                  {/*
                    The app's one inline style. A fill proportion is geometry read off the data,
                    with no token or level behind it the way the heatmap's five steps have one.
                  */}
                  <span
                    className="muscle-split-fill"
                    style={{ transform: `scaleX(${heaviest > 0 ? slice.volume / heaviest : 0})` }}
                  />
                </span>
              </li>
            ))}
          </ul>

          {/*
            What was skipped is still the reading, so it is named in ink rather than left out —
            but as one line, not a row of empty channels each the height of a trained one. In a
            first week that was five of seven rows saying nothing five times.
          */}
          {untrained.length > 0 && (
            <p className="muscle-split-untrained">
              <span className="stencil field-label">{t('muscleSplit.notTrained')}</span>
              <span>
                {new Intl.ListFormat(locale, { type: 'conjunction' }).format(
                  untrained.map((slice) => t(muscleKey(slice.muscleGroup))),
                )}
              </span>
            </p>
          )}
        </>
      ) : (
        <p className="trend-empty">
          {t('muscleSplit.empty', { phrase: t(`history.window.${selectedWindow.id}.phrase`) })}
        </p>
      )}

      {missingBodyweight && (
        <p className="setting-hint">{t('muscleSplit.missingBodyweight')}</p>
      )}
    </section>
  )
}

export default MuscleSplit
