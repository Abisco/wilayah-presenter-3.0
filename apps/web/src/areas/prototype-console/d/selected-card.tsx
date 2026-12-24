import { useRef, useState, type KeyboardEvent } from 'react'

import { MarkedText } from './marked-text'
import { markPalette, snapToWords, wordIndexAt, wordsOf, type MarkLang } from './marks'
import type { ModelD, OutputResolution } from './model'
import { Output } from './output'
import { refOf } from './ref-of'

interface Selection {
  lang: MarkLang
  anchor: number
  head: number
}

// Local-attachment gradients draw a soft edge only while there is more text above or below.
const scrollFade = {
  background:
    'linear-gradient(var(--color-surface) 30%, transparent) top / 100% 28px no-repeat local, linear-gradient(transparent, var(--color-surface) 70%) bottom / 100% 28px no-repeat local, radial-gradient(farthest-side at 50% 0, rgb(0 0 0 / 0.22), transparent) top / 100% 8px no-repeat scroll, radial-gradient(farthest-side at 50% 100%, rgb(0 0 0 / 0.22), transparent) bottom / 100% 8px no-repeat scroll',
}

export function SelectedCard({
  model,
  resolution,
}: {
  model: ModelD
  resolution: OutputResolution
}) {
  return (
    <div className="flex min-h-0 flex-1 gap-3">
      <CardBody key={`${model.cursor.sequenceId}#${model.cursor.index}`} model={model} />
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

function CardBody({ model }: { model: ModelD }) {
  const [open, setOpen] = useState(false)
  const [selection, setSelection] = useState<Selection | null>(null)
  const opener = useRef<HTMLButtonElement>(null)
  const picker = useRef<HTMLDivElement>(null)
  const slide = model.slide
  const marks = model.selMarks
  const onAir =
    !model.blank &&
    model.live?.sequenceId === model.cursor.sequenceId &&
    model.live.index === model.cursor.index
  const textOf = (lang: MarkLang) =>
    (lang === 'arabic' ? slide?.arabic : slide?.english) ?? ''
  const range = selection ? charRange(selection, textOf(selection.lang)) : null

  function charRange(value: Selection, text: string) {
    const words = wordsOf(text)
    const first = words[Math.min(value.anchor, value.head)]
    const last = words[Math.max(value.anchor, value.head)]

    return first && last ? { start: first.start, end: last.end } : null
  }

  function paint(color: string | null) {
    if (selection && range) {
      model.paint(model.cursor, { lang: selection.lang, ...range }, color)
      setSelection(null)
    }
  }

  function toggle(next: boolean) {
    setOpen(next)
    setSelection(null)

    if (next) {
      window.setTimeout(() => picker.current?.focus(), 0)
    } else {
      opener.current?.focus()
    }
  }

  function onMouseUp() {
    const native = window.getSelection()

    if (
      !open ||
      !native ||
      native.isCollapsed ||
      !native.anchorNode ||
      !native.focusNode
    ) {
      return
    }

    const point = (node: Node, offset: number) => {
      const element = node instanceof Element ? node : node.parentElement
      const holder = element?.closest<HTMLElement>('[data-off]')
      const lang = element?.closest<HTMLElement>('[data-lang]')?.dataset.lang as
        | MarkLang
        | undefined

      return holder && lang
        ? { lang, at: Number(holder.dataset.off) + (node instanceof Text ? offset : 0) }
        : null
    }
    const from = point(native.anchorNode, native.anchorOffset)
    const to = point(native.focusNode, native.focusOffset)

    if (!from || !to) {
      return
    }

    const lang = from.lang
    const text = textOf(lang)
    const end = to.lang === lang ? to.at : text.length
    const snapped = snapToWords(text, Math.min(from.at, end), Math.max(from.at, end))
    const words = wordsOf(text)

    native.removeAllRanges()

    if (snapped) {
      setSelection({
        lang,
        anchor: wordIndexAt(words, snapped.start),
        head: wordIndexAt(words, snapped.end - 1),
      })
    }
  }

  function onKeyDown(event: KeyboardEvent) {
    if (event.key === 'Escape') {
      event.preventDefault()
      event.stopPropagation()
      toggle(false)
      return
    }

    const lang = selection?.lang ?? (slide?.arabic ? 'arabic' : 'english')
    const words = wordsOf(textOf(lang))
    const colour = markPalette[Number(event.key) - 1]

    if (colour) {
      event.preventDefault()
      paint(colour.value)
    } else if (['0', 'Delete', 'Backspace'].includes(event.key)) {
      event.preventDefault()
      paint(null)
    } else if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
      event.preventDefault()
      const other = lang === 'arabic' ? 'english' : 'arabic'

      if (textOf(other)) setSelection({ lang: other, anchor: 0, head: 0 })
    } else if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault()
      const forward = (event.key === 'ArrowRight') !== (lang === 'arabic')
      const head = Math.max(
        0,
        Math.min(
          words.length - 1,
          (selection ? selection.head : -1) + (forward ? 1 : -1),
        ),
      )

      setSelection({
        lang,
        head,
        anchor: event.shiftKey && selection ? selection.anchor : head,
      })
    }
  }

  const action =
    'h-8 shrink-0 rounded-compact border border-line px-3 text-xs font-medium hover:bg-soft disabled:opacity-40'

  return (
    <section
      aria-label="Selected"
      data-selected-card
      className="flex min-h-0 min-w-0 flex-1 flex-col gap-2 rounded-compact border border-line bg-surface p-3"
    >
      {open ? (
        <div
          data-no-present
          className="flex shrink-0 flex-wrap items-center gap-x-3 gap-y-2 text-sm"
          title="Drag over words, or use the arrow keys in the text, then press 1 to 4. 0 removes a colour."
        >
          <span className="min-w-[9rem] flex-1 text-xs text-muted">
            {range ? 'Pick a colour · ' : ''}This slide only ·{' '}
            {onAir ? 'live now' : 'shows when presented'}
          </span>
          <span
            role="group"
            aria-label="Highlight colour"
            className="flex shrink-0 items-center gap-1.5"
          >
            {markPalette.map((colour, index) => (
              <button
                key={colour.value}
                type="button"
                disabled={!range}
                title={`${colour.label} (key ${index + 1})`}
                aria-label={`Colour selection ${colour.label}`}
                className="size-7 rounded-full border border-line disabled:opacity-30"
                style={{ background: colour.value }}
                onClick={() => paint(colour.value)}
              />
            ))}
            <button
              type="button"
              disabled={!range}
              title="Remove colour from the selection (key 0)"
              aria-label="Remove colour from selection"
              className="size-7 rounded-full border border-line bg-surface text-sm disabled:opacity-30"
              onClick={() => paint(null)}
            >
              ✕
            </button>
          </span>
          <button
            type="button"
            disabled={marks.length === 0}
            title="Remove every highlight from this slide"
            className={action}
            onClick={() => model.paint(model.cursor, null, null)}
          >
            Clear highlights
          </button>
          <button
            ref={opener}
            type="button"
            aria-expanded
            title="Done (Esc)"
            className={`${action} border-ink bg-ink text-paper hover:bg-ink`}
            onClick={() => toggle(false)}
          >
            Done
          </button>
        </div>
      ) : (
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
            ref={opener}
            type="button"
            data-no-present
            aria-expanded={false}
            title="Colour words on the output. The library text is never changed."
            className={action}
            onClick={() => toggle(true)}
          >
            Highlight{marks.length > 0 ? ` · ${marks.length}` : ''}
          </button>
        </div>
      )}

      <div
        ref={picker}
        data-wordpicker={open ? '' : undefined}
        tabIndex={open ? 0 : undefined}
        role={open ? 'group' : undefined}
        aria-label={
          open
            ? 'Slide text. Arrow keys pick words, 1 to 4 colour them, 0 clears'
            : undefined
        }
        className={`min-h-0 flex-1 overflow-y-auto rounded-compact outline-offset-2 ${open ? 'cursor-text focus-visible:outline focus-visible:outline-2 focus-visible:outline-ink' : ''}`}
        style={scrollFade}
        onMouseUp={onMouseUp}
        onKeyDown={open ? onKeyDown : undefined}
      >
        {slide?.arabic ? (
          <p data-lang="arabic" dir="rtl" className="font-arabic text-xl leading-loose">
            <MarkedText
              text={slide.arabic}
              marks={marks.filter((mark) => mark.lang === 'arabic')}
              selection={selection?.lang === 'arabic' ? range : null}
            />
          </p>
        ) : null}
        <p
          data-lang="english"
          className="whitespace-pre-line text-sm leading-relaxed text-muted"
        >
          <MarkedText
            text={slide?.english ?? ''}
            marks={marks.filter((mark) => mark.lang === 'english')}
            selection={selection?.lang === 'english' ? range : null}
          />
        </p>
      </div>
    </section>
  )
}
