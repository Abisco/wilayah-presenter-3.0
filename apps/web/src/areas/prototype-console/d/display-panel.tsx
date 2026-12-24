import type { Ref } from 'react'

import { BackgroundSwatchesLite, LayoutPair, SizeStepper } from './display-bits'
import { MoreDisplayBody } from './more-display'
import { backgroundName, type ModelD } from './model'
import { Panel } from './ui'

export function DisplayPanel({
  model,
  onMore,
  openerRef,
}: {
  model: ModelD
  onMore: () => void
  openerRef: Ref<HTMLButtonElement>
}) {
  return (
    <Panel title="Display" className="shrink-0">
      <div className="flex flex-col gap-4">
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
        </div>
        <div className="flex flex-col gap-2.5 border-t border-line pt-4 text-sm">
          <div className="flex items-center justify-between gap-3">
            <span className="text-muted">Layout</span>
            <LayoutPair model={model} />
          </div>
          <div className="flex items-center justify-between gap-3">
            <span className="min-w-0 truncate text-muted">
              Background
              <span className="max-[1360px]:hidden">
                {' '}
                · {backgroundName(model.background)}
              </span>
            </span>
            <BackgroundSwatchesLite model={model} />
          </div>
          <div className="flex items-center justify-between gap-3">
            <span className="text-muted">Show</span>
            <span className="flex gap-4">
              <label className="flex h-8 items-center gap-2">
                <input
                  type="checkbox"
                  className="size-4"
                  checked={model.showArabic}
                  disabled={model.showArabic && !model.showEnglish}
                  onChange={(event) => model.setShowArabic(event.target.checked)}
                />
                Arabic
              </label>
              <label className="flex h-8 items-center gap-2">
                <input
                  type="checkbox"
                  className="size-4"
                  checked={model.showEnglish}
                  disabled={model.showEnglish && !model.showArabic}
                  onChange={(event) => model.setShowEnglish(event.target.checked)}
                />
                English
              </label>
            </span>
          </div>
        </div>
        <button
          ref={openerRef}
          type="button"
          className="h-9 rounded-compact border border-line text-sm text-muted hover:bg-soft hover:text-ink"
          onClick={onMore}
        >
          More display options ▸
        </button>
      </div>
    </Panel>
  )
}

// Replaces the Display and Queue panels in place, so the stage and the library stay uncovered.
export function MoreOptionsPanel({
  model,
  onBack,
}: {
  model: ModelD
  onBack: () => void
}) {
  return (
    <section
      aria-label="More display options"
      data-no-present
      className="flex min-h-0 flex-1 flex-col rounded-panel border border-line bg-surface"
    >
      <div className="flex shrink-0 items-center gap-3 border-b border-line px-3 py-2">
        <button
          type="button"
          autoFocus
          title="Back to Display (Esc)"
          className="h-8 rounded-compact border border-line px-3 text-sm font-medium hover:bg-soft"
          onClick={onBack}
        >
          ← Back
        </button>
        <h2 className="min-w-0 truncate text-sm font-semibold">
          Display <span className="text-muted">›</span> More options
        </h2>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto p-3">
        <MoreDisplayBody model={model} />
      </div>
    </section>
  )
}
