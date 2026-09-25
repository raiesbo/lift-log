import { useEffect, useState } from 'react'
import { formatShortDate } from '../lib/formatDate'
import { formatLoad } from '../lib/load'
import { formatWeight } from '../lib/units'
import { useHistoryStore } from '../store/historyStore'
import { useExerciseName, useLocale, useT } from '../store/localeStore'
import { useSettingsStore } from '../store/settingsStore'
import { ChevronRightIcon } from './icons'
import './RecordBoard.css'

/** A phone screen of rows. Past it the board is an index to scroll, not a reading to take in. */
const FOLDED_ROWS = 6

/**
 * The gym's record board: one line per exercise ever trained, most recently improved first. It is
 * the index into the progress chart rather than a second copy of it — a row names the best and
 * the day, and tapping it opens the chart that shows how the lifter got there.
 *
 * Drawn in ink, not signal. On the board a record is a value to read; the yellow belongs to the
 * moment a set becomes one, on the row where it was logged.
 */
function RecordBoard({ onSelectExercise }: { onSelectExercise: (exerciseTypeId: string) => void }) {
  const t = useT()
  const locale = useLocale()
  const exerciseName = useExerciseName()
  const unit = useSettingsStore((state) => state.unit)
  const board = useHistoryStore((state) => state.recordBoard)
  const loadRecordBoard = useHistoryStore((state) => state.loadRecordBoard)
  const [showAll, setShowAll] = useState(false)
  const bodyweightTerm = t('load.bodyweightTerm')

  useEffect(() => {
    loadRecordBoard()
  }, [loadRecordBoard])

  if (!board || board.length === 0) return null

  const rows = showAll ? board : board.slice(0, FOLDED_ROWS)

  return (
    <section className="placard record-board">
      <h2>{t('records.board')}</h2>

      <ul className="record-board-list">
        {rows.map(({ exerciseTypeId, best, e1rm }) => (
          <li key={exerciseTypeId}>
            <button type="button" className="record-board-row" onClick={() => onSelectExercise(exerciseTypeId)}>
              <span className="record-board-name">{exerciseName(exerciseTypeId)}</span>
              <span className="record-board-figure">
                {formatLoad(exerciseTypeId, best.weight, unit, bodyweightTerm)} × {best.reps}
              </span>
              <span className="record-board-date">{formatShortDate(best.date, locale)}</span>
              {/* The date on the left is the best set's. An estimate set on another day says so, or
                  it reads as the same session's. */}
              {e1rm && (
                <span className="record-board-estimate">
                  {t('records.e1rmShort')} {formatWeight(e1rm.value, unit)}
                  {e1rm.date !== best.date && ` · ${formatShortDate(e1rm.date, locale)}`}
                </span>
              )}
              <ChevronRightIcon />
            </button>
          </li>
        ))}
      </ul>

      {board.length > FOLDED_ROWS && (
        <button
          type="button"
          className="btn is-quiet record-board-more"
          aria-expanded={showAll}
          onClick={() => setShowAll((current) => !current)}
        >
          {showAll ? t('records.showFewer') : t('records.showAll', { count: board.length })}
        </button>
      )}
    </section>
  )
}

export default RecordBoard
