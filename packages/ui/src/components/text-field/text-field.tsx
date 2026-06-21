import { forwardRef, useId } from 'react'
import type { InputHTMLAttributes, ReactNode } from 'react'

import { cn } from '../../lib/cn'

export interface TextFieldProps extends Omit<
  InputHTMLAttributes<HTMLInputElement>,
  'size'
> {
  label: string
  hint?: string
  leading?: ReactNode
  trailing?: ReactNode
}

export const TextField = forwardRef<HTMLInputElement, TextFieldProps>(function TextField(
  { className, hint, id, label, leading, trailing, ...props },
  ref,
) {
  const generatedId = useId()
  const inputId = id ?? generatedId

  return (
    <div className="space-y-2">
      <label className="block text-sm font-semibold text-ink" htmlFor={inputId}>
        {label}
      </label>
      <div className="relative">
        {leading ? (
          <div className="pointer-events-none absolute left-3 top-1/2 grid size-5 -translate-y-1/2 place-items-center text-muted">
            {leading}
          </div>
        ) : null}
        <input
          className={cn(
            'h-12 w-full rounded-compact border border-line bg-surface px-3 text-base text-ink',
            'placeholder:text-muted/70 focus:border-saffron focus:outline-none focus:ring-2 focus:ring-saffron/20',
            leading ? 'pl-10' : null,
            trailing ? 'pr-12' : null,
            className,
          )}
          id={inputId}
          ref={ref}
          {...props}
        />
        {trailing ? (
          <div className="absolute right-2 top-1/2 -translate-y-1/2">{trailing}</div>
        ) : null}
      </div>
      {hint ? <p className="text-sm text-muted">{hint}</p> : null}
    </div>
  )
})
