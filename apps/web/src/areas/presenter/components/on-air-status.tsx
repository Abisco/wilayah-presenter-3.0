export function OnAirStatus({ blanked, title }: { blanked: boolean; title: string }) {
  return (
    <p
      aria-live="polite"
      className={[
        'mb-1 flex items-center gap-1.5 text-xs font-bold uppercase',
        blanked ? 'text-red' : 'text-muted',
      ].join(' ')}
      role="status"
    >
      <span
        aria-hidden="true"
        className={['size-2 rounded-full', blanked ? 'bg-red' : 'bg-green'].join(' ')}
      />
      <span>On air: {blanked ? 'Blank' : title}</span>
    </p>
  )
}

export function BlankedPreview() {
  return (
    <div
      className="grid aspect-video w-full place-items-center rounded-panel bg-ink text-sm font-bold text-surface"
      data-preview-state="blank"
    >
      Output is blank. Present, Next or B brings it back.
    </div>
  )
}
