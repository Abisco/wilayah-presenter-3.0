import { useLayoutEffect, useRef, useState, type KeyboardEvent } from 'react'

import { markPalette, type MarkLang, type StyleKey } from './marks'

const tool =
  'grid size-7 shrink-0 place-items-center rounded-compact border text-sm leading-none disabled:opacity-40'
const idle = 'border-line bg-surface hover:bg-soft'
const pressed = 'border-ink bg-ink text-paper'

interface Position {
  left: number
  top: number
  hidden: boolean
}

// A small anchored bar just above (or, when there is no room, below) the selected words. It is position: fixed, so
// showing it never moves anything, and it follows scrolling and resizing.
export function FormatPopover({
  lang,
  active,
  colour,
  onToggle,
  onColour,
  onClear,
  onClose,
}: {
  lang: MarkLang
  active: Record<StyleKey, boolean>
  colour: string
  onToggle: (key: StyleKey) => void
  onColour: (value: string) => void
  onClear: () => void
  onClose: () => void
}) {
  const bar = useRef<HTMLDivElement>(null)
  const [position, setPosition] = useState<Position>({ left: 0, top: 0, hidden: true })

  useLayoutEffect(() => {
    // Only commits a new position when it really moved, so measuring after every render cannot loop.
    function move(next: Position) {
      setPosition((current) =>
        current.left === next.left &&
        current.top === next.top &&
        current.hidden === next.hidden
          ? current
          : next,
      )
    }

    function place() {
      const element = bar.current
      const spans = [
        ...document.querySelectorAll<HTMLElement>('[data-card-text] [data-selected]'),
      ]

      if (!element || spans.length === 0) {
        move({ left: 0, top: 0, hidden: true })
        return
      }

      const rects = spans.flatMap((span) => [...span.getClientRects()])
      const box = {
        left: Math.min(...rects.map((rect) => rect.left)),
        right: Math.max(...rects.map((rect) => rect.right)),
        top: Math.min(...rects.map((rect) => rect.top)),
        bottom: Math.max(...rects.map((rect) => rect.bottom)),
      }
      const view = document.querySelector('[data-card-text]')?.getBoundingClientRect()
      const width = element.offsetWidth
      const height = element.offsetHeight
      const gap = 8
      const above = box.top - height - gap
      const below = box.bottom + gap
      const top = above >= 8 ? above : below
      const left = Math.max(
        8,
        Math.min(window.innerWidth - width - 8, (box.left + box.right) / 2 - width / 2),
      )

      move({
        left,
        top,
        hidden: Boolean(view && (box.bottom < view.top || box.top > view.bottom)),
      })
    }

    place()
    window.addEventListener('resize', place)
    window.addEventListener('scroll', place, true)
    return () => {
      window.removeEventListener('resize', place)
      window.removeEventListener('scroll', place, true)
    }
  })

  function onKeyDown(event: KeyboardEvent) {
    if (event.key === 'Escape') {
      event.preventDefault()
      event.stopPropagation()
      onClose()
    }
  }

  return (
    <div
      ref={bar}
      role="toolbar"
      aria-label="Format the selected words"
      data-no-present
      data-format-popover
      className="fixed z-30 flex items-center gap-1.5 rounded-compact border border-line bg-surface p-1.5 shadow-lg"
      style={{
        left: position.left,
        top: position.top,
        visibility: position.hidden ? 'hidden' : 'visible',
      }}
      onKeyDown={onKeyDown}
    >
      {(
        [
          ['bold', 'B', 'Bold (Ctrl or Cmd+B)', 'font-bold'],
          ['underline', 'U', 'Underline (Ctrl or Cmd+U)', 'underline'],
          ['italic', 'I', 'Italic (Ctrl or Cmd+I)', 'italic'],
        ] as const
      ).map(([key, glyph, title, look]) => {
        const blocked = key === 'italic' && lang === 'arabic'

        return (
          <button
            key={key}
            type="button"
            disabled={blocked}
            aria-pressed={active[key]}
            aria-label={blocked ? 'Italic (not used for Arabic)' : title}
            title={blocked ? 'Not used for Arabic' : title}
            className={`${tool} ${look} ${active[key] ? pressed : idle}`}
            onClick={() => onToggle(key)}
          >
            {glyph}
          </button>
        )
      })}
      <span aria-hidden className="mx-0.5 h-5 w-px bg-line" />
      {markPalette.map((entry, index) => (
        <button
          key={entry.value}
          type="button"
          aria-pressed={colour === entry.value}
          aria-label={`${entry.label} highlight`}
          title={`${entry.label} (key ${index + 1})`}
          className={`${tool} ${colour === entry.value ? 'border-ink ring-2 ring-ink' : 'border-line hover:border-ink'}`}
          onClick={() => onColour(entry.value)}
        >
          <span
            aria-hidden
            className="size-4 rounded-full border border-black/20"
            style={{ background: entry.value }}
          />
        </button>
      ))}
      <span aria-hidden className="mx-0.5 h-5 w-px bg-line" />
      <button
        type="button"
        aria-label="Clear formatting from the selected words"
        title="Clear formatting (key 0)"
        className={`h-7 shrink-0 rounded-compact border px-2 text-xs font-medium ${idle}`}
        onClick={onClear}
      >
        Clear
      </button>
    </div>
  )
}
