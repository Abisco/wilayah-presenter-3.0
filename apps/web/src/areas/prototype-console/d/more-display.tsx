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
const spacings = [
  { value: '1.2', label: 'Small' },
  { value: '1.4', label: 'Normal' },
  { value: '1.6', label: 'Wider' },
  { value: '1.8', label: 'Very wide' },
] as const
function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3">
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
        className="size-8 cursor-pointer rounded border border-line bg-transparent p-0"
        onChange={(event) => onChange(event.target.value)}
      />
    </label>
  )
}

export function MoreDisplayBody({ model }: { model: ModelD }) {
  const { look, setLook } = model

  return (
    <div className="flex flex-col gap-6 text-sm">
      <Section title="Box and text colours">
        <div role="group" aria-label="Colour presets" className="flex flex-wrap gap-2">
          {presets.map((preset) => (
            <button
              key={preset.id}
              type="button"
              aria-pressed={look.preset === preset.id}
              className={`h-8 rounded-compact border px-2.5 text-xs ${look.preset === preset.id ? 'border-ink bg-ink text-paper' : 'border-line hover:bg-soft'}`}
              onClick={() => setLook({ preset: preset.id, ...preset.patch })}
            >
              {preset.label}
            </button>
          ))}
        </div>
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
        <div className="flex flex-col gap-1.5">
          <span className="text-muted">Other layouts</span>
          <Segmented
            label="Other layouts"
            value={model.layout}
            options={[
              { value: 'third', label: 'Lower third' },
              { value: 'full', label: 'Full' },
              {
                value: 'keyable',
                label: 'Keyable',
                title:
                  'Solid chroma green behind the text box, so a video switcher can key it out',
              },
              {
                value: 'alert',
                label: 'Alert',
                title: 'A taller text box with a red border, for urgent messages',
              },
            ]}
            onChange={model.setLayout}
          />
        </div>
        <div className="flex flex-col gap-1.5">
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
        <div className="flex flex-col gap-1.5">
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
        <div className="flex flex-col gap-1.5">
          <span className="text-muted">Line spacing</span>
          <Segmented
            label="Line spacing"
            value={String(look.spacing) as (typeof spacings)[number]['value']}
            options={spacings}
            onChange={(value) => setLook({ spacing: Number(value) })}
          />
        </div>
        <label className="flex flex-col gap-1.5">
          <span className="text-muted">Arabic font</span>
          <select
            className="h-8 rounded-compact border border-line bg-surface px-2"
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
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            className="h-8 rounded-compact border border-line px-2.5 text-xs hover:bg-soft"
            onClick={() => setLook({ ...presets[0]!.patch, preset: presets[0]!.id })}
          >
            Reset colours
          </button>
          <button
            type="button"
            className="h-8 rounded-compact border border-line px-2.5 text-xs hover:bg-soft"
            onClick={model.resetLook}
          >
            Reset layer
          </button>
        </div>
      </Section>
    </div>
  )
}
