import type { KeyboardEvent } from 'react'

import { markPalette, type MarkLang, type StyleKey } from './marks'

const tool =
  'grid size-7 max-[1100px]:size-6 shrink-0 place-items-center rounded-compact border text-sm leading-none disabled:opacity-40'
const idle = 'border-line bg-surface hover:bg-soft'
const pressed = 'border-ink bg-ink text-paper'

// The formatting controls, in the Selected card's header row. The row is always 36px tall and the bar takes the place
// of the "Formatting" summary, so it never covers the text and never moves it.
export function FormatPopover({
  lang,
  active,
  colour,
  onToggle,
  onColour,
  onClear,
  onUndo,
  onClose,
}: {
  lang: MarkLang
  active: Record<StyleKey, boolean>
  colour: string
  onToggle: (key: StyleKey) => void
  onColour: (value: string) => void
  onClear: () => void
  onUndo: (() => void) | undefined
  onClose: () => void
}) {
  function onKeyDown(event: KeyboardEvent) {
    if (event.key === 'Escape') {
      event.preventDefault()
      event.stopPropagation()
      onClose()
    }
  }

  return (
    <div
      role="toolbar"
      aria-label="Format the selected words"
      data-no-present
      data-format-popover
      className="flex max-w-full shrink-0 flex-wrap items-center gap-1 rounded-compact bg-soft px-1 py-0.5"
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
        className={`h-7 max-[1100px]:h-6 shrink-0 rounded-compact border px-2 text-xs font-medium ${idle}`}
        onClick={onClear}
      >
        Clear
      </button>
      {onUndo ? (
        <button
          type="button"
          aria-label="Undo the last formatting change"
          title="Undo the last formatting change (Ctrl or Cmd+Z)"
          className={`h-7 max-[1100px]:h-6 shrink-0 rounded-compact border px-2 text-xs font-medium ${idle}`}
          onClick={onUndo}
        >
          Undo
        </button>
      ) : null}
    </div>
  )
}
