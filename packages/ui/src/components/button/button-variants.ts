import { cva } from 'class-variance-authority'

export const buttonVariants = cva(
  [
    'inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-compact border text-[13px] font-semibold',
    'transition-colors duration-150',
    'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-saffron',
    'disabled:pointer-events-none disabled:opacity-50',
  ],
  {
    variants: {
      intent: {
        primary: 'border-ink bg-ink text-surface hover:bg-[#23282d]',
        success: 'border-green bg-green text-surface shadow-sm hover:bg-green/90',
        secondary: 'border-line bg-surface text-ink hover:border-saffron hover:bg-soft',
        quiet:
          'border-transparent bg-transparent text-muted hover:bg-soft hover:text-ink',
      },
      size: {
        sm: 'h-8 px-2.5',
        md: 'h-9 px-3',
        lg: 'h-10 px-4 text-sm',
        icon: 'size-9 p-0',
      },
    },
    defaultVariants: {
      intent: 'secondary',
      size: 'md',
    },
  },
)
