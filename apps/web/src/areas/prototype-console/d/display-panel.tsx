import { useState } from 'react'

import { BackgroundSwatchesLite, LayoutPair, SizeStepper } from './display-bits'
import { MoreDisplayBody } from './more-display'
import { backgroundName, type ModelD } from './model'
import { Modal, Panel } from './ui'

export type MoreMode = 'dialog' | 'inline'

export function DisplayPanel({ model, more }: { model: ModelD; more: MoreMode }) {
  const [open, setOpen] = useState(false)

  return (
    <Panel title="Display" className="shrink-0">
      <div className="flex flex-col gap-2">
        <SizeStepper
          label="Arabic"
          value={model.arabicPx}
          onChange={model.setArabicPx}
          keys="Alt+Q/W"
        />
        <SizeStepper
          label="English"
          value={model.englishPx}
          onChange={model.setEnglishPx}
          keys="Alt+E/R"
        />
        <div className="flex items-center justify-between text-sm">
          <span className="text-muted">Layout</span>
          <LayoutPair model={model} />
        </div>
        <div className="flex items-center justify-between text-sm">
          <span className="min-w-0 truncate text-muted">
            Background · {backgroundName(model.background)}
          </span>
          <BackgroundSwatchesLite model={model} />
        </div>
        <div className="flex items-center justify-between gap-4 text-sm">
          <span className="text-muted">Show</span>
          <span className="flex gap-4">
            <label className="flex items-center gap-1.5">
              <input
                type="checkbox"
                checked={model.showArabic}
                disabled={model.showArabic && !model.showEnglish}
                onChange={(event) => model.setShowArabic(event.target.checked)}
              />
              Arabic
            </label>
            <label className="flex items-center gap-1.5">
              <input
                type="checkbox"
                checked={model.showEnglish}
                disabled={model.showEnglish && !model.showArabic}
                onChange={(event) => model.setShowEnglish(event.target.checked)}
              />
              English
            </label>
          </span>
        </div>
        <button
          type="button"
          aria-expanded={open}
          className="h-8 rounded-compact border border-line text-sm text-muted hover:bg-soft hover:text-ink"
          onClick={() => setOpen((value) => !value)}
        >
          {open && more === 'inline' ? '▾' : '▸'} More display options
        </button>
        {open && more === 'inline' ? <MoreDisplayBody model={model} /> : null}
      </div>
      {open && more === 'dialog' ? (
        <Modal title="More display options" side onClose={() => setOpen(false)}>
          <MoreDisplayBody model={model} />
        </Modal>
      ) : null}
    </Panel>
  )
}
