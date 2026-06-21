import { cva } from 'class-variance-authority'

export const layoutChoiceVariants = cva(
  [
    'group grid min-h-24 cursor-pointer gap-3 rounded-panel border p-3 text-left transition-colors duration-150',
    'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-saffron',
  ],
  {
    variants: {
      active: {
        true: 'border-ink bg-ink text-surface',
        false: 'border-line bg-surface text-ink hover:border-saffron hover:bg-soft',
      },
    },
    defaultVariants: {
      active: false,
    },
  },
)
