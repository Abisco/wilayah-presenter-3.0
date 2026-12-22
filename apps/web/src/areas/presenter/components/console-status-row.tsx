import { cn } from '@wilayah/ui/lib/cn'

import { OnAirStatus } from './on-air-status'

export interface ConsoleStatusRowProps {
  blanked: boolean
  liveDetail: string
  liveTitle: string
  selectedTitle: string
  selectionOnAir: boolean
}

// A fixed height in every state, so the stage below never moves when the two differ.
export function ConsoleStatusRow({
  blanked,
  liveDetail,
  liveTitle,
  selectedTitle,
  selectionOnAir,
}: ConsoleStatusRowProps) {
  return (
    <div className="grid h-14 shrink-0 grid-cols-2 gap-2" data-console-status-row="true">
      <div className="min-w-0 rounded-compact border border-line bg-surface px-3 py-1.5">
        <OnAirStatus blanked={blanked} title={liveTitle} />
        <p className="truncate text-xs font-semibold text-muted" title={liveDetail}>
          {liveDetail}
        </p>
      </div>
      <div
        className={cn(
          'min-w-0 rounded-compact border px-3 py-1.5',
          selectionOnAir ? 'border-line bg-surface' : 'border-saffron bg-saffron/10',
        )}
        data-selection-state={selectionOnAir ? 'on-air' : 'pending'}
      >
        <p
          className="truncate text-xs font-bold uppercase text-ink"
          title={selectedTitle}
        >
          Selected: {selectedTitle}
        </p>
        <p className="truncate text-xs font-semibold text-muted">
          {selectionOnAir ? 'On air' : 'Not on air. Enter presents it.'}
        </p>
      </div>
    </div>
  )
}
