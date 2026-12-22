import type { PresentationFrame } from '@wilayah/presenter'
import { Button } from '@wilayah/ui/components'
import { AlertTriangle } from 'lucide-react'
import { useId } from 'react'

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
  /** Display settings change the hall, so they only apply to a selection that is on air. */
  selectionOnAir: boolean
  textFit: TextFitResult
}

const reasonTitle =
  'Show only changes what the hall shows, so present the selected slide first.'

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
  selectionOnAir,
  textFit,
}: TextFitWarningProps) {
  const warning = getTextFitWarning(textFit)

  return (
    <div className="mt-2 h-28 shrink-0 sm:h-14" data-text-fit-warning-slot="true">
      {warning ? (
        <div
          className="flex h-full flex-col justify-center gap-1 rounded-compact border border-red/25 bg-red/10 px-3 py-1"
          data-text-fit-warning={warning.kind}
          role="alert"
        >
          <p className="flex min-w-0 items-start gap-2 text-xs font-semibold text-ink">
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
                ? `No room, even at ${warning.px}px.`
                : `${warning.px}px, under the ${textFitFloorPx}px minimum.`}
            </span>
          </p>
          <ShowOnlyButtons
            display={display}
            frame={frame}
            onChange={onChange}
            selectionOnAir={selectionOnAir}
          />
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
  selectionOnAir,
}: Pick<TextFitWarningProps, 'display' | 'frame' | 'onChange' | 'selectionOnAir'>) {
  const reasonId = useId()
  const actions = getShowOnlyActions({
    display,
    hasSourceText: frame.blocks.some((block) => block.type === 'arabicLine'),
    hasTranslationText: frame.blocks.some((block) => block.type === 'translationLine'),
  })

  return (
    <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
      <div className="grid min-w-0 grid-cols-2 gap-2 max-sm:flex-1 sm:flex">
        {(['arabic', 'translation'] as const).map((language) => (
          <Button
            aria-describedby={selectionOnAir ? undefined : reasonId}
            data-text-fit-show-only={language}
            disabled={!selectionOnAir || actions[language].disabled}
            className="h-auto min-h-7 py-0.5 leading-tight"
            title={selectionOnAir ? undefined : reasonTitle}
            key={language}
            onClick={() => onChange(getShowOnlyChange(language))}
            size="md"
          >
            {showOnlyLabels[language]}
          </Button>
        ))}
      </div>
      {selectionOnAir ? null : (
        <span
          className="text-[10px] font-semibold leading-tight text-muted"
          data-text-fit-show-only-reason="not-on-air"
          id={reasonId}
        >
          Changes the live output: present it first.
        </span>
      )}
    </div>
  )
}
