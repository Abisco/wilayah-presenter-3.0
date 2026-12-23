import type { ReactNode, Ref } from 'react'

import { AddButton } from './ui'

export function Row({
  label,
  text,
  active,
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
  active?: boolean | undefined
  onAir?: boolean | undefined
  muted?: boolean | undefined
  wideLabel?: boolean | undefined
  rowRef?: Ref<HTMLLIElement> | undefined
  onSelect: () => void
  onAdd: () => void
  addDisabled?: boolean | undefined
}) {
  return (
    <li ref={rowRef} data-list-row className="group relative">
      <button
        type="button"
        className={`flex h-8 w-full items-center gap-2 rounded-compact px-2 text-left ${
          active ? 'bg-ink text-paper' : 'hover:bg-soft'
        }`}
        onClick={onSelect}
      >
        <span
          className={`${wideLabel ? 'w-20' : 'w-12'} shrink-0 truncate text-xs tabular-nums opacity-70`}
        >
          {label}
        </span>
        <span className={`min-w-0 flex-1 truncate ${muted ? 'italic opacity-70' : ''}`}>
          {text}
        </span>
        {onAir ? (
          <span
            title="On air"
            className="size-2 shrink-0 rounded-full bg-green ring-2 ring-surface"
          />
        ) : null}
      </button>
      <AddButton label={label} visible={active} disabled={addDisabled} onAdd={onAdd} />
    </li>
  )
}
