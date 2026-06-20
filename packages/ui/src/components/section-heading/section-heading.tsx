import type { HTMLAttributes, ReactNode } from 'react'

import { cn } from '../../lib/cn'

export interface SectionHeadingProps extends HTMLAttributes<HTMLDivElement> {
  eyebrow?: string
  title: string
  action?: ReactNode
}

export function SectionHeading({
  action,
  className,
  eyebrow,
  title,
  ...props
}: SectionHeadingProps) {
  return (
    <div className={cn('flex items-end justify-between gap-3', className)} {...props}>
      <div className="min-w-0">
        {eyebrow ? (
          <p className="mb-1 text-xs font-bold uppercase text-muted">{eyebrow}</p>
        ) : null}
        <h2 className="truncate text-xl font-bold text-ink">{title}</h2>
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  )
}
