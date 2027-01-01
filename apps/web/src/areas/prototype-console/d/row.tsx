import type { MouseEvent, ReactNode, Ref } from 'react'

import { useTextPreview, type PreviewSource } from './text-preview-store'
import { RowActions, softSelected } from './ui'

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
  source,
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
  // Where the row's text comes from; the hover preview reads the whole item from it.
  source?: PreviewSource | undefined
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
  const bind = useTextPreview()
  const tone = selected
    ? softSelected
    : inRange
      ? 'bg-saffron/20'
      : keyboard
        ? 'bg-soft'
        : 'hover:bg-soft'
  // Arabic sits on top, English below, both at the full width of the text column. At rest: Arabic 2 lines (1 on
  // windows under 820px tall, and the selected row shows 2 there, so 8 rows still fit) and English 2. The selected, focused or keyboard row shows 3 of each.
  const more = selected || keyboard
  const arabicClamp = more
    ? 'line-clamp-3 [@media(max-height:819px)]:line-clamp-2'
    : 'line-clamp-2 [@media(max-height:819px)]:line-clamp-1 group-focus-within:line-clamp-3'
  const englishClamp = more
    ? 'line-clamp-3'
    : 'line-clamp-2 group-focus-within:line-clamp-3'

  return (
    <li ref={rowRef} data-list-row className="group relative">
      <button
        type="button"
        aria-current={selected ? 'true' : undefined}
        {...(source
          ? bind(`row:${source.cursor.sequenceId}:${source.cursor.index}`, source)
          : { title: [full, arabic].filter(Boolean).join('\n') })}
        className={`flex min-h-10 w-full items-start gap-2 rounded-compact py-[3px] pl-3 [@media(max-height:819px)]:py-0.5 pr-[4.75rem] text-left ${tone} ${
          keyboard ? 'ring-2 ring-inset ring-ink/50' : ''
        }`}
        onClick={onSelect}
      >
        <span
          className={`${wideLabel ? 'w-14' : 'w-11'} mt-0.5 shrink-0 truncate text-xs tabular-nums opacity-70`}
        >
          {label}
        </span>
        <span className="flex min-w-0 flex-1 flex-col">
          {arabic ? (
            <span
              dir="rtl"
              lang="ar"
              className={`break-words text-right font-arabic text-sm leading-[1.45] ${arabicClamp}`}
            >
              {arabic}
            </span>
          ) : null}
          <span
            className={`break-words text-left text-[13px] leading-[1.3] ${englishClamp} ${muted ? 'italic opacity-70' : ''}`}
          >
            {text}
          </span>
        </span>
        {onAir ? (
          <span
            title="On air"
            className="mt-1.5 size-2.5 shrink-0 rounded-full bg-green ring-2 ring-surface"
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
