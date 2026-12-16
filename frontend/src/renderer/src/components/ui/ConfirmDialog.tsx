import React, { useEffect, useRef } from 'react'
import { Button } from './Button'

interface ConfirmDialogProps {
  open: boolean
  title: string
  description: string
  confirmLabel: string
  cancelLabel: string
  confirmVariant?: 'primary' | 'danger'
  onConfirm: () => void
  onCancel: () => void
}

/* Modal confirmation dialog with two action buttons */
export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel,
  cancelLabel,
  confirmVariant = 'danger',
  onConfirm,
  onCancel
}: ConfirmDialogProps): React.JSX.Element | null {
  const cancelBtnRef = useRef<HTMLButtonElement>(null)
  const confirmBtnRef = useRef<HTMLButtonElement>(null)

  /* Focus management, Escape dismissal, and Tab focus trap while dialog is open */
  useEffect(() => {
    if (!open) return

    const previouslyFocused = document.activeElement as HTMLElement | null
    cancelBtnRef.current?.focus()

    const handleKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') {
        event.preventDefault()
        onCancel()
        return
      }

      if (event.key === 'Tab') {
        event.preventDefault()
        const cancelEl = cancelBtnRef.current
        const confirmEl = confirmBtnRef.current
        if (!cancelEl || !confirmEl) return

        if (document.activeElement === cancelEl) {
          confirmEl.focus()
        } else {
          cancelEl.focus()
        }
      }
    }

    const handleFocusIn = (event: FocusEvent): void => {
      const target = event.target as Node | null
      if (target && target !== cancelBtnRef.current && target !== confirmBtnRef.current) {
        cancelBtnRef.current?.focus()
      }
    }

    document.addEventListener('keydown', handleKeyDown, true)
    document.addEventListener('focusin', handleFocusIn, true)

    return () => {
      document.removeEventListener('keydown', handleKeyDown, true)
      document.removeEventListener('focusin', handleFocusIn, true)
      previouslyFocused?.focus()
    }
  }, [open, onCancel])

  if (!open) return null

  return (
    /* Backdrop with outside-click dismissal */
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-dialog-title"
      aria-describedby="confirm-dialog-description"
      className="fixed inset-0 z-50 flex items-center justify-center bg-brand-dark/35 p-4 backdrop-blur-[1px]"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) {
          onCancel()
        }
      }}
    >
      {/* Dialog card with message copy and action buttons */}
      <div className="w-full max-w-sm rounded-xl border border-brand-accent/30 bg-surface-card p-5 shadow-xl">
        <h3 id="confirm-dialog-title" className="text-base font-semibold text-text-primary">
          {title}
        </h3>
        <p id="confirm-dialog-description" className="mt-2 text-sm leading-relaxed text-text-muted">
          {description}
        </p>

        <div className="mt-5 flex items-center justify-end gap-2">
          <Button ref={cancelBtnRef} variant="secondary" size="sm" onClick={onCancel}>
            {cancelLabel}
          </Button>
          <Button ref={confirmBtnRef} variant={confirmVariant} size="sm" onClick={onConfirm}>
            {confirmLabel}
          </Button>
        </div>
      </div>
    </div>
  )
}
