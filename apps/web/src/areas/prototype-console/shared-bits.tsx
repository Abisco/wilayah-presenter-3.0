// PROTOTYPE (#200): throwaway. Small bits both variants may borrow. Layouts are NOT shared.
import type { ReactNode } from 'react'

import { backgroundSwatches, sizeSteps, type ConsoleModel } from './use-console-model'

export function Kbd({ children }: { children: ReactNode }) {
  return (
    <kbd className="rounded border border-line bg-soft px-1.5 py-0.5 font-mono text-[11px] text-ink">
      {children}
    </kbd>
  )
}

export function FitWarning({ model }: { model: ConsoleModel }) {
  if (!model.fit?.belowFloor) {
    return null
  }

  return (
    <div
      role="alert"
      className="flex flex-wrap items-center gap-3 rounded-compact border border-red bg-red/10 px-3 py-2 text-sm text-ink"
    >
      <strong className="text-red">Text is too small to read on the output</strong>
      <span className="text-muted">
        Fitting this slide shrank it to {model.fit.arabicPx}px / {model.fit.englishPx}px. The
        live output has not moved.
      </span>
      <span className="ml-auto flex gap-2">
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
