import { type ButtonHTMLAttributes, forwardRef } from 'react'
import { clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger'
type Size = 'sm' | 'md' | 'lg'

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant
  size?: Size
  loading?: boolean
  iconLeft?: React.ReactNode
}

const variantStyles: Record<Variant, string> = {
  primary: 'btn-primary',
  secondary: 'btn-secondary',
  ghost:
    'inline-flex items-center gap-2 rounded-xl px-3 py-2 text-white/50 hover:text-white hover:bg-white/8 transition-all duration-150 active:scale-95',
  danger:
    'inline-flex items-center gap-2 rounded-xl px-4 py-2 bg-red-500/10 text-red-400 hover:bg-red-500/20 border border-red-500/20 transition-all duration-150 active:scale-95',
}

const sizeStyles: Record<Size, string> = {
  sm: 'text-sm px-4 py-2',
  md: 'text-sm px-5 py-2.5',
  lg: 'text-base px-7 py-3.5',
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ variant = 'primary', size = 'md', loading, iconLeft, children, className, ...props }, ref) => {
    return (
      <button
        ref={ref}
        className={twMerge(
          clsx(variantStyles[variant], variant !== 'ghost' && variant !== 'danger' && sizeStyles[size], className),
        )}
        disabled={loading || props.disabled}
        {...props}
      >
        {loading ? (
          <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path
              className="opacity-75"
              fill="currentColor"
              d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
            />
          </svg>
        ) : (
          iconLeft
        )}
        {children}
      </button>
    )
  },
)

Button.displayName = 'Button'
