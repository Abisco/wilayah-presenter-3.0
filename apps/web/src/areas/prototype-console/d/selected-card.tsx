import { useEffect, useRef, useState } from 'react'

import { MarkedText } from './marked-text'
import type { ModelD, OutputResolution } from './model'
import { Output } from './output'
import { refOf } from './ref-of'

// Local-attachment gradients draw a soft edge only while there is more text above or below.
const scrollFade = {
  background:
    'linear-gradient(var(--color-surface) 30%, transparent) top / 100% 28px no-repeat local, linear-gradient(transparent, var(--color-surface) 70%) bottom / 100% 28px no-repeat local, radial-gradient(farthest-side at 50% 0, rgb(0 0 0 / 0.22), transparent) top / 100% 8px no-repeat scroll, radial-gradient(farthest-side at 50% 100%, rgb(0 0 0 / 0.22), transparent) bottom / 100% 8px no-repeat scroll',
}

function useMoreBelow() {
  const ref = useRef<HTMLDivElement>(null)
  const [more, setMore] = useState(false)

  useEffect(() => {
    const element = ref.current

    if (!element) {
      return
    }

    const measure = () =>
      setMore(element.scrollHeight - element.scrollTop - element.clientHeight > 4)
    const observer = new ResizeObserver(measure)

    observer.observe(element)

    for (const child of element.children) observer.observe(child)

    element.addEventListener('scroll', measure)
    measure()
    return () => {
      observer.disconnect()
      element.removeEventListener('scroll', measure)
    }
  }, [])

  return { ref, more }
}

export function SelectedCard({
  model,
  resolution,
  highlighting,
  onHighlight,
}: {
  model: ModelD
  resolution: OutputResolution
  highlighting: boolean
  onHighlight: () => void
}) {
  return (
    <div className="flex min-h-0 min-w-0 flex-1 gap-3">
      <CardBody
        key={`${model.cursor.sequenceId}#${model.cursor.index}`}
        model={model}
        highlighting={highlighting}
        onHighlight={onHighlight}
      />
      {model.monitors === 'dual' ? (
        <div
          className="w-44 shrink-0 self-start overflow-hidden rounded-compact border border-line"
          title="What monitor 2 shows"
        >
          <Output
            model={model}
            slide={model.outputSlide}
            marks={model.liveMarks}
            resolution={resolution}
            onFit={model.setLiveFit}
          />
        </div>
      ) : null}
    </div>
  )
}

function CardBody({
  model,
  highlighting,
  onHighlight,
}: {
  model: ModelD
  highlighting: boolean
  onHighlight: () => void
}) {
  const { ref: arabicRef, more: arabicMore } = useMoreBelow()
  const { ref: englishRef, more: englishMore } = useMoreBelow()
  const more = arabicMore || englishMore
  const slide = model.slide
  const marks = model.selMarks

  return (
    <section
      aria-label="Selected"
      data-selected-card
      className="relative flex min-h-0 min-w-0 flex-1 flex-col gap-2 rounded-compact border border-line bg-surface p-3"
    >
      <div className="flex shrink-0 items-center gap-3 text-sm">
        <span className="min-w-0 flex-1 truncate font-semibold">
          {refOf(model, model.cursor)}
        </span>
        <button
          type="button"
          data-no-present
          disabled={!model.canPresent}
          title="Add to queue"
          aria-label={`Add ${slide?.label ?? 'selection'} to queue`}
          className="grid size-8 shrink-0 place-items-center rounded-compact border border-line text-lg leading-none hover:bg-soft disabled:opacity-40"
          onClick={() => model.addToQueue(model.cursor)}
        >
          +
        </button>
        <button
          type="button"
          data-no-present
          aria-pressed={highlighting}
          title="Colour words on the output. The library text is never changed."
          className={`h-8 shrink-0 rounded-compact border px-3 text-xs font-medium hover:bg-soft ${
            highlighting ? 'border-ink bg-ink text-paper hover:bg-ink' : 'border-line'
          }`}
          onClick={onHighlight}
        >
          Highlight{marks.length > 0 ? ` · ${marks.length}` : ''}
        </button>
      </div>
      {slide?.arabic ? (
        <div
          ref={arabicRef}
          className="max-h-[58%] min-h-[4.5rem] shrink-0 overflow-y-auto rounded-compact"
          style={scrollFade}
        >
          <p dir="rtl" className="font-arabic text-lg leading-[1.8]">
            <MarkedText
              text={slide.arabic}
              marks={marks.filter((mark) => mark.lang === 'arabic')}
            />
          </p>
        </div>
      ) : null}
      <div
        ref={englishRef}
        className="min-h-[3rem] flex-1 overflow-y-auto rounded-compact"
        style={scrollFade}
      >
        <p className="whitespace-pre-line text-sm leading-relaxed text-muted">
          <MarkedText
            text={slide?.english ?? ''}
            marks={marks.filter((mark) => mark.lang === 'english')}
          />
        </p>
      </div>
      {more ? (
        <span
          aria-hidden
          className="pointer-events-none absolute bottom-2 right-3 rounded-full bg-ink px-2.5 py-0.5 text-[11px] font-medium text-paper shadow"
        >
          ▾ more
        </span>
      ) : null}
    </section>
  )
}
