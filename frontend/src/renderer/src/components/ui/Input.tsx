import React from 'react'

type InputProps = React.ComponentProps<'input'>

/* Reusable styled text input aligned with base typography and focus styles */
export function Input({ className = '', ...props }: InputProps): React.JSX.Element {
  return (
    <input
      {...props}
      className={`h-10 min-w-0 rounded-lg border border-brand-accent/40 bg-surface-card px-3 text-sm text-text-primary placeholder:text-text-muted/70 transition-colors focus:border-brand-primary disabled:cursor-not-allowed disabled:opacity-50 ${className}`}
    />
  )
}
