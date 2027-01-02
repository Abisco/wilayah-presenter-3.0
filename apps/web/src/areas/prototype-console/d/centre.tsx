import { sameCursor } from './corpus'
import type { ModelD, OutputResolution } from './model'
import { Output } from './output'
import { refOf } from './ref-of'
import { useTextPreview } from './text-preview-store'
import { Kbd } from './ui'

export function StatusRow({ model }: { model: ModelD }) {
  const bind = useTextPreview()
  const single = model.monitors === 'single'

  return (
    <div data-preview-avoid className="grid h-8 shrink-0 grid-cols-2 gap-3 text-sm">
      <div className="flex min-w-0 items-center gap-2 rounded-compact border border-line bg-surface px-3 max-[1100px]:gap-1.5 max-[1100px]:px-1.5">
        <span
          className={`size-2 shrink-0 rounded-full ${model.live && !model.blank ? 'bg-green' : 'bg-line'}`}
        />
        <span className="shrink-0 text-[11px] font-semibold uppercase tracking-wide text-muted max-[1100px]:sr-only">
          {single ? 'On air' : 'Monitor 2'}
        </span>
        <span
          className="min-w-0 flex-1 truncate font-semibold max-[1100px]:text-[12px]"
          {...(model.live && !model.blank
            ? bind('strip:live', { cursor: model.live })
            : { title: 'Blank' })}
        >
          {model.blank ? 'Blank' : refOf(model, model.live)}
        </span>
        {model.liveMarks.length > 0 && !model.blank ? (
          <span
            aria-label="marked"
            className="shrink-0 rounded-compact bg-green/15 px-2 py-0.5 text-xs font-medium text-green max-[1439px]:px-1"
            title="Marked: this slide's formatting is on the hall now"
          >
            ✓<span className="max-[1439px]:sr-only"> marked</span>
          </span>
        ) : null}
        {model.returnTo ? (
          <button
            type="button"
            data-no-present
            title="Put the item you were on back on air. The Queue run keeps its place."
            aria-label={`Back to ${refOf(model, model.returnTo)}`}
            className="h-7 shrink-0 whitespace-nowrap rounded-compact border border-line px-1.5 text-xs hover:bg-soft max-[1439px]:px-1"
            onClick={model.returnToPrevious}
          >
            ↩<span className="max-[1439px]:sr-only"> Back to</span>
            <span className="max-[1100px]:sr-only">
              {' '}
              {refOf(model, model.returnTo).split(' · ')[1]}
            </span>
          </button>
        ) : null}
      </div>
      <div
        className={`flex min-w-0 items-center gap-2 rounded-compact border px-3 max-[1100px]:gap-1.5 max-[1100px]:px-1.5 ${
          model.pending ? 'border-saffron bg-saffron/10' : 'border-line bg-surface'
        }`}
      >
        <span
          title={model.pending ? 'Selected, not on air yet' : undefined}
          className="shrink-0 text-[11px] font-semibold uppercase tracking-wide text-muted max-[1100px]:text-[10px]"
        >
          Selected
          {model.pending ? (
            <span className="max-[1360px]:hidden"> · not on air</span>
          ) : null}
        </span>
        <span
          className="min-w-0 flex-1 truncate font-semibold max-[1100px]:text-[12px]"
          {...bind('strip:selected', { cursor: model.cursor })}
        >
          {refOf(model, model.cursor)}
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
        data-preview-avoid
        className={`shrink-0 overflow-hidden rounded-compact ${
          single ? 'outline-2 outline-dashed outline-saffron' : 'border border-line'
        }`}
      >
        <Output
          model={model}
          slide={single ? model.outputSlide : model.slide}
          marks={single ? model.liveMarks : model.selMarks}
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
            marks={model.selMarks}
            resolution={resolution}
            onFit={model.setSelFit}
          />
        </div>
      ) : null}
    </>
  )
}

export function ActionRow({ model }: { model: ModelD }) {
  const bind = useTextPreview()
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
    <div
      data-preview-avoid
      className="flex h-14 shrink-0 items-stretch gap-3 max-xl:grid max-xl:h-auto max-xl:grid-cols-2 max-xl:gap-2"
    >
      <button
        type="button"
        disabled={!model.previous}
        {...(model.previousTarget
          ? bind('transport:previous', { cursor: model.previousTarget })
          : {})}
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
        {...(model.nextTarget
          ? bind('transport:next', { cursor: model.nextTarget })
          : {})}
        className="min-w-0 flex-1 rounded-compact border border-line bg-surface px-3 text-left disabled:opacity-40 max-xl:order-2 max-xl:h-12"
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
  const notOnAir = selected && single && !sameCursor(model.cursor, model.live)

  return (
    <div className="h-8 shrink-0">
      {fit ? (
        <div
          role="alert"
          className="flex h-full items-center gap-2 rounded-compact border border-red bg-red/10 px-2 text-xs"
        >
          <span className="line-clamp-2 min-w-0 flex-1 leading-tight">
            <strong className="text-red">Too small to read</strong>{' '}
            <span className="text-muted">
              (shrinks to {fit.arabicPx}px / {fit.englishPx}px).
              {notOnAir ? ' Not on air yet.' : ''}
            </span>
          </span>
          <span className="flex shrink-0 gap-2">
            {model.layout !== 'full' ? (
              <button
                type="button"
                title="Use the Full layout, which has more room"
                className="h-7 rounded-compact border border-line bg-surface px-2 font-medium hover:bg-soft"
                onClick={() => model.setLayout('full')}
              >
                Full
              </button>
            ) : null}
            <button
              type="button"
              className="h-7 rounded-compact border border-line bg-surface px-2 font-medium hover:bg-soft"
              onClick={() => {
                model.setShowEnglish(false)
                model.setShowArabic(true)
              }}
            >
              Arabic only
            </button>
            <button
              type="button"
              className="h-7 rounded-compact border border-line bg-surface px-2 font-medium hover:bg-soft"
              onClick={() => {
                model.setShowArabic(false)
                model.setShowEnglish(true)
              }}
            >
              English only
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
