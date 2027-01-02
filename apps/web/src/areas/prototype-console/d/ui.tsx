import { useEffect, type ReactNode } from 'react'

export { Kbd } from '../shared-bits'

export function Panel({
  title,
  actions,
  className = '',
  children,
}: {
  title: string
  actions?: ReactNode | undefined
  className?: string | undefined
  children: ReactNode
}) {
  return (
    <section
      className={`flex flex-col rounded-panel border border-line bg-surface p-3 ${className}`}
    >
      <div className="mb-3 flex h-8 shrink-0 items-center justify-between gap-2">
        <h2 className="min-w-0 truncate whitespace-nowrap text-sm font-semibold">
          {title}
        </h2>
        {actions}
      </div>
      {children}
    </section>
  )
}

export function Modal({
  title,
  onClose,
  wide,
  children,
}: {
  title: string
  onClose: () => void
  wide?: boolean | undefined
  children: ReactNode
}) {
  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        onClose()
      }
    }

    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      data-no-present
      className="fixed inset-0 z-40 grid place-items-center bg-black/40 p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) {
          onClose()
        }
      }}
    >
      <div
        className={`flex max-h-[90vh] w-full flex-col rounded-panel border border-line bg-surface shadow-xl ${
          wide ? 'max-w-3xl' : 'max-w-md'
        }`}
      >
        <div className="flex shrink-0 items-center justify-between border-b border-line px-4 py-2">
          <h2 className="min-w-0 truncate whitespace-nowrap text-sm font-semibold">
            {title}
          </h2>
          <button
            type="button"
            className="rounded-compact px-2 py-1 text-sm text-muted hover:bg-soft"
            onClick={onClose}
          >
            Close
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto p-4">{children}</div>
      </div>
    </div>
  )
}

// Selected (and not on air): a soft blue-grey tint, a 4px bar and a 1px edge, with normal dark text. Green is kept for
// on air alone (the dot, the On air strip). Light theme: text 14.8:1 on the tint, 70% labels 6.2:1, bar 5.6:1 and edge
// against the panel; the dark theme uses a lighter slate (text 11.0:1, bar 7.7:1).
export const softSelected =
  'bg-slate/15 text-ink shadow-[inset_4px_0_0_var(--color-slate)] ring-1 ring-inset ring-slate/70'

const rowButton =
  'grid size-7 shrink-0 place-items-center rounded-compact border leading-none disabled:opacity-30'

// Row actions: Present now (play) and Add to queue (+), 8px apart. Play is quiet until the row is hovered, focused
// or selected; both stay tabbable.
export function RowActions({
  label,
  strong,
  presentDisabled,
  addDisabled,
  onPresent,
  onAdd,
}: {
  label: string
  strong?: boolean | undefined
  presentDisabled?: boolean | undefined
  addDisabled?: boolean | undefined
  onPresent?: (() => void) | undefined
  onAdd: () => void
}) {
  const tone = strong
    ? 'border-ink bg-surface text-ink'
    : 'border-muted/60 bg-surface text-muted'
  const hover =
    'hover:border-ink hover:bg-ink hover:text-paper focus-visible:border-ink focus-visible:bg-ink focus-visible:text-paper'

  return (
    <div className="absolute right-1 top-1/2 flex -translate-y-1/2 items-center gap-2">
      {onPresent ? (
        <button
          type="button"
          data-no-present
          data-present-now
          aria-label={`Present ${label} now`}
          title={presentDisabled ? 'Save the set first' : 'Present now'}
          disabled={presentDisabled}
          className={`${rowButton} ${tone} ${hover} ${
            strong
              ? ''
              : 'opacity-0 group-focus-within:opacity-100 group-hover:opacity-100'
          }`}
          onClick={onPresent}
        >
          <svg aria-hidden viewBox="0 0 12 12" className="size-3 fill-current">
            <path d="M2.5 1.2v9.6a.5.5 0 0 0 .76.43l8-4.8a.5.5 0 0 0 0-.86l-8-4.8a.5.5 0 0 0-.76.43Z" />
          </svg>
        </button>
      ) : null}
      <button
        type="button"
        data-no-present
        aria-label={`Add ${label} to queue`}
        title="Add to queue"
        disabled={addDisabled}
        className={`${rowButton} ${tone} ${hover} text-lg`}
        onClick={onAdd}
      >
        +
      </button>
    </div>
  )
}

export function ScopeAdd({
  label,
  title,
  disabled,
  onClick,
}: {
  label: string
  title: string
  disabled?: boolean | undefined
  onClick: () => void
}) {
  return (
    <button
      type="button"
      data-no-present
      title={title}
      disabled={disabled}
      className="h-8 shrink-0 whitespace-nowrap rounded-compact border border-line bg-surface px-2.5 text-xs font-medium hover:bg-soft disabled:opacity-40"
      onClick={onClick}
    >
      + {label}
    </button>
  )
}

export function Segmented<T extends string>({
  value,
  options,
  onChange,
  label,
}: {
  value: T
  options: readonly { value: T; label: string; title?: string | undefined }[]
  onChange: (next: T) => void
  label: string
}) {
  return (
    <div
      role="group"
      aria-label={label}
      className="inline-flex flex-wrap gap-0.5 rounded-compact border border-line bg-surface p-0.5 text-xs"
    >
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={option.value === value}
          title={option.title}
          className={`min-h-7 rounded px-2.5 py-1 ${option.value === value ? 'bg-ink text-paper' : 'text-muted'}`}
          onClick={() => onChange(option.value)}
        >
          {option.label}
        </button>
      ))}
    </div>
  )
}
