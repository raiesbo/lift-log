import { useId, useRef, useState } from 'react'
import { Link } from 'react-router'
import { EQUIPMENT, MUSCLE_GROUPS, equipmentKey, muscleKey } from '../lib/exerciseCatalog'
import type { MessageKey, TParams } from '../lib/i18n'
import { useAnnouncement } from '../hooks/useAnnouncement'
import {
  CUSTOM_NAME_MAX_LENGTH,
  useCustomExerciseStore,
  type CustomExerciseInput,
} from '../store/customExerciseStore'
import { useT } from '../store/localeStore'
import type { CustomExercise } from '../types/workout'
import ExerciseImage from './ExerciseImage'
import HazardConfirm from './HazardConfirm'
import LiveAnnouncer from './LiveAnnouncer'
import { ChevronRightIcon, PencilIcon, PlusIcon, XIcon } from './icons'
import './CustomExercises.css'

const BLANK: CustomExerciseInput = { name: '', muscleGroup: 'chest', equipment: 'barbell' }

type Editing = { kind: 'closed' } | { kind: 'new' } | { kind: 'edit'; id: string }
type Status = { messageKey: MessageKey; params?: TParams } | null

interface EditorProps {
  initial: CustomExerciseInput
  submitLabel: string
  onSubmit: (input: CustomExerciseInput) => Promise<MessageKey | null>
  onCancel: () => void
}

/** Name, muscle and equipment — the three things a catalog entry is made of, and nothing more. */
function CustomExerciseEditor({ initial, submitLabel, onSubmit, onCancel }: EditorProps) {
  const t = useT()
  const [draft, setDraft] = useState(initial)
  const [error, setError] = useState<MessageKey | null>(null)
  const [saving, setSaving] = useState(false)
  const errorId = useId()

  function update(patch: Partial<CustomExerciseInput>) {
    setDraft((current) => ({ ...current, ...patch }))
    setError(null)
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault()
    setSaving(true)
    const failure = await onSubmit(draft)
    setSaving(false)
    // Kept open on a refusal: the fields are the only place the half-made exercise exists.
    setError(failure)
  }

  return (
    <form
      className="custom-exercise-form"
      noValidate
      onSubmit={handleSubmit}
      onKeyDown={(event) => {
        if (event.key === 'Escape') onCancel()
      }}
    >
      <label className="custom-exercise-field">
        <span className="field-label">{t('customExercises.name')}</span>
        <input
          className="control"
          type="text"
          maxLength={CUSTOM_NAME_MAX_LENGTH}
          value={draft.name}
          onChange={(event) => update({ name: event.target.value })}
          aria-invalid={error !== null || undefined}
          aria-describedby={error ? errorId : undefined}
          autoFocus
        />
      </label>

      <div className="custom-exercise-row">
        <label className="custom-exercise-field">
          <span className="field-label">{t('customExercises.muscle')}</span>
          <select
            className="control"
            value={draft.muscleGroup}
            onChange={(event) => update({ muscleGroup: event.target.value as CustomExerciseInput['muscleGroup'] })}
          >
            {MUSCLE_GROUPS.map((group) => (
              <option key={group} value={group}>
                {t(muscleKey(group))}
              </option>
            ))}
          </select>
        </label>

        <label className="custom-exercise-field">
          <span className="field-label">{t('customExercises.equipment')}</span>
          <select
            className="control"
            value={draft.equipment}
            onChange={(event) => update({ equipment: event.target.value as CustomExerciseInput['equipment'] })}
          >
            {EQUIPMENT.map((equipment) => (
              <option key={equipment} value={equipment}>
                {t(equipmentKey(equipment))}
              </option>
            ))}
          </select>
        </label>
      </div>

      {/* The choices that change what a logged number means, so each is said before it is made. */}
      {draft.equipment === 'bodyweight' && <p className="setting-hint">{t('customExercises.bodyweightHint')}</p>}
      {draft.equipment === 'assisted-machine' && <p className="setting-hint">{t('customExercises.assistedHint')}</p>}

      {error && (
        <p className="field-error" role="alert" id={errorId}>
          {t(error)}
        </p>
      )}

      <div className="custom-exercise-actions">
        <button type="submit" className="btn is-primary" disabled={saving}>
          {submitLabel}
        </button>
        <button type="button" className="btn is-quiet" onClick={onCancel}>
          {t('customExercises.cancel')}
        </button>
      </div>
    </form>
  )
}

/**
 * The lifter's own exercises, on the library page: where they are made, corrected and removed.
 * Once made, each one also sits in its muscle's group beside the catalog's and in every picker —
 * this section is for managing them, not the only place they appear.
 *
 * Shut by default like the groups: open, it would push the whole library down by a form's height
 * for something most visits do not come for. The count on its head says whether there is anything
 * inside.
 */
function CustomExercises() {
  const t = useT()
  const exercises = useCustomExerciseStore((state) => state.exercises)
  const addExercise = useCustomExerciseStore((state) => state.addExercise)
  const updateExercise = useCustomExerciseStore((state) => state.updateExercise)
  const removeExercise = useCustomExerciseStore((state) => state.removeExercise)
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState<Editing>({ kind: 'closed' })
  const [armedId, setArmedId] = useState<string | null>(null)
  const [status, setStatus] = useState<Status>(null)
  const { message, announce } = useAnnouncement()
  const addButton = useRef<HTMLButtonElement>(null)

  function closeEditor() {
    setEditing({ kind: 'closed' })
    // Back to where the lifter came from, rather than to the top of the document.
    requestAnimationFrame(() => addButton.current?.focus())
  }

  async function handleAdd(input: CustomExerciseInput): Promise<MessageKey | null> {
    const result = await addExercise(input)
    if (!result.ok) return result.messageKey
    const name = input.name.trim()
    setStatus({ messageKey: 'customExercises.added', params: { exercise: name } })
    announce(t('customExercises.added', { exercise: name }))
    closeEditor()
    return null
  }

  async function handleUpdate(id: string, input: CustomExerciseInput): Promise<MessageKey | null> {
    const result = await updateExercise(id, input)
    if (!result.ok) return result.messageKey
    const name = input.name.trim()
    setStatus({ messageKey: 'customExercises.saved', params: { exercise: name } })
    announce(t('customExercises.saved', { exercise: name }))
    closeEditor()
    return null
  }

  async function handleRemove(exercise: CustomExercise) {
    setArmedId(null)
    const result = await removeExercise(exercise.id)
    if (result.ok) {
      setStatus({ messageKey: 'customExercises.removed', params: { exercise: exercise.name } })
      announce(t('customExercises.removed', { exercise: exercise.name }))
    } else if (result.inUse !== undefined) {
      setStatus({ messageKey: 'customExercises.inUse', params: { exercise: exercise.name, count: result.inUse } })
      announce(t('customExercises.inUse', { exercise: exercise.name, count: result.inUse }))
    } else {
      setStatus({ messageKey: result.messageKey })
      announce(t(result.messageKey))
    }
  }

  return (
    <>
      {/* Outside the `<details>`: a closed one hides its content, live region included, and
          `<summary>` has to be its first child. */}
      <LiveAnnouncer message={message} />
      <details
        className="card exercise-library-group custom-exercises"
        open={open}
        onToggle={(event) => setOpen(event.currentTarget.open)}
      >
        <summary className="exercise-library-summary">
          <ChevronRightIcon size={16} />
          <h2>{t('customExercises.title')}</h2>
          <span className="exercise-library-count">{exercises.length}</span>
        </summary>

        <div className="custom-exercises-body">
          {exercises.length === 0 && editing.kind === 'closed' && (
            <p className="setting-hint custom-exercises-empty">{t('customExercises.empty')}</p>
          )}

          {exercises.length > 0 && (
            <ul className="custom-exercise-list">
              {exercises.map((exercise) =>
                editing.kind === 'edit' && editing.id === exercise.id ? (
                  <li key={exercise.id} className="is-editing">
                    <CustomExerciseEditor
                      initial={{ name: exercise.name, muscleGroup: exercise.muscleGroup, equipment: exercise.equipment }}
                      submitLabel={t('customExercises.save')}
                      onSubmit={(input) => handleUpdate(exercise.id, input)}
                      onCancel={closeEditor}
                    />
                  </li>
                ) : (
                  <li key={exercise.id}>
                    <Link className="custom-exercise-link" to={`/?exercise=${encodeURIComponent(exercise.id)}`}>
                      <ExerciseImage exerciseTypeId={exercise.id} size="sm" />
                      <span className="custom-exercise-text">
                        <span className="custom-exercise-name">{exercise.name}</span>
                        <span className="custom-exercise-meta">
                          {t(muscleKey(exercise.muscleGroup))} · {t(equipmentKey(exercise.equipment))}
                        </span>
                      </span>
                    </Link>

                    {armedId === exercise.id ? (
                      <HazardConfirm
                        className="custom-exercise-confirm"
                        striped={false}
                        confirmLabel={t('customExercises.delete')}
                        cancelLabel={t('customExercises.cancel')}
                        onConfirm={() => handleRemove(exercise)}
                        onCancel={() => setArmedId(null)}
                      />
                    ) : (
                      <>
                        <button
                          type="button"
                          className="icon-button"
                          aria-label={t('customExercises.edit', { exercise: exercise.name })}
                          onClick={() => {
                            setStatus(null)
                            setArmedId(null)
                            setEditing({ kind: 'edit', id: exercise.id })
                          }}
                        >
                          <PencilIcon />
                        </button>
                        {/* Two taps, unlike removing a set: this also takes it out of every routine
                            that lists it, which the lifter did not type here and cannot see. */}
                        <button
                          type="button"
                          className="icon-button"
                          aria-label={t('customExercises.remove', { exercise: exercise.name })}
                          onClick={() => {
                            setStatus(null)
                            setArmedId(exercise.id)
                          }}
                        >
                          <XIcon />
                        </button>
                      </>
                    )}
                  </li>
                ),
              )}
            </ul>
          )}

          {editing.kind === 'new' ? (
            <CustomExerciseEditor
              initial={BLANK}
              submitLabel={t('customExercises.create')}
              onSubmit={handleAdd}
              onCancel={closeEditor}
            />
          ) : (
            <button
              ref={addButton}
              type="button"
              className="btn custom-exercises-add"
              onClick={() => {
                setStatus(null)
                setArmedId(null)
                setEditing({ kind: 'new' })
              }}
            >
              <PlusIcon />
              {t('customExercises.add')}
            </button>
          )}

          {status && <p className="setting-hint">{t(status.messageKey, status.params)}</p>}
        </div>
      </details>
    </>
  )
}

export default CustomExercises
