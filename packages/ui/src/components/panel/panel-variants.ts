import { cva } from 'class-variance-authority'

export const panelVariants = cva('rounded-panel border p-4 md:p-5', {
  variants: {
    tone: {
      surface: 'border-line bg-surface',
      soft: 'border-line bg-soft',
      inverse: 'border-ink bg-ink text-surface',
    },
  },
  defaultVariants: {
    tone: 'surface',
  },
})
