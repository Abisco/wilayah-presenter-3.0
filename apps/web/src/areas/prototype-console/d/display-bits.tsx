import { backgroundSwatches, type ModelD } from './model'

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
    <div className="flex items-center gap-2 text-sm" title={`Keys ${keys}`}>
      <span className="w-14 text-muted">{label}</span>
      <button
        type="button"
        aria-label={`${label} smaller`}
        className="size-8 rounded-compact border border-line bg-surface text-base hover:bg-soft"
        onClick={() => onChange(Math.max(20, value - 2))}
      >
        −
      </button>
      <output
        aria-label={`${label} size`}
        className="grid h-8 w-14 place-items-center rounded-compact border border-line bg-paper text-sm tabular-nums"
      >
        {value}px
      </output>
      <button
        type="button"
        aria-label={`${label} larger`}
        className="size-8 rounded-compact border border-line bg-surface text-base hover:bg-soft"
        onClick={() => onChange(Math.min(120, value + 2))}
      >
        +
      </button>
      <span className="ml-auto hidden text-[11px] text-muted min-[1400px]:inline">
        {keys}
      </span>
    </div>
  )
}

export function LayoutPair({ model }: { model: ModelD }) {
  const options = [
    ['third', 'Lower third'],
    ['full', 'Full'],
  ] as const

  return (
    <div
      role="group"
      aria-label="Layout"
      className="inline-flex rounded-compact border border-line bg-surface p-0.5 text-sm"
    >
      {options.map(([value, label]) => (
        <button
          key={value}
          type="button"
          aria-pressed={model.layout === value}
          className={`h-7 rounded px-2.5 ${model.layout === value ? 'bg-ink text-paper' : 'text-muted'}`}
          onClick={() => model.setLayout(value)}
        >
          {label}
        </button>
      ))}
    </div>
  )
}

export function BackgroundSwatchesLite({ model }: { model: ModelD }) {
  return (
    <div
      role="group"
      aria-label="Background"
      className="flex flex-wrap items-center gap-1.5"
    >
      {backgroundSwatches.map((swatch) => (
        <button
          key={swatch.value}
          type="button"
          title={swatch.label}
          aria-label={`Background ${swatch.label}`}
          aria-pressed={model.background === swatch.value}
          className={`size-7 rounded-full border [@media(max-height:800px)]:size-6 ${
            model.background === swatch.value
              ? 'ring-2 ring-slate ring-offset-1'
              : 'border-line'
          }`}
          style={{ background: swatch.value }}
          onClick={() => model.setBackground(swatch.value)}
        >
          {model.background === swatch.value ? (
            <span
              aria-hidden
              className={`text-xs ${swatch.value === '#ffffff' ? 'text-black' : 'text-white'}`}
            >
              ✓
            </span>
          ) : null}
        </button>
      ))}
    </div>
  )
}
