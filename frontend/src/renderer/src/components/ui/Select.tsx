import React, { useEffect, useRef, useState } from 'react'
import { Check, ChevronDown } from 'lucide-react'

export interface SelectOption {
  value: string
  label: string
}

interface SelectProps {
  value: string
  options: readonly SelectOption[]
  onChange: (value: string) => void
  ariaLabel?: string
  disabled?: boolean
  hasError?: boolean
  size?: 'sm' | 'md'
  align?: 'left' | 'right'
  className?: string
}

/* Styled select with custom dropdown */
export function Select({
  value,
  options,
  onChange,
  ariaLabel,
  disabled = false,
  hasError = false,
  size = 'md',
  align = 'left',
  className = ''
}: SelectProps): React.JSX.Element {
  const [open, setOpen] = useState(false)
  const [focusedIndex, setFocusedIndex] = useState<number>(() =>
    Math.max(
      0,
      options.findIndex((opt) => opt.value === value)
    )
  )
  const rootRef = useRef<HTMLDivElement>(null)

  const selectedOption = options.find((opt) => opt.value === value) ?? options[0]

  /* Close dropdown on outside pointer click or Escape key */
  useEffect(() => {
    if (!open) return

    const handleOutsideClick = (event: MouseEvent): void => {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) {
        setOpen(false)
      }
    }

    const handleEscape = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') {
        setOpen(false)
      }
    }

    document.addEventListener('mousedown', handleOutsideClick)
    document.addEventListener('keydown', handleEscape)
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick)
      document.removeEventListener('keydown', handleEscape)
    }
  }, [open])

  const handleToggle = (): void => {
    if (disabled) return
    setOpen((prev) => {
      const next = !prev
      if (next) {
        const idx = options.findIndex((opt) => opt.value === value)
        setFocusedIndex(idx >= 0 ? idx : 0)
      }
      return next
    })
  }

  /* Keyboard navigation with ArrowUp/ArrowDown, Enter/Space selection, and Tab closing */
  const handleKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>): void => {
    if (disabled) return

    if (event.key === 'ArrowDown') {
      event.preventDefault()
      if (!open) {
        setOpen(true)
        return
      }
      setFocusedIndex((prev) => (prev + 1) % options.length)
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      if (!open) {
        setOpen(true)
        return
      }
      setFocusedIndex((prev) => (prev - 1 + options.length) % options.length)
    } else if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      if (!open) {
        setOpen(true)
      } else if (options[focusedIndex]) {
        onChange(options[focusedIndex].value)
        setOpen(false)
      }
    } else if (event.key === 'Tab' && open) {
      setOpen(false)
    }
  }

  const sizeClass = size === 'sm' ? 'h-9 px-3 text-sm' : 'h-10 px-3 text-sm'
  const borderClass = hasError
    ? 'border-status-error'
    : open
      ? 'border-brand-primary'
      : 'border-brand-accent/40 hover:border-brand-primary'

  return (
    <div ref={rootRef} className={`relative ${className}`}>
      {/* Combobox trigger displaying the active selection */}
      <button
        type="button"
        role="combobox"
        aria-expanded={open}
        aria-haspopup="listbox"
        aria-label={ariaLabel}
        disabled={disabled}
        onClick={handleToggle}
        onKeyDown={handleKeyDown}
        className={`flex w-full min-w-0 cursor-pointer items-center justify-between gap-2 rounded-lg border bg-surface-card text-left text-text-primary transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${sizeClass} ${borderClass}`}
      >
        <span className="truncate">{selectedOption?.label ?? ''}</span>
        <ChevronDown
          className={`h-4 w-4 shrink-0 text-text-muted transition-transform ${
            open ? 'rotate-180 text-brand-primary' : ''
          }`}
          aria-hidden="true"
        />
      </button>

      {/* Dropdown options list */}
      {open && (
        <ul
          role="listbox"
          className={`absolute top-full z-40 mt-1.5 max-h-60 min-w-full overflow-y-auto rounded-xl border border-brand-accent/35 bg-surface-card p-1 shadow-lg custom-scrollbar ${
            align === 'right' ? 'right-0' : 'left-0'
          }`}
        >
          {options.map((opt, idx) => {
            const isSelected = opt.value === value
            const isFocused = idx === focusedIndex

            return (
              <li key={opt.value} role="option" aria-selected={isSelected}>
                <button
                  type="button"
                  tabIndex={-1}
                  onMouseEnter={() => setFocusedIndex(idx)}
                  onClick={() => {
                    onChange(opt.value)
                    setOpen(false)
                  }}
                  className={`flex w-full cursor-pointer items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-sm transition-colors focus:outline-none ${
                    isSelected
                      ? 'bg-surface-page font-medium text-brand-dark'
                      : isFocused
                        ? 'bg-surface-page/55 text-text-primary'
                        : 'text-text-primary hover:bg-surface-page/55'
                  }`}
                >
                  <span className="truncate">{opt.label}</span>
                  {isSelected && (
                    <Check className="h-3.5 w-3.5 shrink-0 text-brand-primary" aria-hidden="true" />
                  )}
                </button>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
