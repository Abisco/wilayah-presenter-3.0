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
      <div className="mb-3 flex h-8 shrink-0 items-center justify-between gap-3">
        <h2 className="text-sm font-semibold">{title}</h2>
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
          <h2 className="text-sm font-semibold">{title}</h2>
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

export function AddButton({
  label,
  onAdd,
  strong,
  disabled,
}: {
  label: string
  onAdd: () => void
  strong?: boolean | undefined
  disabled?: boolean | undefined
}) {
  return (
    <button
      type="button"
      data-no-present
      aria-label={`Add ${label} to queue`}
      title="Add to queue"
      disabled={disabled}
      className={`absolute right-1 top-1/2 grid size-7 -translate-y-1/2 place-items-center rounded-compact border text-lg leading-none hover:border-ink hover:bg-ink hover:text-paper focus-visible:border-ink focus-visible:bg-ink focus-visible:text-paper disabled:opacity-30 ${
        strong
          ? 'border-ink bg-surface text-ink'
          : 'border-muted/60 bg-surface text-muted'
      }`}
      onClick={onAdd}
    >
      +
    </button>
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
  options: readonly { value: T; label: string }[]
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
          className={`min-h-7 rounded px-2.5 py-1 ${option.value === value ? 'bg-ink text-paper' : 'text-muted'}`}
          onClick={() => onChange(option.value)}
        >
          {option.label}
        </button>
      ))}
    </div>
  )
}
