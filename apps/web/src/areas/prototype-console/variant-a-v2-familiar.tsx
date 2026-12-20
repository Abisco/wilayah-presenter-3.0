// PROTOTYPE (#200): throwaway. Variant A, "v2-familiar".
// Hypothesis: experienced v2 operators want everything on one screen with nothing hidden.
// Controls column on the left (Settings, Select, Playlist, Shortcuts always visible),
// Previous/Next with neighbour previews, output region on the right.
import { useState } from 'react'

import { search, sequencesOf, contentTypes, type ContentType } from './content'
import { MockOutput } from './mock-output'
import {
  BackgroundSwatches,
  FitWarning,
  Kbd,
  LayoutToggle,
  OnAirBar,
  SizeStepper,
} from './shared-bits'
import type { ConsoleModel, OutputResolution } from './use-console-model'
import { getSequence, typeLabel } from './content'

export function VariantA({
  model,
  resolution,
}: {
  model: ConsoleModel
  resolution: OutputResolution
}) {
  const single = model.monitors === 'single'

  return (
    <div className="grid h-screen grid-cols-[minmax(320px,380px)_1fr] gap-3 bg-paper p-3 pb-16 text-ink">
      <aside className="flex min-h-0 flex-col gap-2 overflow-y-auto pr-1">
        <SettingsPanel model={model} />
        <SelectPanel model={model} />
        <PlaylistPanel model={model} />
        <ShortcutsPanel />
      </aside>

      <main className="flex min-h-0 flex-col gap-2 overflow-y-auto *:shrink-0">
        <header className="flex items-center gap-3">
          {single ? (
            <OnAirBar model={model} />
          ) : (
            <div className="min-w-0">
              <p className="text-xs text-muted">Preview (selected)</p>
              <h1 className="truncate text-xl font-semibold">
                {model.sequence.title} · {model.slide?.label}
              </h1>
            </div>
          )}
          {single ? null : (
            <div className="ml-auto flex items-center gap-2" aria-label="On monitor 2">
              <div className="text-right text-xs leading-tight">
                <strong className="text-sm">Live on monitor 2</strong>
                <br />
                <span className="text-muted">
                  {model.outputSlide && model.live
                    ? `${getSequence(model.live.sequenceId).title} · ${model.outputSlide.label}`
                    : 'Blank'}
                </span>
              </div>
              <div className="w-40 shrink-0 shrink-0 overflow-hidden rounded-compact border-2 border-green">
                <MockOutput
                  slide={model.outputSlide}
                  layout={model.layout}
                  background={model.background}
                  arabicPx={model.arabicPx}
                  englishPx={model.englishPx}
                  lineSpacing={model.lineSpacing}
                  showArabic={model.showArabic}
                  showEnglish={model.showEnglish}
                  resolution={resolution}
                />
              </div>
            </div>
          )}
          <div className={`${single ? 'ml-auto ' : ''}flex items-center gap-2`}>
            <button
              type="button"
              className="rounded-compact border border-line bg-surface px-3 py-1.5 text-sm font-medium"
              onClick={model.toggleBlank}
            >
              {model.blank ? 'Unblank' : 'Blank'} <Kbd>B</Kbd>
            </button>
            {single ? null : (
              <button
                type="button"
                className="rounded-compact bg-green px-4 py-1.5 text-sm font-semibold text-surface"
                onClick={model.present}
              >
                Present <Kbd>Enter</Kbd>
              </button>
            )}
          </div>
        </header>

        <FitWarning model={model} />

        <div className="grid grid-cols-2 gap-2">
          <NeighbourCard side="Previous" model={model} />
          <NeighbourCard side="Next" model={model} />
        </div>

        <section aria-label={single ? 'Output region' : 'Preview'} className={single ? 'shrink-0' : 'max-w-3xl shrink-0'}>
          <div
            className={
              single
                ? 'shrink-0 overflow-hidden rounded-compact outline-2 outline-dashed outline-saffron'
                : 'shrink-0 overflow-hidden rounded-compact border border-line'
            }
          >
            <MockOutput
              slide={single ? model.outputSlide : model.slide}
              layout={model.layout}
              background={model.background}
              arabicPx={model.arabicPx}
              englishPx={model.englishPx}
              lineSpacing={model.lineSpacing}
              showArabic={model.showArabic}
              showEnglish={model.showEnglish}
              resolution={resolution}
              onFit={model.setFit}
            />
          </div>
          <p className="mt-1 text-xs text-muted">
            {single
              ? 'This region is the output. Crop the OBS capture to the dashed outline.'
              : 'Preview of the selected slide. Monitor 2 shows what is live.'}
          </p>
        </section>

      </main>
    </div>
  )
}

function Panel({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-panel border border-line bg-surface p-3">
      <h2 className="mb-2 text-sm font-semibold">{title}</h2>
      <div className="flex flex-col gap-2">{children}</div>
    </section>
  )
}

function SettingsPanel({ model }: { model: ConsoleModel }) {
  return (
    <Panel title="Settings">
      <div className="flex items-center justify-between gap-2 text-sm">
        <span className="text-muted">Layout</span>
        <LayoutToggle model={model} />
      </div>
      <div className="flex items-center justify-between gap-2 text-sm">
        <span className="text-muted">Background</span>
        <BackgroundSwatches model={model} />
      </div>
      <SizeStepper
        label="Arabic"
        value={model.arabicPx}
        onChange={model.setArabicPx}
        keys="Alt+Q / Alt+W"
      />
      <SizeStepper
        label="English"
        value={model.englishPx}
        onChange={model.setEnglishPx}
        keys="Alt+E / Alt+R"
      />
      <label className="flex items-center gap-2 text-sm">
        <span className="w-14 text-muted">Spacing</span>
        <select
          className="h-7 rounded-compact border border-line bg-surface px-1"
          value={model.lineSpacing}
          onChange={(event) => model.setLineSpacing(Number(event.target.value))}
        >
          {[1.1, 1.25, 1.4, 1.6, 1.8].map((value) => (
            <option key={value} value={value}>
              {value}
            </option>
          ))}
        </select>
      </label>
      <div className="flex gap-4 text-sm">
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
      </div>
    </Panel>
  )
}

function SelectPanel({ model }: { model: ConsoleModel }) {
  const [query, setQuery] = useState('')
  const hits = search(query)
  const currentType = model.sequence.type

  return (
    <Panel title="Select">
      <input
        type="search"
        placeholder="Search 2:255, Kumayl, Ashura…"
        className="h-8 rounded-compact border border-line bg-paper px-2 text-sm"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
      />
      {hits.length > 0 ? (
        <ul className="max-h-40 overflow-y-auto rounded-compact border border-line bg-paper text-sm">
          {hits.map((hit) => (
            <li key={`${hit.cursor.sequenceId}:${hit.cursor.index}`}>
              <button
                type="button"
                className="flex w-full flex-col px-2 py-1 text-left hover:bg-soft"
                onClick={() => {
                  model.go(hit.cursor)
                  setQuery('')
                }}
              >
                <span className="font-medium">{hit.title}</span>
                <span className="truncate text-xs text-muted">{hit.detail}</span>
              </button>
            </li>
          ))}
        </ul>
      ) : null}
      <div className="grid grid-cols-[88px_1fr] items-center gap-x-2 gap-y-1.5 text-sm">
        <span className="text-muted">Source</span>
        <select
          className="h-7 rounded-compact border border-line bg-surface px-1"
          value={currentType}
          onChange={(event) => model.selectType(event.target.value as ContentType)}
        >
          {contentTypes.map((type) => (
            <option key={type.id} value={type.id}>
              {type.label}
            </option>
          ))}
        </select>
        <span className="text-muted">{currentType === 'quran' ? 'Surah' : typeLabel(currentType)}</span>
        <select
          className="h-7 rounded-compact border border-line bg-surface px-1"
          value={model.cursor.sequenceId}
          onChange={(event) => model.go({ sequenceId: event.target.value, index: 0 })}
        >
          {sequencesOf(currentType).map((sequence) => (
            <option key={sequence.id} value={sequence.id}>
              {sequence.title}
            </option>
          ))}
        </select>
        <span className="text-muted">{currentType === 'quran' ? 'Verse' : 'Slide'}</span>
        <select
          className="h-7 rounded-compact border border-line bg-surface px-1"
          value={model.cursor.index}
          onChange={(event) =>
            model.go({ sequenceId: model.cursor.sequenceId, index: Number(event.target.value) })
          }
        >
          {model.sequence.slides.map((slide, index) => (
            <option key={slide.label} value={index}>
              {slide.label}
            </option>
          ))}
        </select>
      </div>
    </Panel>
  )
}

function PlaylistPanel({ model }: { model: ConsoleModel }) {
  return (
    <Panel title="Playlist">
      <ul className="flex flex-col gap-1 text-sm">
        {model.playlist.map((entry) => {
          const sequence = getSequence(entry.cursor.sequenceId)
          const active = entry.cursor.sequenceId === model.cursor.sequenceId
          return (
            <li key={entry.id} className="flex items-center gap-1">
              <button
                type="button"
                className={`min-w-0 flex-1 truncate rounded-compact px-2 py-1 text-left ${
                  active ? 'bg-ink text-paper' : 'bg-soft'
                }`}
                onClick={() => model.go(entry.cursor)}
              >
                {sequence.title}
                <span className="opacity-70"> · {sequence.slides[entry.cursor.index]?.label}</span>
              </button>
              <button
                type="button"
                aria-label="Remove from playlist"
                className="px-1.5 text-muted"
                onClick={() => model.removeFromPlaylist(entry.id)}
              >
                ×
              </button>
            </li>
          )
        })}
      </ul>
      <button
        type="button"
        className="rounded-compact border border-dashed border-line px-2 py-1 text-sm text-muted"
        onClick={model.addToPlaylist}
      >
        + Add current
      </button>
    </Panel>
  )
}

function ShortcutsPanel() {
  const rows: [string, string][] = [
    ['← / →', 'Previous / next'],
    ['Enter', 'Present'],
    ['B', 'Blank'],
    ['Alt+Q / W', 'Arabic ±2px'],
    ['Alt+E / R', 'English ±2px'],
  ]

  return (
    <Panel title="Keyboard shortcuts">
      <dl className="grid grid-cols-[auto_1fr] items-center gap-x-3 gap-y-1 text-sm">
        {rows.map(([keys, action]) => (
          <div key={keys} className="contents">
            <dt>
              <Kbd>{keys}</Kbd>
            </dt>
            <dd className="text-muted">{action}</dd>
          </div>
        ))}
      </dl>
    </Panel>
  )
}

function NeighbourCard({ side, model }: { side: 'Previous' | 'Next'; model: ConsoleModel }) {
  const slide = side === 'Previous' ? model.previous : model.next
  const delta = side === 'Previous' ? -1 : 1

  return (
    <button
      type="button"
      disabled={!slide}
      className={`flex min-h-16 flex-col gap-0.5 rounded-panel border border-line p-2 text-left disabled:opacity-50 ${
        side === 'Next' ? 'bg-ink text-paper' : 'bg-surface'
      }`}
      onClick={() => model.step(delta)}
    >
      <span className="text-[11px] opacity-70">
        {side === 'Previous' ? '← Previous' : 'Next →'} {slide ? `· ${slide.label}` : ''}
      </span>
      <span className="truncate text-sm font-medium">{slide ? slide.english : side === 'Previous' ? 'Start' : 'End'}</span>
      {slide?.arabic ? (
        <span dir="rtl" className="truncate font-arabic text-base">
          {slide.arabic}
        </span>
      ) : null}
    </button>
  )
}
