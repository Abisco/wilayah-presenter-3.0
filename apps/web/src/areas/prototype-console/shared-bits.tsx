// PROTOTYPE (#200): throwaway. Small bits both variants may borrow. Layouts are NOT shared.
import type { ReactNode } from 'react'

import { getSequence } from './content'
import { backgroundSwatches, sizeSteps, type ConsoleModel } from './use-console-model'

export function Kbd({ children }: { children: ReactNode }) {
  return (
    <kbd className="rounded border border-line bg-soft px-1.5 py-0.5 font-mono text-[11px] text-ink">
      {children}
    </kbd>
  )
}

// The slot is always reserved: in single-monitor mode the OBS crop is fixed, so the output region
// must never move when the operator steps onto a slide that triggers the warning.
export function FitWarning({ model, idle }: { model: ConsoleModel; idle?: ReactNode }) {
  const fit = model.fit

  return (
    <div className="h-11 shrink-0">
      {fit?.belowFloor ? (
        <div
          role="alert"
          className="flex h-full items-center gap-3 rounded-compact border border-red bg-red/10 px-3 text-sm text-ink"
        >
          <strong className="shrink-0 text-red">Too small to read</strong>
          <span className="min-w-0 truncate text-muted">
            Shrank to {fit.arabicPx}px / {fit.englishPx}px.{' '}
            {model.monitors === 'single' ? 'This is what is on air.' : 'Live output has not moved.'}
          </span>
          <span className="ml-auto flex shrink-0 gap-2">
            <button
              type="button"
              className="rounded-compact border border-line bg-surface px-2.5 py-1 font-medium"
              onClick={() => {
                model.setShowEnglish(false)
                model.setShowArabic(true)
              }}
            >
              Show only Arabic
            </button>
            <button
              type="button"
              className="rounded-compact border border-line bg-surface px-2.5 py-1 font-medium"
              onClick={() => {
                model.setShowArabic(false)
                model.setShowEnglish(true)
              }}
            >
              Show only English
            </button>
          </span>
        </div>
      ) : (
        idle ?? null
      )}
    </div>
  )
}

export function SizeStepper({
  label,
  value,
  onChange,
  keys,
}: {
  label: string
  value: number
  onChange: (next: number) => void
  keys: string
}) {
  return (
    <label className="flex items-center gap-2 text-sm">
      <span className="w-14 text-muted">{label}</span>
      <button
        type="button"
        aria-label={`${label} smaller`}
        className="size-7 rounded-compact border border-line bg-surface"
        onClick={() => onChange(Math.max(20, value - 2))}
      >
        −
      </button>
      <select
        className="h-7 rounded-compact border border-line bg-surface px-1"
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
      >
        {sizeSteps.map((step) => (
          <option key={step} value={step}>
            {step}px
          </option>
        ))}
      </select>
      <button
        type="button"
        aria-label={`${label} larger`}
        className="size-7 rounded-compact border border-line bg-surface"
        onClick={() => onChange(Math.min(120, value + 2))}
      >
        +
      </button>
      <span className="ml-auto text-[11px] text-muted">{keys}</span>
    </label>
  )
}

export function BackgroundSwatches({ model }: { model: ConsoleModel }) {
  return (
    <div className="flex items-center gap-1.5">
      {backgroundSwatches.map((swatch) => (
        <button
          key={swatch.value}
          type="button"
          title={swatch.label}
          aria-label={`Background ${swatch.label}`}
          aria-pressed={model.background === swatch.value}
          className={`size-6 rounded-full border ${
            model.background === swatch.value ? 'ring-2 ring-green ring-offset-1' : 'border-line'
          }`}
          style={{ background: swatch.value }}
          onClick={() => model.setBackground(swatch.value)}
        />
      ))}
      <input
        type="color"
        aria-label="Custom background"
        className="size-6 cursor-pointer rounded border border-line bg-transparent p-0"
        value={model.background}
        onChange={(event) => model.setBackground(event.target.value)}
      />
    </div>
  )
}

export function LayoutToggle({ model }: { model: ConsoleModel }) {
  return (
    <div className="inline-flex rounded-compact border border-line bg-surface p-0.5 text-sm">
      {(
        [
          ['third', 'Lower third'],
          ['full', 'Full'],
        ] as const
      ).map(([value, label]) => (
        <button
          key={value}
          type="button"
          aria-pressed={model.layout === value}
          className={`rounded px-2.5 py-1 ${
            model.layout === value ? 'bg-ink text-paper' : 'text-muted'
          }`}
          onClick={() => model.setLayout(value)}
        >
          {label}
        </button>
      ))}
    </div>
  )
}

/** Single-monitor header: what is on air, and (only when different) what is selected. */
export function OnAirBar({ model }: { model: ConsoleModel }) {
  const onAir =
    model.live && !model.blank
      ? `${getSequence(model.live.sequenceId).title} · ${getSequence(model.live.sequenceId).slides[model.live.index]?.label}`
      : model.blank
        ? 'Blank'
        : 'Nothing'

  return (
    <div className="flex min-w-0 flex-wrap items-center gap-x-4 gap-y-1">
      <div className="min-w-0">
        <p className="text-xs text-muted">On air</p>
        <p className="truncate text-lg font-semibold">{onAir}</p>
      </div>
      {model.pending ? (
        <div className="flex items-center gap-2 rounded-compact border border-saffron bg-saffron/10 px-2.5 py-1">
          <span className="text-sm">
            <span className="text-muted">Selected, not on air: </span>
            <strong>
              {model.sequence.title} · {model.slide?.label}
            </strong>
          </span>
          <button
            type="button"
            className="rounded-compact bg-green px-3 py-1 text-sm font-semibold text-surface"
            onClick={model.present}
          >
            Present <Kbd>Enter</Kbd>
          </button>
        </div>
      ) : null}
    </div>
  )
}
