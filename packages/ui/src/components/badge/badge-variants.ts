import { cva } from 'class-variance-authority'

export const badgeVariants = cva(
  'inline-flex min-h-8 items-center gap-1 rounded-full border px-3 text-xs font-semibold',
  {
    variants: {
      tone: {
        neutral: 'border-line bg-surface text-muted',
        success: 'border-green/25 bg-green/10 text-green',
        warning: 'border-saffron/30 bg-saffron/10 text-ink',
        danger: 'border-red/25 bg-red/10 text-red',
      },
    },
    defaultVariants: {
      tone: 'neutral',
    },
  },
)
