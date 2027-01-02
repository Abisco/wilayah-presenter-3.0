import { useEffect, useRef, useState, type KeyboardEvent } from 'react'

import { FormatPopover } from './format-popover'
import { MarkedText } from './marked-text'
import { markPalette, styleOver, type MarkLang, type StyleKey } from './marks'
import type { ModelD, OutputResolution } from './model'
import { Output } from './output'
import { refOf } from './ref-of'
import { useWordSelection } from './use-word-selection'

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
}: {
  model: ModelD
  resolution: OutputResolution
}) {
  return (
    <div className="flex min-h-0 min-w-0 flex-1 gap-3">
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

const noStyle = { bold: false, underline: false, italic: false, color: '' }

function CardBody({ model }: { model: ModelD }) {
  const { ref: arabicRef, more: arabicMore } = useMoreBelow()
  const { ref: englishRef, more: englishMore } = useMoreBelow()
  const picker = useRef<HTMLDivElement>(null)
  const more = arabicMore || englishMore
  const slide = model.slide
  const marks = model.selMarks
  const textOf = (lang: MarkLang) =>
    (lang === 'arabic' ? slide?.arabic : slide?.english) ?? ''
  const { selection, range, clear, fromMouse, fromKey } = useWordSelection(textOf)
  const current = range ? styleOver(marks, range) : noStyle

  useEffect(() => {
    if (!selection) {
      return
    }

    // Click-away dismisses; clicks inside the text or the popover are handled there.
    function away(event: MouseEvent) {
      const target = event.target as HTMLElement | null

      if (!target?.closest('[data-card-text], [data-format-popover]')) clear()
    }

    document.addEventListener('mousedown', away)
    return () => document.removeEventListener('mousedown', away)
  }, [selection, clear])

  function format(patch: Parameters<ModelD['format']>[2]) {
    if (range) model.format(model.cursor, range, patch)
  }

  function toggle(key: StyleKey) {
    if (key === 'italic' && range?.lang === 'arabic') return

    format({ [key]: !current[key] })
  }

  function setColour(value: string | null) {
    format({ color: value === null || current.color === value ? null : value })
  }

  function clearStyles() {
    format({ color: null, bold: false, underline: false, italic: false })
  }

  function onKeyDown(event: KeyboardEvent) {
    const key = event.key.toLowerCase()
    const mod = event.metaKey || event.ctrlKey
    const colour = markPalette[Number(event.key) - 1]
    let handled = true

    if (event.key === 'Escape' && selection) clear()
    else if (mod && !event.altKey && range && ['b', 'u', 'i'].includes(key)) {
      toggle(key === 'b' ? 'bold' : key === 'u' ? 'underline' : 'italic')
    } else if (!mod && range && colour) setColour(colour.value)
    else if (!mod && range && ['0', 'delete', 'backspace'].includes(key)) clearStyles()
    else handled = !mod && fromKey(event, Boolean(slide?.arabic))

    if (handled) {
      event.preventDefault()
      event.stopPropagation()
    }
  }

  return (
    <section
      aria-label="Selected"
      data-selected-card
      className="relative flex min-h-0 min-w-0 flex-1 flex-col gap-1.5 rounded-compact border border-line bg-surface p-2.5"
    >
      <div className="flex min-h-9 shrink-0 flex-wrap items-center gap-x-2 gap-y-1 pr-9 text-sm">
        <span className="max-w-full shrink-0 font-semibold">
          {refOf(model, model.cursor)}
        </span>
        <span aria-hidden className="min-w-0 flex-1" />
        {selection && range ? (
          <FormatPopover
            lang={range.lang}
            active={current}
            colour={current.color}
            onToggle={toggle}
            onColour={setColour}
            onClear={clearStyles}
            onUndo={model.undoKey ? model.undoMarks : undefined}
            onClose={() => {
              clear()
              picker.current?.focus()
            }}
          />
        ) : marks.length > 0 || model.undoKey ? (
          <span className="flex shrink-0 items-center gap-1 text-xs text-muted">
            {marks.length > 0 ? (
              <>
                <span title="Formatting on this slide">
                  {marks.length} {marks.length === 1 ? 'mark' : 'marks'}
                </span>
                <button
                  type="button"
                  data-no-present
                  title="Remove all formatting from this slide. The library text is never changed."
                  className="h-7 rounded-compact border border-line bg-surface px-2 font-medium text-ink hover:bg-soft"
                  onClick={() => model.format(model.cursor, null, {})}
                >
                  Clear all
                </button>
              </>
            ) : null}
            {model.undoKey ? (
              <button
                type="button"
                data-no-present
                title="Undo the last formatting change, even if that slide is on air (Ctrl or Cmd+Z)"
                className="h-7 rounded-compact border border-line bg-surface px-2 font-medium text-ink hover:bg-soft"
                onClick={model.undoMarks}
              >
                Undo
              </button>
            ) : null}
          </span>
        ) : null}
        <button
          type="button"
          data-no-present
          disabled={!model.canPresent}
          title="Add to queue"
          aria-label={`Add ${slide?.label ?? 'selection'} to queue`}
          className="absolute right-2.5 top-[0.875rem] grid size-7 place-items-center rounded-compact border border-line text-lg leading-none hover:bg-soft disabled:opacity-40"
          onClick={() => model.addToQueue(model.cursor)}
        >
          +
        </button>
      </div>
      <div
        ref={picker}
        data-card-text
        data-wordpicker=""
        tabIndex={0}
        role="group"
        aria-label="Slide text. Drag to select words, or use Shift plus the arrow keys. A formatting bar then opens in the card header."
        className="flex min-h-0 flex-1 cursor-text flex-col gap-1 rounded-compact outline-offset-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-ink"
        onMouseDown={() => clear()}
        onMouseUp={fromMouse}
        onKeyDown={onKeyDown}
      >
        {slide?.arabic ? (
          <div
            ref={arabicRef}
            className="max-h-[max(4rem,45%)] min-h-[3rem] shrink-0 overflow-y-auto rounded-compact"
            style={scrollFade}
          >
            <p dir="rtl" data-lang="arabic" className="font-arabic text-lg leading-[1.7]">
              <MarkedText
                text={slide.arabic}
                marks={marks.filter((mark) => mark.lang === 'arabic')}
                selection={selection?.lang === 'arabic' ? range : null}
              />
            </p>
          </div>
        ) : null}
        <div
          ref={englishRef}
          className="min-h-[3rem] flex-1 overflow-y-auto rounded-compact"
          style={scrollFade}
        >
          <p
            data-lang="english"
            className="whitespace-pre-line text-[13px] leading-[1.45] text-muted"
          >
            <MarkedText
              text={slide?.english ?? ''}
              marks={marks.filter((mark) => mark.lang === 'english')}
              selection={selection?.lang === 'english' ? range : null}
            />
          </p>
        </div>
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
