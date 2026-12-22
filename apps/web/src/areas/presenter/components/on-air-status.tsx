export function OnAirStatus({ blanked, title }: { blanked: boolean; title: string }) {
  return (
    <p
      data-on-air-state={blanked ? 'blank' : 'live'}
      className={[
        'mb-0.5 flex min-w-0 items-center gap-1.5 text-xs font-bold uppercase',
        blanked ? 'text-red' : 'text-muted',
      ].join(' ')}
    >
      <span
        aria-hidden="true"
        className={['size-2 shrink-0 rounded-full', blanked ? 'bg-red' : 'bg-green'].join(
          ' ',
        )}
      />
      <span className="min-w-0 truncate">On air: {blanked ? 'Blank' : title}</span>
      {/* Only the blank and unblank transitions are announced, not every slide change. */}
      <span className="sr-only" role="status">
        {blanked ? 'Output is blank' : 'Output is live'}
      </span>
    </p>
  )
}
