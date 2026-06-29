import { Button } from '@wilayah/ui/components'
import { ChevronDown } from 'lucide-react'

import type { PresenterDisplaySettings } from '../services'
import {
  getNextTextFitAutoResizeSettings,
  type TextFitLanguage,
} from './text-fit-control-state'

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
  const textFillPercent = clamp(display.textFillPercent, 60, 100)
  const sourceTextSharePercent = clamp(display.sourceTextSharePercent, 20, 80)
  const translationTextSharePercent = 100 - sourceTextSharePercent
  const autoResizeArabic = display.autoResize && display.autoResizeArabic
  const autoResizeTranslation = display.autoResize && display.autoResizeTranslation
  const hasAnyAutoResize = autoResizeArabic || autoResizeTranslation
  const enableBalance = hasAnyAutoResize && hasVisibleSourceText && hasVisibleReadableText
  const showManualArabic = hasVisibleSourceText && !autoResizeArabic
  const showManualTranslation = hasVisibleReadableText && !autoResizeTranslation

  function setLanguageAutoResize(language: TextFitLanguage, checked: boolean): void {
    onChange(getNextTextFitAutoResizeSettings(display, language, checked))
  }

  return (
    <section
      className="rounded-panel border border-line bg-surface p-3"
      data-text-fit-controls="true"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-sm font-bold">Text fit</h2>
      </div>

      <div className="mt-3 grid gap-2 sm:grid-cols-2">
        <AutoFitToggle
          checked={autoResizeArabic}
          disabled={!hasVisibleSourceText}
          label="Arabic"
          onChange={(checked) => setLanguageAutoResize('arabic', checked)}
        />
        <AutoFitToggle
          checked={autoResizeTranslation}
          disabled={!hasVisibleReadableText}
          label="English/readable"
          onChange={(checked) => setLanguageAutoResize('translation', checked)}
        />
      </div>

      {hasAnyAutoResize ? (
        <div className="mt-3 grid gap-3">
          <label className="grid gap-1.5">
            <span className="flex items-center justify-between gap-3 text-xs font-bold uppercase tracking-[0.1em] text-muted">
              <span>Text amount</span>
              <span>{textFillPercent}%</span>
            </span>
            <input
              aria-label="Text amount"
              className="w-full accent-saffron"
              max={100}
              min={60}
              onChange={(event) =>
                onChange({ textFillPercent: clamp(Number(event.target.value), 60, 100) })
              }
              type="range"
              value={textFillPercent}
            />
            <span className="flex justify-between text-xs font-semibold text-muted">
              <span>Airier</span>
              <span>Larger</span>
            </span>
          </label>

          <label
            className={['grid gap-1.5', enableBalance ? '' : 'opacity-55']
              .filter(Boolean)
              .join(' ')}
          >
            <span className="flex items-center justify-between gap-3 text-xs font-bold uppercase tracking-[0.1em] text-muted">
              <span>Balance</span>
              <span className="text-right normal-case tracking-normal">
                {enableBalance
                  ? `Arabic ${sourceTextSharePercent}% / English/readable ${translationTextSharePercent}%`
                  : 'Available when both are visible'}
              </span>
            </span>
            <input
              aria-label="Arabic and translation balance"
              className="w-full accent-saffron disabled:cursor-not-allowed"
              disabled={!enableBalance}
              max={80}
              min={20}
              onChange={(event) =>
                onChange({
                  sourceTextSharePercent: clamp(Number(event.target.value), 20, 80),
                })
              }
              type="range"
              value={sourceTextSharePercent}
            />
            <span className="flex justify-between text-xs font-semibold text-muted">
              <span>Arabic focus</span>
              <span>Translation focus</span>
            </span>
          </label>

          <details className="group rounded-compact border border-line bg-soft p-2.5">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-sm font-bold text-ink">
              Advanced
              <ChevronDown
                aria-hidden="true"
                className="size-4 text-muted transition-transform group-open:rotate-180"
              />
            </summary>
            <div className="mt-3">
              <label
                className="flex flex-wrap items-center gap-2 text-xs font-bold uppercase text-muted"
                title="Auto fit may shrink text down to this size to keep it readable."
              >
                Readable floor
                <input
                  aria-label="Readable floor font size"
                  className="h-9 w-16 rounded-compact border border-line bg-surface px-2 text-center text-sm font-bold text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-saffron"
                  inputMode="numeric"
                  max={48}
                  min={8}
                  onChange={(event) =>
                    onChange({
                      minimumAutoResizeFontSize: clamp(Number(event.target.value), 8, 48),
                    })
                  }
                  type="number"
                  value={display.minimumAutoResizeFontSize}
                />
                px
              </label>
            </div>
          </details>
        </div>
      ) : null}

      {showManualArabic || showManualTranslation ? (
        <div className="mt-3 grid gap-3 rounded-compact border border-line bg-soft p-2.5">
          {showManualArabic ? (
            <FontStepper
              label="Arabic"
              onChange={(value) => onChange({ arabicFontSize: value })}
              value={display.arabicFontSize}
            />
          ) : null}
          {showManualTranslation ? (
            <FontStepper
              label="English/readable"
              onChange={(value) => onChange({ translationFontSize: value })}
              value={display.translationFontSize}
            />
          ) : null}
        </div>
      ) : null}

      {!hasAnyAutoResize && !showManualArabic && !showManualTranslation ? (
        <p className="mt-3 rounded-compact border border-line bg-soft p-2.5 text-sm font-semibold text-muted">
          No slide text is visible for the current content.
        </p>
      ) : null}
    </section>
  )
}

function AutoFitToggle({
  checked,
  disabled = false,
  label,
  onChange,
}: {
  checked: boolean
  disabled?: boolean
  label: string
  onChange: (checked: boolean) => void
}) {
  return (
    <label
      className={[
        'flex min-h-11 items-center justify-between gap-3 rounded-compact border border-line bg-soft px-3 py-2 text-sm font-bold',
        disabled ? 'cursor-not-allowed opacity-60' : 'cursor-pointer',
      ].join(' ')}
    >
      <span className="min-w-0">
        <span className="block truncate">{label}</span>
        {disabled ? (
          <span className="block text-[10px] font-bold uppercase tracking-[0.08em] text-muted">
            Hidden
          </span>
        ) : null}
      </span>
      <span className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.1em] text-muted">
        Auto
        <input
          aria-label={`${label} auto text fit`}
          checked={checked}
          disabled={disabled}
          onChange={(event) => onChange(event.target.checked)}
          type="checkbox"
        />
      </span>
    </label>
  )
}

function FontStepper({
  label,
  onChange,
  value,
}: {
  label: string
  onChange: (value: number) => void
  value: number
}) {
  return (
    <div
      className="grid grid-cols-[1fr_auto] items-center gap-3"
      data-font-stepper={label}
    >
      <span className="text-sm font-semibold">{label}</span>
      <div className="flex items-center gap-2">
        <Button
          aria-label={`Decrease ${label} font size`}
          onClick={() => onChange(clamp(value - 2, 16, 96))}
          size="sm"
        >
          -
        </Button>
        <span className="w-10 text-center text-sm font-bold">{value}</span>
        <Button
          aria-label={`Increase ${label} font size`}
          onClick={() => onChange(clamp(value + 2, 16, 96))}
          size="sm"
        >
          +
        </Button>
      </div>
    </div>
  )
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max)
}
