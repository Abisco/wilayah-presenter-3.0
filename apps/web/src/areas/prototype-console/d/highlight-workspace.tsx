import { useEffect, useRef, useState, type KeyboardEvent } from 'react'

import { MarkedText } from './marked-text'
import { markPalette, snapToWords, wordIndexAt, wordsOf, type MarkLang } from './marks'
import type { ModelD } from './model'

interface Selection {
  lang: MarkLang
  anchor: number
  head: number
}

const button =
  'h-8 shrink-0 rounded-compact border border-line bg-surface px-3 text-xs font-medium hover:bg-soft disabled:opacity-50'

// The roomy Highlight workspace: the verse in large text, named colours, nothing else.
export function HighlightWorkspace({
  model,
  onBack,
}: {
  model: ModelD
  onBack: () => void
}) {
  const [selection, setSelection] = useState<Selection | null>(null)
  const picker = useRef<HTMLDivElement>(null)
  const slide = model.slide
  const marks = model.selMarks
  const onAir =
    !model.blank &&
    model.live?.sequenceId === model.cursor.sequenceId &&
    model.live.index === model.cursor.index
  const textOf = (lang: MarkLang) =>
    (lang === 'arabic' ? slide?.arabic : slide?.english) ?? ''

  useEffect(() => {
    picker.current?.focus()
  }, [])

  function charRange(value: Selection) {
    const words = wordsOf(textOf(value.lang))
    const first = words[Math.min(value.anchor, value.head)]
    const last = words[Math.max(value.anchor, value.head)]

    return first && last ? { start: first.start, end: last.end } : null
  }

  const range = selection ? charRange(selection) : null
  const picked =
    selection && range ? textOf(selection.lang).slice(range.start, range.end) : ''

  function paint(color: string | null) {
    if (selection && range) {
      model.paint(model.cursor, { lang: selection.lang, ...range }, color)
      setSelection(null)
      picker.current?.focus()
    }
  }

  function onMouseUp() {
    const native = window.getSelection()

    if (!native || native.isCollapsed || !native.anchorNode || !native.focusNode) {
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

    const text = textOf(from.lang)
    const end = to.lang === from.lang ? to.at : text.length
    const snapped = snapToWords(text, Math.min(from.at, end), Math.max(from.at, end))
    const words = wordsOf(text)

    native.removeAllRanges()

    if (snapped) {
      setSelection({
        lang: from.lang,
        anchor: wordIndexAt(words, snapped.start),
        head: wordIndexAt(words, snapped.end - 1),
      })
    }
  }

  function onKeyDown(event: KeyboardEvent) {
    if (event.key === 'Escape' && selection) {
      event.preventDefault()
      event.stopPropagation()
      setSelection(null)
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

  return (
    <section
      aria-label="Highlight"
      data-no-present
      className="flex min-h-0 flex-1 flex-col rounded-panel border border-line bg-surface"
    >
      <div className="flex shrink-0 items-center gap-3 border-b border-line px-3 py-2">
        <button
          type="button"
          title="Back to Display (Esc)"
          className="h-8 shrink-0 whitespace-nowrap rounded-compact border border-line px-3 text-sm font-medium hover:bg-soft"
          onClick={onBack}
        >
          ← Back
        </button>
        <h2 className="min-w-0 truncate text-sm font-semibold">Highlight</h2>
        <span
          className={`ml-auto shrink-0 rounded-compact px-2 py-1 text-xs font-medium ${onAir ? 'bg-green/15 text-green' : 'bg-soft text-muted'}`}
          title="Highlights belong to this slide only. The library text is never changed."
        >
          {onAir ? 'On air · live' : 'Not on air'}
        </span>
      </div>

      <div className="flex min-h-0 flex-1 flex-col gap-2 p-3">
        <p className="min-h-5 shrink-0 text-sm" aria-live="polite">
          {range ? (
            <>
              <span className="text-muted">Selected: </span>
              <span className="font-medium">
                “{picked.length > 40 ? `${picked.slice(0, 40)}…` : picked}”
              </span>
            </>
          ) : (
            <span className="text-muted">Select words, then pick a colour</span>
          )}
        </p>

        <div
          role="group"
          aria-label="Highlight colour"
          className="flex shrink-0 flex-wrap gap-2"
        >
          {markPalette.map((colour, index) => (
            <button
              key={colour.value}
              type="button"
              disabled={!range}
              title={`${colour.label} (key ${index + 1})`}
              aria-label={`${colour.label} highlight`}
              className={`${button} inline-flex items-center gap-2`}
              onClick={() => paint(colour.value)}
            >
              <span
                aria-hidden
                className="size-3.5 rounded-full border border-black/20"
                style={{ background: colour.value }}
              />
              {colour.label}
            </button>
          ))}
          <button
            type="button"
            disabled={!range}
            title="Remove the colour from the selected words (key 0)"
            aria-label="Clear colour from selection"
            className={button}
            onClick={() => paint(null)}
          >
            Clear
          </button>
        </div>

        <div
          ref={picker}
          data-wordpicker=""
          tabIndex={0}
          role="group"
          aria-label="Slide text. Arrow keys pick words, 1 to 4 colour them, 0 clears"
          className="flex min-h-0 flex-1 cursor-text flex-col gap-2 overflow-hidden rounded-compact border border-line bg-paper p-3 outline-offset-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-ink"
          onMouseUp={onMouseUp}
          onKeyDown={onKeyDown}
        >
          {slide?.arabic ? (
            <div className="max-h-[60%] min-h-[6rem] shrink-0 overflow-y-auto">
              <p
                data-lang="arabic"
                dir="rtl"
                className="font-arabic text-2xl leading-[1.9]"
              >
                <MarkedText
                  text={slide.arabic}
                  marks={marks.filter((mark) => mark.lang === 'arabic')}
                  selection={selection?.lang === 'arabic' ? range : null}
                />
              </p>
            </div>
          ) : null}
          <div className="min-h-[4.5rem] flex-1 overflow-y-auto border-t border-line pt-2">
            <p
              data-lang="english"
              className="whitespace-pre-line text-base leading-relaxed"
            >
              <MarkedText
                text={slide?.english ?? ''}
                marks={marks.filter((mark) => mark.lang === 'english')}
                selection={selection?.lang === 'english' ? range : null}
              />
            </p>
          </div>
        </div>
      </div>

      <div className="flex shrink-0 items-center justify-between gap-3 border-t border-line px-3 py-2">
        <button
          type="button"
          disabled={marks.length === 0}
          className={button}
          onClick={() => model.paint(model.cursor, null, null)}
        >
          Clear all highlights
        </button>
        <button
          type="button"
          className="h-8 rounded-compact bg-ink px-5 text-sm font-semibold text-paper"
          onClick={onBack}
        >
          Done
        </button>
      </div>
    </section>
  )
}
