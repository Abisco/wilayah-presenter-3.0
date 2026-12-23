// PROTOTYPE (#200): throwaway. Variant C, the finalized candidate (B, restructured after review).
// Changes from B:
//  - Content-type tabs live inside the Library panel: they only change what the library lists.
//    Switching tab never moves the selection or what is on air (browse state is local to the panel).
//  - Three columns share one top and one bottom edge. The stage sits at a fixed offset in both
//    monitor modes (status row and warning slot are fixed-height), so the OBS crop never moves.
//  - Previous / Blank / Present / Next form one fixed action row under the stage, with neighbour
//    snippets inside Previous/Next. Present is always in the same place.
//  - Search is scoped to the active tab and replaces the list (no clipped dropdown).
//  - Shortcuts are one full-width strip along the bottom.
import { useEffect, useRef, useState, type ReactNode } from 'react'

import {
  contentTypes,
  getSequence,
  sameCursor,
  search,
  sequencesOf,
  type ContentType,
  type Cursor,
} from './content'
import { MockOutput } from './mock-output'
import {
  BackgroundSwatches,
  FitWarning,
  Kbd,
  LayoutToggle,
  SizeStepper,
} from './shared-bits'
import type { ConsoleModel, OutputResolution } from './use-console-model'

const tabLabels: Record<ContentType, string> = {
  quran: 'Quran',
  hadith: 'Hadith',
  dua: 'Duas',
  announcement: 'Notices',
}

export function VariantC({
  model,
  resolution,
}: {
  model: ConsoleModel
  resolution: OutputResolution
}) {
  const single = model.monitors === 'single'

  return (
    <div className="flex h-screen flex-col bg-paper pb-14 text-ink">
      <div className="grid min-h-0 flex-1 grid-cols-[minmax(280px,330px)_minmax(0,1fr)_minmax(250px,290px)] gap-3 p-3">
        <Library model={model} />

        <main className="flex min-h-0 min-w-0 flex-col gap-2 overflow-y-auto">
          <StatusRow model={model} />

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

          <ActionRow model={model} />

          <FitWarning
            model={model}
            idle={
              <p className="text-xs text-muted">
                {single
                  ? 'This region is the output. Crop the OBS capture to the dashed outline.'
                  : 'The big preview is the selected slide. The thumbnail is what monitor 2 shows.'}
              </p>
            }
          />

          {single ? null : (
            <div className="flex shrink-0 items-center gap-3 rounded-panel border border-line bg-surface p-2">
              <div className="w-40 shrink-0 overflow-hidden rounded-compact border border-line">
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
              <p className="min-w-0 text-sm">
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
        </main>

        <aside className="flex min-h-0 flex-col gap-3">
          <Panel title="Display" className="shrink-0">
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
          </Panel>

          <Panel title="Queue" className="min-h-0 flex-1">
            <ol className="min-h-0 flex-1 overflow-y-auto text-sm">
              {model.playlist.map((entry, position) => {
                const sequence = getSequence(entry.cursor.sequenceId)
                const selected = sameCursor(model.cursor, entry.cursor)

                return (
                  <li key={entry.id} className="flex items-center gap-1 py-0.5">
                    <span className="w-4 shrink-0 text-muted">{position + 1}</span>
                    <button
                      type="button"
                      className={`min-w-0 flex-1 truncate rounded-compact px-2 py-1 text-left ${
                        selected ? 'bg-ink text-paper' : 'bg-soft'
                      }`}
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
              className="mt-2 w-full shrink-0 rounded-compact border border-dashed border-line px-2 py-1 text-sm text-muted"
              onClick={model.addToPlaylist}
            >
              + Add current
            </button>
          </Panel>
        </aside>
      </div>

      <p className="shrink-0 px-4 pb-1 text-xs text-muted">
        <Kbd>←</Kbd> <Kbd>→</Kbd> step · <Kbd>Enter</Kbd> present · <Kbd>B</Kbd> blank ·{' '}
        <Kbd>Alt+1</Kbd>–<Kbd>4</Kbd> library tab · <Kbd>Alt+Q/W/E/R</Kbd> sizes
      </p>
    </div>
  )
}

function Panel({
  title,
  className = '',
  children,
}: {
  title: string
  className?: string
  children: ReactNode
}) {
  return (
    <section
      className={`flex flex-col rounded-panel border border-line bg-surface p-3 ${className}`}
    >
      <h2 className="mb-2 shrink-0 text-sm font-semibold">{title}</h2>
      {children}
    </section>
  )
}

/** Fixed-height row: what is on air, and what is selected. The stage below never moves. */
function StatusRow({ model }: { model: ConsoleModel }) {
  const single = model.monitors === 'single'
  const liveTitle =
    model.live && !model.blank
      ? `${getSequence(model.live.sequenceId).title} · ${getSequence(model.live.sequenceId).slides[model.live.index]?.label}`
      : model.blank
        ? 'Blank'
        : 'Nothing'

  return (
    <div className="grid h-14 shrink-0 grid-cols-2 gap-2">
      <div className="min-w-0 rounded-compact border border-line bg-surface px-3 py-1.5">
        <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-muted">
          <span
            className={`size-2 rounded-full ${model.live && !model.blank ? 'bg-green' : 'bg-line'}`}
          />
          {single ? 'On air' : 'On air, monitor 2'}
        </p>
        <p className="truncate text-sm font-semibold">{liveTitle}</p>
      </div>
      <div
        className={`min-w-0 rounded-compact border px-3 py-1.5 ${
          model.pending ? 'border-saffron bg-saffron/10' : 'border-line bg-surface'
        }`}
      >
        <p className="text-[11px] font-semibold uppercase tracking-wide text-muted">
          Selected{model.pending ? ', not on air' : ''}
        </p>
        <p className="truncate text-sm font-semibold">
          {model.sequence.title} · {model.slide?.label}
        </p>
      </div>
    </div>
  )
}

function ActionRow({ model }: { model: ConsoleModel }) {
  return (
    <div className="flex h-14 shrink-0 items-stretch gap-2">
      <button
        type="button"
        disabled={!model.previous}
        className="min-w-0 flex-1 rounded-compact border border-line bg-surface px-3 text-left disabled:opacity-40"
        onClick={() => model.step(-1)}
      >
        <span className="block text-sm font-medium">← Previous</span>
        <span className="block truncate text-xs text-muted">
          {model.previous?.english ?? 'Start of this item'}
        </span>
      </button>
      <button
        type="button"
        aria-pressed={model.blank}
        className={`w-24 shrink-0 rounded-compact border px-2 text-sm font-medium ${
          model.blank ? 'border-ink bg-ink text-paper' : 'border-line bg-surface'
        }`}
        onClick={model.toggleBlank}
      >
        {model.blank ? 'Unblank' : 'Blank'} <Kbd>B</Kbd>
      </button>
      <button
        type="button"
        className={`w-36 shrink-0 rounded-compact px-2 text-sm font-semibold ${
          model.pending ? 'bg-green text-surface' : 'border border-line bg-soft text-muted'
        }`}
        onClick={model.present}
      >
        Present <Kbd>Enter</Kbd>
      </button>
      <button
        type="button"
        disabled={!model.next}
        className="min-w-0 flex-1 rounded-compact bg-ink px-3 text-left text-paper disabled:opacity-40"
        onClick={() => model.step(1)}
      >
        <span className="block text-sm font-medium">Next →</span>
        <span className="block truncate text-xs opacity-70">
          {model.next?.english ?? 'End of this item'}
        </span>
      </button>
    </div>
  )
}

/** Library: tabs, a lookup for the tab's type, the tab's items, then the browsed item's slides. */
function Library({ model }: { model: ConsoleModel }) {
  // Browse state is local on purpose: switching tab must not touch the selection or the output.
  const [tab, setTab] = useState<ContentType>(model.sequence.type)
  const [browsing, setBrowsing] = useState<Record<ContentType, string>>(() => ({
    quran: sequencesOf('quran')[0]!.id,
    hadith: sequencesOf('hadith')[0]!.id,
    dua: sequencesOf('dua')[0]!.id,
    announcement: sequencesOf('announcement')[0]!.id,
    [model.sequence.type]: model.cursor.sequenceId,
  }))
  const [query, setQuery] = useState('')
  const [drafts, setDrafts] = useState(0)
  const draftRef = useRef<HTMLInputElement>(null)
  const selectedRow = useRef<HTMLLIElement>(null)

  // When the selection moves from outside the panel (queue click, search jump), follow it.
  const [followed, setFollowed] = useState(model.cursor.sequenceId)

  if (followed !== model.cursor.sequenceId) {
    setFollowed(model.cursor.sequenceId)
    setTab(model.sequence.type)
    setBrowsing((current) => ({ ...current, [model.sequence.type]: model.cursor.sequenceId }))
  }

  useEffect(() => {
    selectedRow.current?.scrollIntoView({ block: 'center' })
  }, [model.cursor, tab])

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      // Alt+1..4, not bare digits: bare keys are reserved for live actions and typing. Works
      // inside the search box too. event.code because Option+digit types a symbol on a Mac.
      if (!event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) {
        return
      }

      const match = contentTypes.find((entry) => event.code === `Digit${entry.key}`)

      if (match) {
        event.preventDefault()
        setTab(match.id)
        setQuery('')
      }
    }

    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const items = sequencesOf(tab)
  const browsed = getSequence(browsing[tab])
  const hits = tab === 'quran' || tab === 'hadith' ? search(query, tab) : []
  const searching = query.trim().length > 0 && (tab === 'quran' || tab === 'hadith')

  function choose(cursor: Cursor) {
    model.go(cursor)
    setQuery('')
  }

  return (
    <section className="flex min-h-0 flex-col rounded-panel border border-line bg-surface">
      <nav aria-label="Library" className="grid shrink-0 grid-cols-4 gap-1 border-b border-line p-2">
        {contentTypes.map((entry) => (
          <button
            key={entry.id}
            type="button"
            aria-pressed={entry.id === tab}
            title={`${entry.label} (Alt+${entry.key})`}
            className={`flex items-center justify-center gap-1.5 rounded-compact px-1 py-1.5 text-sm font-medium ${
              entry.id === tab ? 'bg-ink text-paper' : 'text-muted hover:bg-soft hover:text-ink'
            }`}
            onClick={() => {
              setTab(entry.id)
              setQuery('')
            }}
          >
            {tabLabels[entry.id]}
          </button>
        ))}
      </nav>

      <div className="flex min-h-0 flex-1 flex-col gap-2 p-3">
        {tab === 'quran' || tab === 'hadith' ? (
          <input
            type="search"
            aria-label={tab === 'quran' ? 'Jump to a verse or search' : 'Search hadith text'}
            placeholder={tab === 'quran' ? 'Jump to 2:255, or search verses' : 'Search hadith text'}
            className="h-8 shrink-0 rounded-compact border border-line bg-paper px-2 text-sm"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Escape') {
                setQuery('')
              } else if (event.key === 'Enter' && hits[0]) {
                choose(hits[0].cursor)
              }
            }}
          />
        ) : null}

        {tab === 'announcement' ? (
          <form
            className="flex shrink-0 gap-1"
            onSubmit={(event) => {
              event.preventDefault()

              if (draftRef.current?.value.trim()) {
                setDrafts((count) => count + 1)
                draftRef.current.value = ''
              }
            }}
          >
            <input
              ref={draftRef}
              aria-label="New announcement"
              placeholder="Type a new announcement"
              className="h-8 min-w-0 flex-1 rounded-compact border border-line bg-paper px-2 text-sm"
            />
            <button type="submit" className="rounded-compact bg-ink px-3 text-sm text-paper">
              Add
            </button>
          </form>
        ) : null}
        {drafts > 0 && tab === 'announcement' ? (
          <p className="shrink-0 text-xs text-muted">
            {drafts} draft{drafts === 1 ? '' : 's'} (not wired in the prototype)
          </p>
        ) : null}

        {searching ? (
          <>
            <h3 className="shrink-0 text-xs font-semibold text-muted">
              {hits.length} result{hits.length === 1 ? '' : 's'} in {tabLabels[tab]}
            </h3>
            <ul className="min-h-0 flex-1 overflow-y-auto text-sm">
              {hits.map((hit) => (
                <li key={`${hit.cursor.sequenceId}:${hit.cursor.index}`}>
                  <button
                    type="button"
                    className="flex w-full flex-col rounded-compact px-2 py-1.5 text-left hover:bg-soft"
                    onClick={() => choose(hit.cursor)}
                  >
                    <span className="font-medium">{hit.title}</span>
                    <span className="line-clamp-2 text-xs text-muted">{hit.detail}</span>
                  </button>
                </li>
              ))}
              {hits.length === 0 ? (
                <li className="px-2 py-1.5 text-muted">Nothing found. Esc clears the search.</li>
              ) : null}
            </ul>
          </>
        ) : (
          <>
            {items.length > 1 ? (
              <ul className="max-h-[32%] shrink-0 overflow-y-auto text-sm">
                {items.map((sequence) => (
                  <li key={sequence.id}>
                    <button
                      type="button"
                      className={`flex w-full items-baseline gap-2 rounded-compact px-2 py-1 text-left ${
                        sequence.id === browsed.id ? 'bg-soft font-semibold' : 'hover:bg-soft'
                      }`}
                      onClick={() => choose({ sequenceId: sequence.id, index: 0 })}
                    >
                      <span className="min-w-0 flex-1 truncate">{sequence.title}</span>
                      <span dir="rtl" className="font-arabic text-sm text-muted">
                        {sequence.arabicTitle}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="shrink-0 px-2">
                <p className="text-sm font-semibold">{browsed.title}</p>
                <p className="text-xs text-muted">{browsed.subtitle}</p>
              </div>
            )}

            <h3 className="shrink-0 border-t border-line px-2 pt-2 text-xs font-semibold text-muted">
              {tab === 'quran' ? 'Verses' : tab === 'dua' ? 'Lines' : 'Slides'} of {browsed.title}
            </h3>
            <ol key={browsed.id} className="min-h-0 flex-1 overflow-y-auto text-sm">
              {browsed.slides.map((slide, index) => {
                const here = { sequenceId: browsed.id, index }
                const selected = sameCursor(model.cursor, here)
                const onAir = !model.blank && sameCursor(model.live, here)

                return (
                  <li key={slide.label} ref={selected ? selectedRow : undefined}>
                    <button
                      type="button"
                      className={`flex w-full items-center gap-2 rounded-compact px-2 py-1 text-left ${
                        selected ? 'bg-ink text-paper' : 'hover:bg-soft'
                      }`}
                      onClick={() => choose(here)}
                    >
                      <span className="w-14 shrink-0 text-xs opacity-70">
                        {slide.label.replace('Announcement ', '#')}
                      </span>
                      <span className="min-w-0 flex-1 truncate">{slide.english}</span>
                      {onAir ? (
                        <span
                          title="On air"
                          className="size-2 shrink-0 rounded-full bg-green ring-2 ring-surface"
                        />
                      ) : null}
                    </button>
                  </li>
                )
              })}
            </ol>
          </>
        )}
      </div>
    </section>
  )
}
