import type { ReactNode } from 'react'

import type { Look, ModelD } from './model'
import { Segmented } from './ui'

const presets: { id: string; label: string; patch: Partial<Look> }[] = [
  {
    id: 'karbala-dark',
    label: 'Karbala dark',
    patch: {
      boxColor: '#000000',
      boxOpacity: 86,
      arabicColor: '#ffffff',
      englishColor: '#f7e19a',
    },
  },
  {
    id: 'transparent',
    label: 'Transparent lower third',
    patch: {
      boxColor: '#000000',
      boxOpacity: 35,
      arabicColor: '#ffffff',
      englishColor: '#ffffff',
    },
  },
  {
    id: 'classic',
    label: 'Classic light',
    patch: {
      boxColor: '#f6f1e4',
      boxOpacity: 94,
      arabicColor: '#1d1d1d',
      englishColor: '#5a4a1c',
    },
  },
  {
    id: 'high-contrast',
    label: 'High contrast',
    patch: {
      boxColor: '#000000',
      boxOpacity: 100,
      arabicColor: '#ffff00',
      englishColor: '#ffffff',
    },
  },
]
const images = [
  'Automatic',
  'Use style background',
  'Minaret dusk',
  'Green dome',
  'Calligraphy',
]
const spacings = [
  { value: '1.2', label: 'Small' },
  { value: '1.4', label: 'Normal' },
  { value: '1.6', label: 'Wider' },
  { value: '1.8', label: 'Very wide' },
] as const
function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-2">
      <h3 className="text-xs font-semibold uppercase tracking-wide text-muted">
        {title}
      </h3>
      {children}
    </section>
  )
}

function ColorField({
  label,
  value,
  onChange,
}: {
  label: string
  value: string
  onChange: (next: string) => void
}) {
  return (
    <label className="flex items-center justify-between gap-2 text-sm">
      <span className="text-muted">{label}</span>
      <input
        type="color"
        value={value}
        className="size-7 cursor-pointer rounded border border-line bg-transparent p-0"
        onChange={(event) => onChange(event.target.value)}
      />
    </label>
  )
}

export function MoreDisplayBody({
  model,
  columns,
}: {
  model: ModelD
  columns?: boolean
}) {
  const { look, setLook } = model

  return (
    <div className={`grid gap-4 text-sm ${columns ? 'sm:grid-cols-2' : ''}`}>
      <Section title="Visual style">
        <div className="flex flex-wrap gap-1">
          {presets.map((preset) => (
            <button
              key={preset.id}
              type="button"
              aria-pressed={look.preset === preset.id}
              className={`rounded-compact border px-2 py-1 text-xs ${look.preset === preset.id ? 'border-ink bg-ink text-paper' : 'border-line'}`}
              onClick={() => setLook({ preset: preset.id, ...preset.patch })}
            >
              {preset.label}
            </button>
          ))}
        </div>
        <input
          aria-label="Search visual styles"
          placeholder="Search visual styles"
          className="h-8 rounded-compact border border-line bg-paper px-2"
        />
      </Section>

      <Section title="Background image">
        <div className="flex flex-wrap gap-1">
          {images.map((image) => (
            <button
              key={image}
              type="button"
              aria-pressed={look.bgImage === image}
              className={`rounded-compact border px-2 py-1 text-xs ${look.bgImage === image ? 'border-ink bg-ink text-paper' : 'border-line'}`}
              onClick={() => setLook({ bgImage: image })}
            >
              {image}
            </button>
          ))}
        </div>
        <ColorField
          label="Custom background colour"
          value={model.background}
          onChange={model.setBackground}
        />
      </Section>

      <Section title="Box and text colours">
        <ColorField
          label="Box"
          value={look.boxColor}
          onChange={(boxColor) => setLook({ boxColor })}
        />
        <ColorField
          label="Arabic"
          value={look.arabicColor}
          onChange={(arabicColor) => setLook({ arabicColor })}
        />
        <ColorField
          label="Translation"
          value={look.englishColor}
          onChange={(englishColor) => setLook({ englishColor })}
        />
        <ColorField
          label="Metadata"
          value={look.metaColor}
          onChange={(metaColor) => setLook({ metaColor })}
        />
        <label className="flex items-center gap-2">
          <span className="w-24 text-muted">Box opacity</span>
          <input
            type="range"
            min={0}
            max={100}
            value={look.boxOpacity}
            aria-label="Box opacity"
            className="min-w-0 flex-1"
            onChange={(event) => setLook({ boxOpacity: Number(event.target.value) })}
          />
          <span className="w-9 text-right text-xs text-muted">{look.boxOpacity}%</span>
        </label>
      </Section>

      <Section title="Layout">
        <div className="flex items-center justify-between gap-2">
          <span className="text-muted">Other layouts</span>
          <Segmented
            label="Other layouts"
            value={model.layout}
            options={[
              { value: 'third', label: 'Third' },
              { value: 'full', label: 'Full' },
              { value: 'keyable', label: 'Keyable' },
              { value: 'alert', label: 'Alert' },
            ]}
            onChange={model.setLayout}
          />
        </div>
        <div className="flex items-center justify-between gap-2">
          <span className="text-muted">Text placement</span>
          <Segmented
            label="Text placement"
            value={look.placement}
            options={[
              { value: 'auto', label: 'Auto' },
              { value: 'english', label: 'English' },
              { value: 'arabic', label: 'Arabic' },
              { value: 'both', label: 'Both' },
            ]}
            onChange={(placement) => setLook({ placement })}
          />
        </div>
        <div className="flex items-center justify-between gap-2">
          <span className="text-muted">Keep corner clear</span>
          <Segmented
            label="Keep corner clear"
            value={look.corner}
            options={[
              { value: 'none', label: 'None' },
              { value: 'left', label: 'Left' },
              { value: 'right', label: 'Right' },
            ]}
            onChange={(corner) => setLook({ corner })}
          />
        </div>
        <div className="flex items-center justify-between gap-2">
          <span className="text-muted">Line spacing</span>
          <Segmented
            label="Line spacing"
            value={String(look.spacing) as (typeof spacings)[number]['value']}
            options={spacings}
            onChange={(value) => setLook({ spacing: Number(value) })}
          />
        </div>
        <label className="flex items-center justify-between gap-2">
          <span className="text-muted">Arabic font</span>
          <select
            className="h-7 rounded-compact border border-line bg-surface px-1"
            value={look.font}
            onChange={(event) => setLook({ font: event.target.value as Look['font'] })}
          >
            <option value="naskh">Naskh</option>
            <option value="kufi">Kufi</option>
            <option value="amiri">Amiri</option>
          </select>
        </label>
      </Section>

      <Section title="Reset">
        <div className="flex flex-wrap gap-1">
          <button
            type="button"
            className="rounded-compact border border-line px-2 py-1 text-xs"
            onClick={() => setLook({ ...presets[0]!.patch, preset: presets[0]!.id })}
          >
            Reset colours
          </button>
          <button
            type="button"
            className="rounded-compact border border-line px-2 py-1 text-xs"
            onClick={() => model.setOverride(model.cursor, null)}
          >
            Clear styles
          </button>
          <button
            type="button"
            className="rounded-compact border border-line px-2 py-1 text-xs"
            onClick={model.resetLook}
          >
            Reset layer
          </button>
        </div>
      </Section>
    </div>
  )
}
