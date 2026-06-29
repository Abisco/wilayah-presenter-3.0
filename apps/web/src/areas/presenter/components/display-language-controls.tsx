import { Languages } from 'lucide-react'

import type { PresenterDisplaySettings } from '../services'
import {
  getLanguageOutputDisplayPatch,
  getLanguageOutputMode,
  type LanguageOutputMode,
} from './display-language-control-state'

export interface DisplayLanguageControlsProps {
  display: PresenterDisplaySettings
  onChange: (display: Partial<PresenterDisplaySettings>) => void
}

const languageOutputOptions: ReadonlyArray<{
  ariaLabel: string
  label: string
  meta: string
  mode: LanguageOutputMode
}> = [
  {
    ariaLabel: 'Show Arabic and English on output',
    label: 'Both',
    meta: 'Arabic + English',
    mode: 'both',
  },
  {
    ariaLabel: 'Show Arabic only on output',
    label: 'Arabic',
    meta: 'Source only',
    mode: 'arabic',
  },
  {
    ariaLabel: 'Show English only on output',
    label: 'English',
    meta: 'Readable only',
    mode: 'english',
  },
]

export function DisplayLanguageControls({
  display,
  onChange,
}: DisplayLanguageControlsProps) {
  const activeMode = getLanguageOutputMode(display)

  return (
    <section className="rounded-panel border border-line bg-surface p-3">
      <h2 className="flex items-center gap-2 text-sm font-bold">
        <Languages aria-hidden="true" size={16} />
        Output languages
      </h2>
      <div
        aria-label="Output languages"
        className="mt-3 grid grid-cols-3 rounded-compact border border-line bg-soft p-0.5"
        role="radiogroup"
      >
        {languageOutputOptions.map((option) => {
          const active = option.mode === activeMode

          return (
            <label
              className={[
                'relative grid min-h-11 cursor-pointer content-center rounded-compact border px-2 py-1.5 text-center transition-colors',
                active
                  ? 'border-saffron bg-saffron/15 text-ink shadow-sm ring-1 ring-saffron/55'
                  : 'border-transparent bg-transparent text-muted hover:text-ink',
              ].join(' ')}
              data-language-output-mode={option.mode}
              data-state={active ? 'checked' : 'unchecked'}
              key={option.mode}
            >
              <input
                aria-label={option.ariaLabel}
                checked={active}
                className="peer sr-only"
                name="presenter-output-language-mode"
                onChange={() => onChange(getLanguageOutputDisplayPatch(option.mode))}
                type="radio"
                value={option.mode}
              />
              <span className="pointer-events-none absolute inset-0 rounded-compact peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-saffron" />
              <span className="text-sm font-bold">{option.label}</span>
              <span className="text-[10px] font-semibold uppercase tracking-[0.08em]">
                {option.meta}
              </span>
            </label>
          )
        })}
      </div>
    </section>
  )
}
