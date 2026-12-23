import { cn } from '@wilayah/ui/lib/cn'

import type { ConsoleStatusView } from '../services'
import { EditedMarker } from './edited-marker'
import { OnAirStatus } from './on-air-status'

export type ConsoleStatusRowProps = ConsoleStatusView

// A fixed height in every state, so the stage below never moves when the two differ.
export function ConsoleStatusRow({
  liveDetail,
  liveTitle,
  liveEdited = false,
  liveWarning = null,
  onAirState,
  presentBlock = null,
  selectedEdited = false,
  selectedTitle,
  selectionElsewhereNote = null,
  selectionOnAir,
}: ConsoleStatusRowProps) {
  const selectedState = selectionOnAir
    ? 'On air'
    : presentBlock
      ? presentBlock
      : selectionElsewhereNote
        ? selectionElsewhereNote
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
        <OnAirStatus edited={liveEdited} state={onAirState} title={liveTitle} />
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
          className="flex min-w-0 items-start gap-1 text-xs font-bold uppercase text-ink"
          title={selectedTitle}
        >
          <span className="line-clamp-2 min-w-0 break-words">
            Selected: {selectedTitle}
          </span>
          {selectedEdited ? <EditedMarker scope="selected" /> : null}
        </p>
        <p
          className={cn(
            'line-clamp-2 text-[11px] font-semibold leading-[13px]',
            presentBlock && !selectionOnAir ? 'font-bold text-red' : 'text-muted',
          )}
          data-present-block={presentBlock && !selectionOnAir ? 'true' : undefined}
        >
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
