// PROTOTYPE (#200): throwaway. Variant B, "grouped by content type".
// Hypothesis: with Hadith, Dua and Announcements next to Quran, the first question an operator
// asks is "what kind of thing am I presenting", so content type is the primary navigation and
// each type gets the lookup that suits it. v2 display controls stay visible on the right.
import { useEffect, useRef, useState } from 'react'

import { contentTypes, getSequence, search, sequencesOf } from './content'
import { MockOutput } from './mock-output'
import {
  BackgroundSwatches,
  FitWarning,
  Kbd,
  LayoutToggle,
  SizeStepper,
} from './shared-bits'
import type { ConsoleModel, OutputResolution } from './use-console-model'

export function VariantB({
  model,
  resolution,
}: {
  model: ConsoleModel
  resolution: OutputResolution
}) {
  const single = model.monitors === 'single'
  const type = model.sequence.type

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      const target = event.target as HTMLElement | null

      if (target?.closest('input, textarea, select, [contenteditable]') || event.altKey) {
        return
      }

      const match = contentTypes.find((entry) => entry.key === event.key)

      if (match) {
        model.selectType(match.id)
      }
    }

    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [model])

  return (
    <div className="flex h-screen flex-col bg-paper pb-14 text-ink">
      <nav aria-label="Content type" className="flex items-stretch gap-1 border-b border-line bg-surface px-3 pt-2">
        {contentTypes.map((entry) => (
          <button
            key={entry.id}
            type="button"
            aria-current={entry.id === type}
            className={`flex items-center gap-2 rounded-t-panel border border-b-0 px-4 py-2 text-sm font-medium ${
              entry.id === type
                ? 'border-line bg-paper text-ink'
                : 'border-transparent text-muted hover:text-ink'
            }`}
            onClick={() => model.selectType(entry.id)}
          >
            {entry.label}
            <Kbd>{entry.key}</Kbd>
          </button>
        ))}
        <div className="ml-auto flex items-center gap-2 pb-2">
          <button
            type="button"
            className="rounded-compact border border-line bg-paper px-3 py-1 text-sm font-medium"
            onClick={model.toggleBlank}
          >
            {model.blank ? 'Unblank' : 'Blank'} <Kbd>B</Kbd>
          </button>
          {single ? (
            <span className="rounded-compact bg-green px-3 py-1 text-sm font-semibold text-surface">
              On air
            </span>
          ) : (
            <button
              type="button"
              className="rounded-compact bg-green px-4 py-1 text-sm font-semibold text-surface"
              onClick={model.present}
            >
              Present <Kbd>Enter</Kbd>
            </button>
          )}
        </div>
      </nav>

      <div className="grid min-h-0 flex-1 grid-cols-[minmax(260px,300px)_1fr_minmax(260px,300px)] gap-3 p-3">
        <Library model={model} />

        <main className="flex min-h-0 flex-col gap-2 overflow-y-auto">
          <FitWarning model={model} />
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={!model.previous}
              className="rounded-compact border border-line bg-surface px-3 py-2 text-sm disabled:opacity-40"
              onClick={() => model.step(-1)}
            >
              ← Previous
            </button>
            <div className="min-w-0 flex-1 text-center">
              <p className="truncate text-sm font-semibold">{model.sequence.title}</p>
              <p className="text-xs text-muted">
                {model.slide?.label} · {model.cursor.index + 1} of {model.sequence.slides.length}
              </p>
            </div>
            <button
              type="button"
              disabled={!model.next}
              className="rounded-compact bg-ink px-3 py-2 text-sm text-paper disabled:opacity-40"
              onClick={() => model.step(1)}
            >
              Next →
            </button>
          </div>

          <div
            className={
              single
                ? 'overflow-hidden rounded-compact outline-2 outline-dashed outline-saffron'
                : 'overflow-hidden rounded-compact border border-line'
            }
          >
            <MockOutput
              slide={model.blank ? null : model.slide}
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
          <p className="text-xs text-muted">
            {single
              ? 'This region is the output. Crop the OBS capture to the dashed outline.'
              : 'Preview of the selected slide.'}
          </p>

          {single ? null : (
            <div className="flex items-start gap-3 rounded-panel border border-line bg-surface p-2">
              <div className="w-44 shrink-0 overflow-hidden rounded-compact border border-line">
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
              <p className="text-sm">
                <strong>Live on monitor 2</strong>
                <br />
                <span className="text-muted">
                  {model.outputSlide && model.live
                    ? `${getSequence(model.live.sequenceId).title} · ${model.outputSlide.label}`
                    : 'Blank'}
                </span>
              </p>
            </div>
          )}

          <p className="mt-auto text-xs text-muted">
            <Kbd>←</Kbd> <Kbd>→</Kbd> step · <Kbd>Enter</Kbd> present · <Kbd>B</Kbd> blank ·{' '}
            <Kbd>1</Kbd>–<Kbd>4</Kbd> content type · <Kbd>Alt+Q/W/E/R</Kbd> sizes
          </p>
        </main>

        <aside className="flex min-h-0 flex-col gap-2 overflow-y-auto">
          <section className="rounded-panel border border-line bg-surface p-3">
            <h2 className="mb-2 text-sm font-semibold">Display</h2>
            <div className="flex flex-col gap-2">
              <LayoutToggle model={model} />
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted">Background</span>
                <BackgroundSwatches model={model} />
              </div>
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
            </div>
          </section>

          <section className="rounded-panel border border-line bg-surface p-3">
            <h2 className="mb-2 text-sm font-semibold">Queue</h2>
            <ol className="flex flex-col gap-1 text-sm">
              {model.playlist.map((entry, position) => {
                const sequence = getSequence(entry.cursor.sequenceId)
                return (
                  <li key={entry.id} className="flex items-center gap-1">
                    <span className="w-4 text-muted">{position + 1}</span>
                    <button
                      type="button"
                      className="min-w-0 flex-1 truncate rounded-compact bg-soft px-2 py-1 text-left"
                      onClick={() => model.go(entry.cursor)}
                    >
                      {sequence.title}
                    </button>
                    <button
                      type="button"
                      aria-label="Remove from queue"
                      className="px-1.5 text-muted"
                      onClick={() => model.removeFromPlaylist(entry.id)}
                    >
                      ×
                    </button>
                  </li>
                )
              })}
            </ol>
            <button
              type="button"
              className="mt-2 w-full rounded-compact border border-dashed border-line px-2 py-1 text-sm text-muted"
              onClick={model.addToPlaylist}
            >
              + Add current
            </button>
          </section>
        </aside>
      </div>
    </div>
  )
}

/** Left pane: a lookup that suits the active content type, then the slides of the chosen item. */
function Library({ model }: { model: ConsoleModel }) {
  const type = model.sequence.type
  const items = sequencesOf(type)
  const [query, setQuery] = useState('')
  const [announcements, setAnnouncements] = useState<string[]>([])
  const draftRef = useRef<HTMLInputElement>(null)
  const hits = type === 'quran' || type === 'hadith' ? search(query) : []

  return (
    <section className="flex min-h-0 flex-col gap-2 rounded-panel border border-line bg-surface p-3">
      {type === 'quran' ? (
        <input
          type="search"
          placeholder="Jump to 2:255 or search"
          className="h-8 rounded-compact border border-line bg-paper px-2 text-sm"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
      ) : null}
      {type === 'hadith' ? (
        <input
          type="search"
          placeholder="Search hadith text"
          className="h-8 rounded-compact border border-line bg-paper px-2 text-sm"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
      ) : null}
      {hits.length > 0 ? (
        <ul className="max-h-36 overflow-y-auto rounded-compact border border-line bg-paper text-sm">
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

      {type === 'announcement' ? (
        <form
          className="flex gap-1"
          onSubmit={(event) => {
            event.preventDefault()
            const value = draftRef.current?.value.trim()

            if (value) {
              setAnnouncements((list) => [...list, value])
              draftRef.current!.value = ''
            }
          }}
        >
          <input
            ref={draftRef}
            placeholder="Type a new announcement"
            className="h-8 min-w-0 flex-1 rounded-compact border border-line bg-paper px-2 text-sm"
          />
          <button type="submit" className="rounded-compact bg-ink px-2 text-sm text-paper">
            Add
          </button>
        </form>
      ) : null}
      {announcements.length > 0 ? (
        <p className="text-xs text-muted">
          {announcements.length} draft announcement{announcements.length === 1 ? '' : 's'} (not
          wired in the prototype)
        </p>
      ) : null}

      <h2 className="text-xs font-semibold text-muted">
        {type === 'quran' ? 'Surahs' : type === 'hadith' ? 'Books' : type === 'dua' ? 'Duas and ziyarat' : 'Sets'}
      </h2>
      <ul className="max-h-[34%] shrink-0 overflow-y-auto text-sm">
        {items.map((sequence) => (
          <li key={sequence.id}>
            <button
              type="button"
              className={`flex w-full items-baseline gap-2 rounded-compact px-2 py-1 text-left ${
                sequence.id === model.cursor.sequenceId ? 'bg-ink text-paper' : 'hover:bg-soft'
              }`}
              onClick={() => model.go({ sequenceId: sequence.id, index: 0 })}
            >
              <span className="min-w-0 flex-1 truncate">{sequence.title}</span>
              <span dir="rtl" className="font-arabic text-sm opacity-70">
                {sequence.arabicTitle}
              </span>
            </button>
          </li>
        ))}
      </ul>

      <h2 className="text-xs font-semibold text-muted">
        {type === 'quran' ? 'Verses' : type === 'dua' ? 'Lines' : 'Slides'}
      </h2>
      <ol className="min-h-0 flex-1 overflow-y-auto text-sm">
        {model.sequence.slides.map((slide, index) => (
          <li key={slide.label}>
            <button
              type="button"
              className={`flex w-full gap-2 rounded-compact px-2 py-1 text-left ${
                index === model.cursor.index ? 'bg-ink text-paper' : 'hover:bg-soft'
              }`}
              onClick={() => model.go({ sequenceId: model.cursor.sequenceId, index })}
            >
              <span className="w-12 shrink-0 text-xs opacity-70">{slide.label}</span>
              <span className="truncate">{slide.english}</span>
            </button>
          </li>
        ))}
      </ol>
    </section>
  )
}
