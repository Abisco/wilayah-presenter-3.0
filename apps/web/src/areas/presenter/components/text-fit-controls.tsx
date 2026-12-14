import { Button } from '@wilayah/ui/components'
import { Minus, Plus } from 'lucide-react'

import {
  getTextMaxFontSize,
  stepTextMaxFontSize,
  textFitFloorPx,
  textMaxFontSizeRangePx,
  type PresenterDisplaySettings,
  type TextFitLanguage,
} from '../services'

export interface TextFitControlsProps {
  display: PresenterDisplaySettings
  hasVisibleReadableText: boolean
  hasVisibleSourceText: boolean
  onChange: (display: Partial<PresenterDisplaySettings>) => void
}

export function TextFitControls({
  display,
  hasVisibleReadableText,
  hasVisibleSourceText,
  onChange,
}: TextFitControlsProps) {
  return (
    <section
      className="rounded-panel border border-line bg-surface p-3"
      data-text-fit-controls="true"
    >
      <h2 className="text-sm font-bold">Text size</h2>
      <p className="mt-1 text-xs font-semibold text-muted">
        The largest each language gets. Longer text shrinks to fit the output, down to{' '}
        {textFitFloorPx}px.
      </p>
      <div className="mt-3 grid gap-2">
        <MaxFontSizeStepper
          display={display}
          isVisible={hasVisibleSourceText}
          label="Arabic"
          language="arabic"
          onChange={onChange}
        />
        <MaxFontSizeStepper
          display={display}
          isVisible={hasVisibleReadableText}
          label="English/readable"
          language="translation"
          onChange={onChange}
        />
      </div>
    </section>
  )
}

function MaxFontSizeStepper({
  display,
  isVisible,
  label,
  language,
  onChange,
}: {
  display: PresenterDisplaySettings
  isVisible: boolean
  label: string
  language: TextFitLanguage
  onChange: (display: Partial<PresenterDisplaySettings>) => void
}) {
  const value = getTextMaxFontSize(display, language)

  return (
    <div
      className="grid min-h-11 grid-cols-[1fr_auto] items-center gap-3 rounded-compact border border-line bg-soft px-3 py-1.5"
      data-max-font-size-stepper={language}
    >
      <span className="min-w-0">
        <span className="block truncate text-sm font-bold">{label}</span>
        {isVisible ? null : (
          <span className="block text-[10px] font-bold uppercase tracking-[0.08em] text-muted">
            Hidden
          </span>
        )}
      </span>
      <div className="flex items-center gap-2">
        <Button
          aria-label={`Decrease ${label} maximum size`}
          disabled={value <= textMaxFontSizeRangePx.min}
          onClick={() => onChange(stepTextMaxFontSize(display, language, -1))}
          size="icon"
        >
          <Minus aria-hidden="true" size={14} />
        </Button>
        <span className="w-12 text-center text-sm font-bold tabular-nums">{value}px</span>
        <Button
          aria-label={`Increase ${label} maximum size`}
          disabled={value >= textMaxFontSizeRangePx.max}
          onClick={() => onChange(stepTextMaxFontSize(display, language, 1))}
          size="icon"
        >
          <Plus aria-hidden="true" size={14} />
        </Button>
      </div>
    </div>
  )
}
