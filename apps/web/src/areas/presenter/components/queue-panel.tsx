import { Play, Trash2 } from 'lucide-react'
import { useId } from 'react'
import type { MouseEvent } from 'react'

import { Button } from '@wilayah/ui/components'
import { cn } from '@wilayah/ui/lib/cn'

import type { PresenterQueueEntry } from '../services'

export interface QueuePanelProps {
  /** The row the arrows continue from, or -1. Only meaningful while `arrowsFollowQueue`. */
  activeIndex: number
  /** Next and Previous follow the Queue because the last pick was a Queue row. */
  arrowsFollowQueue: boolean
  blanked: boolean
  onAirEntryId: string | null
  onRemove: (entryId: string) => void
  onSelect: (index: number, event: MouseEvent<HTMLElement>) => void
  onStart: (event: MouseEvent<HTMLElement>) => void
  queue: readonly PresenterQueueEntry[]
}

/**
 * Tonight's order. Picking a row selects it and makes the arrows follow the Queue;
 * Start selects and presents the first row. Nothing here goes on air except Start.
 */
export function QueuePanel({
  activeIndex,
  arrowsFollowQueue,
  blanked,
  onAirEntryId,
  onRemove,
  onSelect,
  onStart,
  queue,
}: QueuePanelProps) {
  const emptyReasonId = useId()
  const empty = queue.length === 0

  return (
    <div className="grid min-h-0 gap-2" data-queue-panel="true">
      <div className="flex items-center justify-between gap-2">
        <p
          className="min-w-0 text-xs font-semibold text-muted"
          data-arrows-follow={arrowsFollowQueue ? 'queue' : 'library'}
          role="status"
        >
          Arrows follow:{' '}
          <strong className="text-ink">{arrowsFollowQueue ? 'Queue' : 'Library'}</strong>
        </p>
        <Button
          aria-describedby={empty ? emptyReasonId : undefined}
          data-queue-start="true"
          disabled={empty}
          intent="success"
          onClick={onStart}
          size="md"
          title={
            empty
              ? 'Add slides to the Queue to enable Start'
              : 'Select the first row and put it on air'
          }
          type="button"
        >
          <Play aria-hidden="true" size={14} />
          Start
        </Button>
      </div>
      {empty ? (
        <p
          className="rounded-panel border border-dashed border-line bg-surface p-4 text-sm font-semibold text-muted"
          id={emptyReasonId}
        >
          The Queue is empty. Add search results here when tonight needs a prepared order;
          Start then runs it from the first row.
        </p>
      ) : (
        <ol aria-label="Queue" className="grid gap-2">
          {queue.map((entry, index) => {
            const following = arrowsFollowQueue && index === activeIndex
            const onAir = entry.id === onAirEntryId

            return (
              <li
                className={cn(
                  'grid grid-cols-[1fr_auto] items-center gap-2 rounded-panel border p-2 transition',
                  following
                    ? 'border-blue/45 bg-blue/15 text-ink'
                    : 'border-line bg-surface hover:border-saffron hover:bg-soft',
                )}
                data-queue-row={index + 1}
                data-queue-row-following={following ? 'true' : undefined}
                key={entry.id}
              >
                <button
                  aria-current={following ? 'true' : undefined}
                  className="min-w-0 cursor-pointer rounded-compact p-1 text-left"
                  onClick={(event) => onSelect(index, event)}
                  title={`${entry.title}${entry.sourceLabel ? `, ${entry.sourceLabel}` : ''}. Preview only: nothing goes on air until you present it`}
                  type="button"
                >
                  <span className="flex items-center gap-1.5 text-xs font-bold text-red">
                    {String(index + 1).padStart(2, '0')}
                    {onAir ? (
                      <span
                        className={cn(
                          'rounded-compact px-1.5 text-[10px] uppercase',
                          blanked ? 'bg-red/15 text-red' : 'bg-green/15 text-green',
                        )}
                      >
                        {blanked ? 'Blank' : 'On air'}
                      </span>
                    ) : null}
                  </span>
                  <span className="block break-words text-sm font-bold">
                    {entry.title}
                  </span>
                  <span className="block break-words text-xs text-muted">
                    {entry.sourceLabel}
                  </span>
                </button>
                <Button
                  aria-label={`Remove ${entry.title} from the Queue`}
                  onClick={() => onRemove(entry.id)}
                  size="icon"
                  title={`Remove ${entry.title}`}
                  type="button"
                >
                  <Trash2 aria-hidden="true" size={16} />
                </Button>
              </li>
            )
          })}
        </ol>
      )}
    </div>
  )
}
