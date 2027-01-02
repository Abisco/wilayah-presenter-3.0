import type { MouseEvent, ReactNode, Ref } from 'react'

import { useTextPreview, type PreviewSource } from './text-preview-store'
import { rowTone } from './row-tone'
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
  source,
  selected,
  keyboard,
  inRange,
  onAir,
  muted,
  wideLabel,
  stacked,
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
  // Hadith: the reference is the first text line instead of a column on the left.
  stacked?: boolean | undefined
  rowRef?: Ref<HTMLLIElement> | undefined
  onSelect: (event: MouseEvent) => void
  onAdd: () => void
  onPresent?: (() => void) | undefined
  addDisabled?: boolean | undefined
}) {
  const bind = useTextPreview()
  const tone = rowTone(
    Boolean(selected),
    Boolean(onAir),
    inRange ? 'bg-saffron/20' : keyboard ? 'bg-soft' : 'hover:bg-soft',
  )
  // Every row is exactly 44px, its 1px divider included (the li's bottom border, hidden next to the selected row):
  // one line of Arabic and one of English, cut with an ellipsis (an Arabic line ends on its left, so the start of
  // the verse stays visible). A hadith row has no Arabic, so its first line is the reference ("Ch 1 · H3").
  return (
    <li
      ref={rowRef}
      data-list-row
      data-active={selected || keyboard ? 'true' : undefined}
      className="group relative h-11 border-b border-line/70 data-[active=true]:border-transparent [&:has(+[data-active=true])]:border-transparent"
    >
      <button
        type="button"
        aria-current={selected ? 'true' : undefined}
        {...(source
          ? bind(`row:${source.cursor.sequenceId}:${source.cursor.index}`, source)
          : { title: [full, arabic].filter(Boolean).join('\n') })}
        className={`flex h-full w-full items-center gap-2 rounded-compact pl-3 pr-[4.75rem] text-left ${tone} ${
          keyboard ? 'ring-2 ring-inset ring-ink/50' : ''
        }`}
        onClick={onSelect}
      >
        {stacked ? null : (
          <span
            className={`${wideLabel ? 'w-14' : 'w-11'} shrink-0 truncate text-xs tabular-nums opacity-70`}
          >
            {label}
          </span>
        )}
        <span className="flex min-w-0 flex-1 flex-col">
          {stacked ? (
            <span className="truncate text-xs tabular-nums leading-[1.35] opacity-70">
              {label}
            </span>
          ) : null}
          {arabic ? (
            <span
              dir="rtl"
              lang="ar"
              className="truncate text-right font-arabic text-sm leading-[1.5]"
            >
              {arabic}
            </span>
          ) : null}
          <span
            className={`truncate text-left text-[13px] leading-[1.35] ${muted ? 'italic opacity-70' : ''}`}
          >
            {text}
          </span>
        </span>
        {onAir ? (
          <span
            title="On air"
            className="size-2.5 shrink-0 rounded-full bg-green ring-2 ring-surface"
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
