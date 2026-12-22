import { cn } from '@wilayah/ui/lib/cn'

import type { ConsoleStatusView } from '../services'
import { OnAirStatus } from './on-air-status'

export type ConsoleStatusRowProps = ConsoleStatusView

// A fixed height in every state, so the stage below never moves when the two differ.
export function ConsoleStatusRow({
  liveDetail,
  liveTitle,
  liveWarning = null,
  onAirState,
  selectedTitle,
  selectionOnAir,
}: ConsoleStatusRowProps) {
  const selectedState = selectionOnAir
    ? 'On air'
    : onAirState === 'blank'
      ? 'Not on air. Enter presents it and unblanks.'
      : 'Not on air. Enter presents it.'

  return (
    <div
      className="grid h-[4.75rem] shrink-0 grid-cols-2 gap-2"
      data-console-status-row="true"
    >
      <div
        className={cn(
          'min-w-0 rounded-compact border bg-surface px-3 py-1.5',
          liveWarning ? 'border-red' : 'border-line',
        )}
      >
        <OnAirStatus state={onAirState} title={liveTitle} />
        {liveWarning ? (
          <p
            className="line-clamp-2 text-[11px] font-bold leading-[13px] text-red"
            data-on-air-warning="true"
            role="alert"
            title={liveWarning}
          >
            {liveWarning}
          </p>
        ) : (
          <p className="truncate text-xs font-semibold text-muted" title={liveDetail}>
            {liveDetail}
          </p>
        )}
      </div>
      <div
        className={cn(
          'min-w-0 rounded-compact border px-3 py-1.5',
          selectionOnAir ? 'border-line bg-surface' : 'border-saffron bg-saffron/10',
        )}
        data-selection-state={selectionOnAir ? 'on-air' : 'pending'}
      >
        <p
          className="line-clamp-2 break-words text-xs font-bold uppercase text-ink"
          title={selectedTitle}
        >
          Selected: {selectedTitle}
        </p>
        <p className="line-clamp-2 text-[11px] font-semibold leading-[13px] text-muted">
          {selectedState}
        </p>
        {/* Announces the selection and whether Enter would change the hall. */}
        <span className="sr-only" role="status">
          {`Selected ${selectedTitle}. ${selectedState}`}
        </span>
      </div>
    </div>
  )
}
