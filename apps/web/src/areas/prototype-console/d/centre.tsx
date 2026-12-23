import { useState } from 'react'

import { MockOutput, type MockLook } from '../mock-output'
import { fontFamilies, type ModelD, type OutputResolution } from './model'
import { Kbd } from './ui'

function mockLook(model: ModelD): MockLook {
  const { look } = model

  return {
    boxColor: look.boxColor,
    boxOpacity: look.boxOpacity,
    arabicColor: look.arabicColor,
    englishColor: look.englishColor,
    metaColor: look.metaColor,
    arabicFont: fontFamilies[look.font],
  }
}

function Output({
  model,
  slide,
  resolution,
  onFit,
  className,
}: {
  model: ModelD
  slide: ModelD['slide']
  resolution: OutputResolution
  onFit: Parameters<typeof MockOutput>[0]['onFit']
  className?: string
}) {
  return (
    <MockOutput
      slide={slide}
      layout={model.layout}
      background={model.background}
      arabicPx={model.arabicPx}
      englishPx={model.englishPx}
      lineSpacing={model.look.spacing}
      showArabic={model.showArabic}
      showEnglish={model.showEnglish}
      resolution={resolution}
      look={mockLook(model)}
      onFit={onFit}
      className={className}
    />
  )
}

function ref(model: ModelD, at: ModelD['live']): string {
  if (!at) return 'Nothing'

  const sequence = model.lookup(at.sequenceId)
  const label = sequence.slides[at.index]?.label
  const name =
    sequence.group === 'hadith' ? 'Al-Kafi' : sequence.title.replace(/^\d+\. /, '')

  return `${name} · ${label}`
}

export function StatusRow({ model }: { model: ModelD }) {
  const single = model.monitors === 'single'

  return (
    <div className="grid h-9 shrink-0 grid-cols-2 gap-2 text-sm">
      <div className="flex min-w-0 items-center gap-2 rounded-compact border border-line bg-surface px-3">
        <span
          className={`size-2 shrink-0 rounded-full ${model.live && !model.blank ? 'bg-green' : 'bg-line'}`}
        />
        <span className="shrink-0 text-[11px] font-semibold uppercase tracking-wide text-muted">
          {single ? 'On air' : 'Monitor 2'}
        </span>
        <span
          className="min-w-0 flex-1 truncate font-semibold"
          title={model.blank ? 'Blank' : ref(model, model.live)}
        >
          {model.blank ? 'Blank' : ref(model, model.live)}
        </span>
        {model.returnTo ? (
          <button
            type="button"
            data-no-present
            className="shrink-0 rounded-compact border border-line px-2 py-0.5 text-xs"
            onClick={model.returnToPrevious}
          >
            ↩ {ref(model, model.returnTo).split(' · ')[1]}
          </button>
        ) : null}
      </div>
      <div
        className={`flex min-w-0 items-center gap-2 rounded-compact border px-3 ${
          model.pending ? 'border-saffron bg-saffron/10' : 'border-line bg-surface'
        }`}
      >
        <span className="shrink-0 text-[11px] font-semibold uppercase tracking-wide text-muted">
          {model.pending ? 'Selected · not on air' : 'Selected'}
        </span>
        <span className="min-w-0 flex-1 truncate font-semibold">
          {ref(model, model.cursor)}
        </span>
      </div>
    </div>
  )
}

export function Stage({
  model,
  resolution,
}: {
  model: ModelD
  resolution: OutputResolution
}) {
  const single = model.monitors === 'single'

  return (
    <>
      <div
        data-stage
        className={`shrink-0 overflow-hidden rounded-compact ${
          single ? 'outline-2 outline-dashed outline-saffron' : 'border border-line'
        }`}
      >
        <Output
          model={model}
          slide={single ? model.outputSlide : model.slide}
          resolution={resolution}
          onFit={single ? model.setLiveFit : model.setSelFit}
        />
      </div>
      {single ? (
        <div
          aria-hidden
          className="pointer-events-none invisible fixed -left-[9999px] top-0 w-[640px]"
        >
          <Output
            model={model}
            slide={model.slide}
            resolution={resolution}
            onFit={model.setSelFit}
          />
        </div>
      ) : null}
    </>
  )
}

export function ActionRow({ model }: { model: ModelD }) {
  const tag = model.following === 'queue' ? 'Queue' : 'Library'
  const liveRef = model.live
    ? (model.lookup(model.live.sequenceId).slides[model.live.index]?.label ?? '')
    : ''
  const selectedRef = model.slide?.label ?? ''
  const unblanks = model.blank ? ' · unblanks' : ''
  const presentLabel = !model.canPresent
    ? 'Save the set first'
    : model.pending || model.blank
      ? `Present ${selectedRef}`
      : 'On air'

  return (
    <div className="flex h-14 shrink-0 items-stretch gap-2 max-xl:grid max-xl:h-auto max-xl:grid-cols-2">
      <button
        type="button"
        disabled={!model.previous}
        title={`Steps ${tag === 'Queue' ? 'the Queue' : 'the Library'} back and goes live now`}
        className="min-w-0 flex-1 rounded-compact border border-line bg-surface px-3 text-left disabled:opacity-40 max-xl:order-1 max-xl:h-12"
        onClick={() => model.step(-1)}
      >
        <span className="flex items-baseline justify-between gap-1 text-sm font-medium">
          <span className="truncate">
            ← {model.previous?.label ?? 'Previous'}
            {unblanks}
          </span>
          <span className="shrink-0 text-[10px] uppercase tracking-wide text-muted">
            {tag}
          </span>
        </span>
        <span className="block truncate text-xs text-muted">
          {model.previous?.gist ?? 'Start'}
        </span>
      </button>
      <button
        type="button"
        aria-pressed={model.blank}
        title={
          model.blank
            ? `Brings back ${liveRef || 'the last item'}`
            : 'Blank the hall, keeps your place'
        }
        className={`w-28 shrink-0 rounded-compact border px-2 text-sm font-medium max-xl:order-3 max-xl:h-10 max-xl:w-auto ${
          model.blank ? 'border-ink bg-ink text-paper' : 'border-line bg-surface'
        }`}
        onClick={model.toggleBlank}
      >
        <span className="block">
          {model.blank ? 'Unblank' : 'Blank'} <Kbd>B</Kbd>
        </span>
        {model.blank && liveRef ? (
          <span className="block truncate text-[11px] opacity-70">shows {liveRef}</span>
        ) : null}
      </button>
      <button
        type="button"
        disabled={!model.canPresent}
        title={
          model.canPresent
            ? 'Puts the selected item on the hall'
            : 'Unsaved sets cannot go live'
        }
        className={`w-40 shrink-0 rounded-compact px-2 text-sm font-semibold max-xl:order-4 max-xl:flex max-xl:h-10 max-xl:w-auto max-xl:items-center max-xl:justify-center max-xl:gap-2 ${
          !model.canPresent
            ? 'border border-saffron bg-saffron/10 text-ink'
            : model.pending || model.blank
              ? 'bg-green text-surface'
              : 'border border-line bg-soft text-muted'
        }`}
        onClick={model.present}
      >
        <span className="block truncate">{presentLabel}</span>
        <Kbd>Enter</Kbd>
      </button>
      <button
        type="button"
        disabled={!model.next}
        title={`Steps ${tag === 'Queue' ? 'the Queue' : 'the Library'} on and goes live now`}
        className="min-w-0 flex-1 rounded-compact bg-ink px-3 text-left text-paper disabled:opacity-40 max-xl:order-2 max-xl:h-12"
        onClick={() => model.step(1)}
      >
        <span className="flex items-baseline justify-between gap-1 text-sm font-medium">
          <span className="truncate">
            {model.next?.label ?? 'Next'} →{unblanks}
          </span>
          <span className="shrink-0 text-[10px] uppercase tracking-wide opacity-70">
            {tag}
          </span>
        </span>
        <span className="block truncate text-xs opacity-70">
          {model.next?.gist ?? 'End'}
        </span>
      </button>
    </div>
  )
}

export function WarningSlot({ model }: { model: ModelD }) {
  const single = model.monitors === 'single'
  const selected = model.selFit?.belowFloor ? model.selFit : null
  const onAir = !model.blank && model.liveFit?.belowFloor ? model.liveFit : null
  const fit = selected ?? onAir

  return (
    <div className="h-11 shrink-0">
      {fit ? (
        <div
          role="alert"
          className="flex h-full items-center gap-3 rounded-compact border border-red bg-red/10 px-3 text-sm"
        >
          <strong className="shrink-0 text-red">Too small to read</strong>
          <span className="min-w-0 truncate text-muted">
            {selected ? `${model.slide?.label}: ` : 'On air: '}shrinks to {fit.arabicPx}px
            / {fit.englishPx}px.
            {selected && single ? ' Not on air yet.' : ''}
          </span>
          <span className="ml-auto flex shrink-0 gap-2">
            <button
              type="button"
              className="rounded-compact border border-line bg-surface px-2.5 py-1 font-medium"
              onClick={() => {
                model.setShowEnglish(false)
                model.setShowArabic(true)
              }}
            >
              Only Arabic
            </button>
            <button
              type="button"
              className="rounded-compact border border-line bg-surface px-2.5 py-1 font-medium"
              onClick={() => {
                model.setShowArabic(false)
                model.setShowEnglish(true)
              }}
            >
              Only English
            </button>
          </span>
        </div>
      ) : (
        <p className="px-1 text-xs text-muted">
          {single
            ? 'Dashed outline is the output. Crop OBS to it.'
            : 'Big preview is the selection. Small one is monitor 2.'}
        </p>
      )}
    </div>
  )
}

export function SelectedCard({
  model,
  resolution,
}: {
  model: ModelD
  resolution: OutputResolution
}) {
  const [editing, setEditing] = useState(false)
  const [arabic, setArabic] = useState('')
  const [english, setEnglish] = useState('')
  const slide = model.slide
  const edited = model.overrideFor(model.cursor) !== null

  function startEdit() {
    setArabic(slide?.arabic ?? '')
    setEnglish(slide?.english ?? '')
    setEditing(true)
  }

  return (
    <div className="flex min-h-0 flex-1 gap-2">
      <section
        aria-label="Selected"
        data-selected-card
        className="flex min-h-0 min-w-0 flex-1 flex-col rounded-compact border border-line bg-surface p-2"
      >
        <div className="mb-1 flex shrink-0 items-center gap-2 text-sm">
          <span className="min-w-0 flex-1 truncate font-semibold">
            {ref(model, model.cursor)}
            {edited ? (
              <span className="ml-2 text-xs font-normal text-saffron">
                edited for tonight, not the library text
              </span>
            ) : null}
          </span>
          {edited && !editing ? (
            <button
              type="button"
              data-no-present
              className="shrink-0 rounded-compact border border-line px-2 py-0.5 text-xs"
              onClick={() => model.setOverride(model.cursor, null)}
            >
              Undo changes
            </button>
          ) : null}
          {editing ? null : (
            <>
              <button
                type="button"
                data-no-present
                disabled={!model.canPresent}
                className="shrink-0 rounded-compact border border-line px-2 py-0.5 text-xs disabled:opacity-40"
                onClick={() => model.addToQueue(model.cursor)}
              >
                + Add
              </button>
              <button
                type="button"
                data-no-present
                className="shrink-0 rounded-compact border border-line px-2 py-0.5 text-xs"
                onClick={startEdit}
              >
                Edit text
              </button>
            </>
          )}
        </div>
        {editing ? (
          <div className="flex min-h-0 flex-1 flex-col gap-1 text-sm" data-no-present>
            <textarea
              aria-label="Arabic text"
              dir="rtl"
              className="min-h-0 flex-1 rounded-compact border border-line bg-paper p-1 font-arabic"
              value={arabic}
              onChange={(event) => setArabic(event.target.value)}
            />
            <textarea
              aria-label="English text"
              className="min-h-0 flex-1 rounded-compact border border-line bg-paper p-1"
              value={english}
              onChange={(event) => setEnglish(event.target.value)}
            />
            <div className="flex shrink-0 justify-end gap-1">
              <button
                type="button"
                className="rounded-compact border border-line px-2 py-0.5 text-xs"
                onClick={() => setEditing(false)}
              >
                Cancel
              </button>
              {edited ? (
                <button
                  type="button"
                  className="rounded-compact border border-line px-2 py-0.5 text-xs"
                  onClick={() => {
                    model.setOverride(model.cursor, null)
                    setEditing(false)
                  }}
                >
                  Undo changes
                </button>
              ) : null}
              <button
                type="button"
                className="rounded-compact border border-line px-2 py-0.5 text-xs"
                onClick={() => {
                  model.setOverride(model.cursor, { arabic, english })
                  setEditing(false)
                }}
              >
                Save to preview
              </button>
              <button
                type="button"
                className="rounded-compact bg-green px-2 py-0.5 text-xs font-semibold text-surface"
                onClick={() => {
                  model.showEdited(model.cursor, { arabic, english })
                  setEditing(false)
                }}
              >
                Show on air
              </button>
            </div>
          </div>
        ) : (
          <div className="min-h-0 flex-1 overflow-y-auto">
            {slide?.arabic ? (
              <p dir="rtl" className="font-arabic text-lg leading-relaxed">
                {slide.arabic}
              </p>
            ) : null}
            <p className="whitespace-pre-line text-sm text-muted">{slide?.english}</p>
          </div>
        )}
      </section>
      {model.monitors === 'dual' ? (
        <div
          className="w-44 shrink-0 self-start overflow-hidden rounded-compact border border-line"
          title="What monitor 2 shows"
        >
          <Output
            model={model}
            slide={model.outputSlide}
            resolution={resolution}
            onFit={model.setLiveFit}
          />
        </div>
      ) : null}
    </div>
  )
}
