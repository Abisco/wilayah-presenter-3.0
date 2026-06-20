import type { VariantProps } from 'class-variance-authority'
import type { ButtonHTMLAttributes } from 'react'

import { cn } from '../../lib/cn'
import { layoutChoiceVariants } from './layout-choice-variants'

export interface LayoutChoiceProps
  extends
    ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof layoutChoiceVariants> {
  description: string
  meta: string
  title: string
}

export function LayoutChoice({
  active,
  className,
  description,
  meta,
  title,
  type = 'button',
  ...props
}: LayoutChoiceProps) {
  return (
    <button
      className={cn(layoutChoiceVariants({ active }), className)}
      type={type}
      {...props}
    >
      <span className="block text-sm font-bold">{title}</span>
      <span className={cn('block text-xs', active ? 'text-surface/70' : 'text-muted')}>
        {description}
      </span>
      <span
        className={cn(
          'block text-xs font-semibold',
          active ? 'text-saffron' : 'text-red',
        )}
      >
        {meta}
      </span>
    </button>
  )
}
