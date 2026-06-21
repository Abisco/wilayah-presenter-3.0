import { cva } from 'class-variance-authority'

export const buttonVariants = cva(
  [
    'inline-flex cursor-pointer items-center justify-center gap-2 rounded-compact border text-sm font-semibold',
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
        sm: 'h-9 px-3',
        md: 'h-11 px-4',
        lg: 'h-12 px-5 text-base',
        icon: 'size-10 p-0',
      },
    },
    defaultVariants: {
      intent: 'secondary',
      size: 'md',
    },
  },
)
