import { useMemo, useRef, useState } from 'react'
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { roundTicks, timeAxis } from '../lib/axisTicks'
import { bodyweightOn } from '../lib/bodyweight'
import { addDays, isValidISODate, parseISODate } from '../lib/date'
import { formatShortDate } from '../lib/formatDate'
import type { MessageKey } from '../lib/i18n'
import { WRITE_FAILED } from '../lib/storageError'
import { formatNumber, formatSigned, formatWeight, toDisplayWeight, toStoredWeight, weightStep } from '../lib/units'
import { todayISO } from '../lib/workoutDay'
import { useAnnouncement } from '../hooks/useAnnouncement'
import { useLocale, useT } from '../store/localeStore'
import { useSettingsStore } from '../store/settingsStore'
import { GRID_STROKE, PRIMARY_LINE, TOOLTIP, X_AXIS, Y_AXIS, timeTickLabel } from './chartStyle'
import FigureSummary, { type Figure } from './FigureSummary'
import LiveAnnouncer from './LiveAnnouncer'
import SeriesTable from './SeriesTable'
import { XIcon } from './icons'
import './BodyweightLog.css'

const RECENT_ROWS = 7
const CHANGE_WINDOW_DAYS = 30

/**
 * The weigh-in log: a form for any day up to today, the trend, and the recent entries. Every
 * weigh-in also changes the volume of the bodyweight sets lifted from that day on, which is why
 * History refetches its activity when this log changes.
 *
 * Correcting an entry is re-logging its day — one weigh-in per day, so the form overwrites — and
 * tapping a row loads it into the form to make that one tap and one edit.
 */
function BodyweightLog() {
  const t = useT()
  const locale = useLocale()
  const unit = useSettingsStore((state) => state.unit)
  const log = useSettingsStore((state) => state.bodyweightLog)
  const logBodyweight = useSettingsStore((state) => state.logBodyweight)
  const removeBodyweight = useSettingsStore((state) => state.removeBodyweight)
  const today = todayISO()

  const [date, setDate] = useState(today)
  const [weight, setWeight] = useState('')
  // `write` is a refused save rather than a field that is wrong, so it marks neither input.
  const [error, setError] = useState<{ field: 'date' | 'weight' | 'write'; messageKey: MessageKey } | null>(null)
  const [showAll, setShowAll] = useState(false)
  const { message, announce } = useAnnouncement()
  const weightInput = useRef<HTMLInputElement>(null)

  const latest = log.at(-1) ?? null
  // A change needs a weigh-in at or before the start of the window; with none, "since" would be
  // measured from a number the lifter never recorded for that day.
  const windowStart = addDays(today, -CHANGE_WINDOW_DAYS)
  const change = latest && log[0].date <= windowStart ? latest.weight - (bodyweightOn(log, windowStart) ?? latest.weight) : null
  const summary: Figure[] = []
  if (latest) {
    summary.push({
      term: t('bodyweightLog.latest'),
      value: formatWeight(latest.weight, unit),
      note: formatShortDate(latest.date, locale),
    })
  }
  if (change !== null) {
    summary.push({
      term: t('bodyweightLog.change', { days: CHANGE_WINDOW_DAYS }),
      value: formatSigned(change, (kg) => formatWeight(kg, unit)),
    })
  }

  const chartData = useMemo(
    () =>
      log.map((entry) => ({
        date: entry.date,
        time: parseISODate(entry.date).getTime(),
        weight: toDisplayWeight(entry.weight, unit),
      })),
    [log, unit],
  )
  // Scaled by date like the progress chart: weigh-ins are irregular, and spaced one step apart a
  // fortnight's gap read the same as a day's. It runs to today, so a stale reading looks stale.
  const timeScale = useMemo(() => timeAxis(log[0]?.date ?? today, today), [log, today])
  const timeLabel = timeTickLabel(locale)
  const weightTicks = useMemo(() => {
    const weights = chartData.map((point) => point.weight)
    return weights.length === 0 ? [] : roundTicks(Math.min(...weights) - 0.5, Math.max(...weights) + 0.5)
  }, [chartData])
  const newestFirst = useMemo(() => [...log].reverse(), [log])
  const rows = showAll ? newestFirst : newestFirst.slice(0, RECENT_ROWS)

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault()
    if (!isValidISODate(date) || date > today) {
      setError({ field: 'date', messageKey: 'bodyweightLog.badDate' })
      return
    }
    const typed = Number(weight)
    const kg = toStoredWeight(typed, unit)
    // Checked after the conversion, which rounds: a weight too small to store is not one to log.
    if (weight.trim() === '' || !Number.isFinite(typed) || kg <= 0) {
      setError({ field: 'weight', messageKey: 'bodyweightLog.badWeight' })
      return
    }

    // The fields are left as typed: they are the only place the weigh-in still exists.
    if (!logBodyweight({ date, weight: kg })) {
      setError({ field: 'write', messageKey: WRITE_FAILED })
      announce(t(WRITE_FAILED))
      return
    }
    announce(t('bodyweightLog.logged', { weight: formatWeight(kg, unit), date: formatShortDate(date, locale) }))
    setWeight('')
    setError(null)
  }

  function selectEntry(entryDate: string, kg: number) {
    setDate(entryDate)
    setWeight(formatNumber(toDisplayWeight(kg, unit)))
    setError(null)
    weightInput.current?.focus()
  }

  function removeEntry(entryDate: string) {
    if (!removeBodyweight(entryDate)) {
      announce(t(WRITE_FAILED))
      return
    }
    announce(t('bodyweightLog.removed', { date: formatShortDate(entryDate, locale) }))
  }

  const dateError = error?.field === 'date'
  const weightError = error?.field === 'weight'

  return (
    <section className="placard trend-placard bodyweight-log">
      {/* The heading first: `.placard > h2:first-child` is what makes it a head strip, and with the
          announcer ahead of it this was the one panel on History drawn without one. */}
      <h2>{t('bodyweightLog.title')}</h2>
      <LiveAnnouncer message={message} />

      {summary.length > 0 ? (
        <FigureSummary figures={summary} />
      ) : (
        <p className="setting-hint bodyweight-empty">{t('bodyweightLog.empty')}</p>
      )}

      {/* Beside the figures it draws, ahead of the form: the reading first, then the way to add to it. */}
      {chartData.length >= 2 && (
        <>
          <SeriesTable
            caption={t('bodyweightLog.caption')}
            valueHeading={t('bodyweightLog.weight')}
            rows={chartData.map((point) => ({
              key: point.date,
              label: formatShortDate(point.date, locale),
              value: `${formatNumber(point.weight)}${unit}`,
            }))}
          />
          {/* The picture, restating the table above it — see `SeriesTable`. */}
          <div aria-hidden="true" className="bodyweight-chart">
            <ResponsiveContainer width="100%" height={160}>
              <LineChart data={chartData}>
                <CartesianGrid stroke={GRID_STROKE} vertical={false} />
                <XAxis
                  {...X_AXIS}
                  dataKey="time"
                  type="number"
                  scale="time"
                  domain={timeScale.domain}
                  ticks={timeScale.ticks}
                  tickFormatter={timeLabel}
                />
                {/* Fitted to the data rather than from zero: a bodyweight moves a few percent, and
                    against a zero baseline that is a flat line. */}
                <YAxis
                  {...Y_AXIS}
                  domain={[weightTicks[0], weightTicks[weightTicks.length - 1]]}
                  ticks={weightTicks}
                  tickFormatter={(value) => formatNumber(Number(value), 0)}
                />
                <Tooltip
                  {...TOOLTIP}
                  labelFormatter={timeLabel}
                  formatter={(value) => [`${formatNumber(Number(value))}${unit}`, t('bodyweightLog.weight')]}
                />
                <Line {...PRIMARY_LINE} dataKey="weight" />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </>
      )}

      <form className="bodyweight-form" noValidate onSubmit={handleSubmit}>
        <div className="bodyweight-form-row">
          <label className="bodyweight-field">
            <span className="stencil field-label">{t('bodyweightLog.date')}</span>
            <input
              className="control"
              type="date"
              max={today}
              value={date}
              onChange={(event) => {
                setDate(event.target.value)
                setError(null)
              }}
              aria-invalid={dateError || undefined}
              aria-describedby={dateError ? 'bodyweight-error' : undefined}
            />
          </label>
          <label className="bodyweight-field">
            <span className="stencil field-label">{t('field.withUnit', { term: t('bodyweightLog.weight'), unit })}</span>
            <input
              ref={weightInput}
              className="control"
              type="number"
              inputMode="decimal"
              min="0"
              step={weightStep(unit)}
              placeholder="—"
              value={weight}
              onChange={(event) => {
                setWeight(event.target.value)
                setError(null)
              }}
              aria-invalid={weightError || undefined}
              aria-describedby={weightError ? 'bodyweight-error' : undefined}
            />
          </label>
        </div>

        {error && (
          <p className="field-error" role="alert" id="bodyweight-error">
            {t(error.messageKey)}
          </p>
        )}

        <button type="submit" className="btn is-primary bodyweight-submit">
          {t('bodyweightLog.submit')}
        </button>
      </form>

      {rows.length > 0 && (
        <ul className="bodyweight-entries">
          {rows.map((entry) => (
            <li key={entry.date}>
              <button
                type="button"
                className="bodyweight-entry"
                onClick={() => selectEntry(entry.date, entry.weight)}
                aria-label={t('bodyweightLog.edit', {
                  date: formatShortDate(entry.date, locale),
                  weight: formatWeight(entry.weight, unit),
                })}
              >
                <span className="bodyweight-entry-date">{formatShortDate(entry.date, locale)}</span>
                <span className="bodyweight-entry-weight">{formatWeight(entry.weight, unit)}</span>
              </button>
              <button
                type="button"
                className="icon-button"
                onClick={() => removeEntry(entry.date)}
                aria-label={t('bodyweightLog.remove', { date: formatShortDate(entry.date, locale) })}
              >
                <XIcon />
              </button>
            </li>
          ))}
        </ul>
      )}

      {newestFirst.length > RECENT_ROWS && (
        <button type="button" className="btn is-quiet bodyweight-more" onClick={() => setShowAll((current) => !current)}>
          {showAll ? t('bodyweightLog.showRecent') : t('bodyweightLog.showAll', { count: newestFirst.length })}
        </button>
      )}
    </section>
  )
}

export default BodyweightLog
