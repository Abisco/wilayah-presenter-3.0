import type { ReactNode } from 'react'

export function TimerDurationInput({
  ariaLabel,
  label,
  onChange,
  value,
}: {
  ariaLabel: string
  label: string
  onChange: (value: string) => void
  value: number
}) {
  return (
    <label className="grid min-w-0 gap-1.5">
      <span className="text-xs font-bold uppercase tracking-[0.1em] text-muted">
        {label}
      </span>
      <input
        aria-label={ariaLabel}
        className="h-11 w-full min-w-0 rounded-compact border border-line bg-surface px-2 text-center text-base font-bold tabular-nums text-ink placeholder:text-muted/70 focus:border-saffron focus:outline-none focus:ring-2 focus:ring-saffron/20"
        inputMode="numeric"
        min={0}
        onChange={(event) => onChange(event.target.value)}
        type="number"
        value={value}
      />
    </label>
  )
}

export function KindButton({
  active,
  icon,
  label,
  onClick,
}: {
  active: boolean
  icon: ReactNode
  label: string
  onClick: () => void
}) {
  return (
    <button
      aria-pressed={active}
      className={[
        'flex h-6 cursor-pointer items-center justify-center gap-1 rounded-compact border px-1.5 text-[11px] font-bold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-saffron',
        active
          ? 'border-ink bg-ink text-surface'
          : 'border-transparent text-muted hover:bg-surface hover:text-ink',
      ].join(' ')}
      onClick={onClick}
      type="button"
    >
      {icon}
      {label}
    </button>
  )
}
