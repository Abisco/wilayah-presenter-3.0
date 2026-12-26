import type { MouseEvent, ReactNode, Ref } from 'react'

import { AddButton } from './ui'

// Shows the match inside a long line, with the matched words highlighted.
export function Snippet({ text, query }: { text: string; query: string }) {
  const needle = query.trim()
  const at = needle ? text.toLowerCase().indexOf(needle.toLowerCase()) : -1

  if (at < 0) {
    return <>{text}</>
  }

  const from = Math.max(0, at - 6)

  return (
    <>
      {from > 0 ? '…' : ''}
      {text.slice(from, at)}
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
  arabic,
  narrowArabic,
  selected,
  keyboard,
  inRange,
  onAir,
  muted,
  wideLabel,
  rowRef,
  onSelect,
  onAdd,
  addDisabled,
}: {
  label: string
  text: ReactNode
  arabic?: string | undefined
  narrowArabic?: boolean | undefined
  selected?: boolean | undefined
  keyboard?: boolean | undefined
  inRange?: boolean | undefined
  onAir?: boolean | undefined
  muted?: boolean | undefined
  wideLabel?: boolean | undefined
  rowRef?: Ref<HTMLLIElement> | undefined
  onSelect: (event: MouseEvent) => void
  onAdd: () => void
  addDisabled?: boolean | undefined
}) {
  const tone = selected
    ? 'bg-ink text-paper'
    : inRange
      ? 'bg-saffron/20'
      : keyboard
        ? 'bg-soft'
        : 'hover:bg-soft'

  return (
    <li ref={rowRef} data-list-row className="group relative">
      <button
        type="button"
        aria-current={selected ? 'true' : undefined}
        className={`flex h-8 w-full items-center gap-2 rounded-compact pl-2 pr-9 text-left ${tone} ${
          keyboard ? 'ring-2 ring-inset ring-ink/50' : ''
        }`}
        onClick={onSelect}
      >
        <span
          className={`${wideLabel ? 'w-[4.5rem]' : 'w-11'} shrink-0 truncate text-xs tabular-nums opacity-70`}
        >
          {label}
        </span>
        <span className={`min-w-0 flex-1 truncate ${muted ? 'italic opacity-70' : ''}`}>
          {text}
        </span>
        {arabic ? (
          <span
            dir="rtl"
            lang="ar"
            className={`${narrowArabic ? 'w-16' : 'w-[6.25rem]'} shrink-0 truncate font-arabic text-[15px] leading-none`}
          >
            {arabic}
          </span>
        ) : null}
        {onAir ? (
          <span
            title="On air"
            className="size-2 shrink-0 rounded-full bg-green ring-2 ring-surface"
          />
        ) : null}
      </button>
      <AddButton
        label={label}
        strong={selected || keyboard}
        disabled={addDisabled}
        onAdd={onAdd}
      />
    </li>
  )
}
