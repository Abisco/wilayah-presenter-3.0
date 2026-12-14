import { Badge } from '@wilayah/ui/components'

import { textFitFloorPx, type TextFitResult } from '../services'

export function TextFitNotice({ textFit }: { textFit: TextFitResult }) {
  if (textFit.kind === 'scaled') {
    return null
  }

  return (
    <Badge
      className="absolute left-2 top-2 z-30 max-w-[calc(100%-1rem)] bg-surface shadow-lg"
      data-text-fit-notice={textFit.kind}
      role="status"
      tone={textFit.kind === 'overflow' ? 'danger' : 'warning'}
    >
      {textFit.kind === 'overflow'
        ? `Text does not fit, even at ${textFit.px}px. Hide a language or use a larger layout.`
        : `Text is ${textFit.px}px, under the ${textFitFloorPx}px minimum, to fit. Hide a language or use a larger layout.`}
    </Badge>
  )
}
