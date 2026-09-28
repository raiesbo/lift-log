import type { ReactNode } from 'react'
import './HazardConfirm.css'

interface HazardConfirmProps {
  confirmLabel: string
  cancelLabel: string
  onConfirm: () => void
  onCancel: () => void
  /** Only the commit: backing out is always possible. */
  disabled?: boolean
  /** Drops the striping, for a list row too tight to carry the zone. */
  striped?: boolean
  className?: string
  /** What is about to be destroyed, on its own line under the buttons. */
  children?: ReactNode
}

/**
 * The armed half of a destructive action — the red commit and the way back, in the zone the
 * hazard striping marks. The button that arms it stays with the caller, whose state decides which
 * of its actions is the armed one.
 */
function HazardConfirm({
  confirmLabel,
  cancelLabel,
  onConfirm,
  onCancel,
  disabled,
  striped = true,
  className,
  children,
}: HazardConfirmProps) {
  const classes = ['hazard-confirm', striped ? 'hazard-zone' : null, className].filter(Boolean).join(' ')

  return (
    <div className={classes}>
      <button type="button" className="btn is-danger" disabled={disabled} onClick={onConfirm}>
        {confirmLabel}
      </button>
      <button type="button" className="btn is-quiet" onClick={onCancel}>
        {cancelLabel}
      </button>
      {children}
    </div>
  )
}

export default HazardConfirm
