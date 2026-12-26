import type { MouseEvent, ReactNode, Ref } from 'react'

import { RowActions } from './ui'

// Shows the match inside a long line, with the matched words highlighted.
export function Snippet({ text, query }: { text: string; query: string }) {
  const needle = query.trim()
  const at = needle ? text.toLowerCase().indexOf(needle.toLowerCase()) : -1

  if (at < 0) {
    return <>{text}</>
  }

  return (
    <>
      {text.slice(0, at)}
      <mark className="rounded-sm bg-saffron/50 text-inherit">
        {text.slice(at, at + needle.length)}
      </mark>
      {text.slice(at + needle.length)}
    </>
  )
}

export function Row({
  label,
  text,
  full,
  arabic,
  selected,
  keyboard,
  inRange,
  onAir,
  muted,
  wideLabel,
  rowRef,
  onSelect,
  onAdd,
  onPresent,
  addDisabled,
}: {
  label: string
  text: ReactNode
  // The whole text, for the tooltip and for the selected row, which expands instead of clamping.
  full?: string | undefined
  arabic?: string | undefined
  selected?: boolean | undefined
  keyboard?: boolean | undefined
  inRange?: boolean | undefined
  onAir?: boolean | undefined
  muted?: boolean | undefined
  wideLabel?: boolean | undefined
  rowRef?: Ref<HTMLLIElement> | undefined
  onSelect: (event: MouseEvent) => void
  onAdd: () => void
  onPresent?: (() => void) | undefined
  addDisabled?: boolean | undefined
}) {
  const tone = selected
    ? 'bg-ink text-paper'
    : inRange
      ? 'bg-saffron/20'
      : keyboard
        ? 'bg-soft'
        : 'hover:bg-soft'
  // Two lines at rest (three on tall screens). The selected, focused or keyboard-highlighted row shows up to three lines, and the tooltip has the rest.
  const clamp =
    selected || keyboard
      ? 'line-clamp-3'
      : 'line-clamp-2 [@media(min-height:820px)]:line-clamp-3 group-focus-within:line-clamp-3'

  return (
    <li ref={rowRef} data-list-row className="group relative">
      <button
        type="button"
        aria-current={selected ? 'true' : undefined}
        title={[full, arabic].filter(Boolean).join('\n')}
        className={`flex min-h-10 w-full items-start gap-2 rounded-compact py-1.5 pl-2 pr-[4.75rem] text-left ${tone} ${
          keyboard ? 'ring-2 ring-inset ring-ink/50' : ''
        }`}
        onClick={onSelect}
      >
        <span
          className={`${wideLabel ? 'w-[4.5rem]' : 'w-11'} mt-px shrink-0 truncate text-xs tabular-nums opacity-70`}
        >
          {label}
        </span>
        <span
          className={`min-w-0 flex-1 break-words text-[13px] leading-snug ${clamp} ${muted ? 'italic opacity-70' : ''}`}
        >
          {text}
        </span>
        {arabic ? (
          <span
            dir="rtl"
            lang="ar"
            className={`w-[5.5rem] shrink-0 break-words font-arabic text-sm leading-[1.5] ${clamp}`}
          >
            {arabic}
          </span>
        ) : null}
        {onAir ? (
          <span
            title="On air"
            className="mt-1.5 size-2 shrink-0 rounded-full bg-green ring-2 ring-surface"
          />
        ) : null}
      </button>
      <RowActions
        label={label}
        strong={selected || keyboard}
        addDisabled={addDisabled}
        presentDisabled={addDisabled}
        onPresent={onPresent}
        onAdd={onAdd}
      />
    </li>
  )
}
