import type { PresentationFrame } from '@wilayah/presenter'
import { Button } from '@wilayah/ui/components'
import { AlertTriangle } from 'lucide-react'

import {
  getShowOnlyActions,
  getShowOnlyChange,
  getTextFitWarning,
  textFitFloorPx,
  type PresenterDisplaySettings,
  type TextFitLanguage,
  type TextFitResult,
} from '../services'

export interface TextFitWarningProps {
  display: PresenterDisplaySettings
  frame: PresentationFrame
  onChange: (display: Partial<PresenterDisplaySettings>) => void
  textFit: TextFitResult
}

const showOnlyLabels: Record<TextFitLanguage, string> = {
  arabic: 'Show only Arabic',
  translation: 'Show only English',
}

// The slot has a fixed height in every state. In single-monitor mode OBS crops
// a fixed region, so the warning appearing must never push the preview around.
export function TextFitWarning({
  display,
  frame,
  onChange,
  textFit,
}: TextFitWarningProps) {
  const warning = getTextFitWarning(textFit)

  return (
    <div className="mt-2 h-28 sm:h-14" data-text-fit-warning-slot="true">
      {warning ? (
        <div
          className="flex h-full flex-col justify-center gap-2 rounded-compact border border-red/25 bg-red/10 px-3 py-2 sm:flex-row sm:items-center sm:gap-3"
          data-text-fit-warning={warning.kind}
          role="alert"
        >
          <p className="flex min-w-0 items-start gap-2 text-xs font-semibold text-ink sm:flex-1">
            <AlertTriangle
              aria-hidden="true"
              className="mt-px shrink-0 text-red"
              size={14}
            />
            <span className="min-w-0">
              <strong className="text-red">
                {warning.kind === 'overflow'
                  ? 'Text does not fit.'
                  : 'Too small to read.'}
              </strong>{' '}
              {warning.kind === 'overflow'
                ? `It does not fit the output, even at ${warning.px}px.`
                : `The output text is ${warning.px}px, under the ${textFitFloorPx}px minimum.`}
            </span>
          </p>
          <ShowOnlyButtons display={display} frame={frame} onChange={onChange} />
        </div>
      ) : (
        <p
          className="flex h-full items-center px-1 text-xs font-semibold text-muted"
          data-text-fit-warning-idle="true"
        >
          Text fits the output at {textFitFloorPx}px or larger.
        </p>
      )}
    </div>
  )
}

function ShowOnlyButtons({
  display,
  frame,
  onChange,
}: Pick<TextFitWarningProps, 'display' | 'frame' | 'onChange'>) {
  const actions = getShowOnlyActions({
    display,
    hasSourceText: frame.blocks.some((block) => block.type === 'arabicLine'),
    hasTranslationText: frame.blocks.some((block) => block.type === 'translationLine'),
  })

  return (
    <div className="grid shrink-0 grid-cols-2 gap-2 sm:flex">
      {(['arabic', 'translation'] as const).map((language) => (
        <Button
          data-text-fit-show-only={language}
          disabled={actions[language].disabled}
          className="h-auto min-h-8 py-1 leading-tight"
          key={language}
          onClick={() => onChange(getShowOnlyChange(language))}
          size="md"
        >
          {showOnlyLabels[language]}
        </Button>
      ))}
    </div>
  )
}
