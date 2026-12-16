import { forwardRef, type ButtonHTMLAttributes } from 'react'
import { Loader2 } from 'lucide-react'

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger'
type ButtonSize = 'sm' | 'md' | 'lg' | 'icon'

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant
  size?: ButtonSize
  isLoading?: boolean
  fullWidth?: boolean
}

/* Visual variants and size presets for buttons */
const variantClasses: Record<ButtonVariant, string> = {
  primary: 'border border-transparent bg-brand-primary text-white hover:bg-brand-primary-strong',
  secondary:
    'border border-brand-dark/20 bg-surface-card text-brand-dark hover:border-brand-primary hover:bg-surface-page',
  ghost:
    'border border-transparent bg-transparent text-text-muted hover:bg-surface-page hover:text-text-primary',
  danger: 'border border-transparent bg-status-error text-white hover:bg-status-error/90'
}

const sizeClasses: Record<ButtonSize, string> = {
  sm: 'h-9 px-3 text-sm',
  md: 'h-10 px-4 text-sm',
  lg: 'h-11 px-5 text-base',
  icon: 'h-9 w-9 p-0'
}

/* Reusable button with consistent heights across variants, ref forwarding, and keyboard focus outline */
export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  {
    variant = 'primary',
    size = 'md',
    isLoading = false,
    fullWidth = false,
    disabled,
    className = '',
    children,
    ...props
  },
  ref
) {
  return (
    <button
      ref={ref}
      disabled={disabled || isLoading}
      className={[
        'inline-flex cursor-pointer items-center justify-center gap-2 rounded-lg font-medium transition-colors whitespace-nowrap',
        'active:scale-[0.98]',
        'disabled:cursor-not-allowed disabled:opacity-50 disabled:active:scale-100',
        variantClasses[variant],
        sizeClasses[size],
        fullWidth ? 'w-full' : '',
        className
      ].join(' ')}
      {...props}
    >
      {/* Loading spinner and button label/icon content */}
      {isLoading && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
      {children}
    </button>
  )
})
