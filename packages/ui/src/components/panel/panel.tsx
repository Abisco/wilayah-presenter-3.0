import type { VariantProps } from 'class-variance-authority'
import type { HTMLAttributes } from 'react'

import { cn } from '../../lib/cn'
import { panelVariants } from './panel-variants'

export interface PanelProps
  extends HTMLAttributes<HTMLElement>, VariantProps<typeof panelVariants> {
  as?: 'aside' | 'section' | 'article' | 'div'
}

export function Panel({
  as: Component = 'section',
  className,
  tone,
  ...props
}: PanelProps) {
  return <Component className={cn(panelVariants({ tone }), className)} {...props} />
}
