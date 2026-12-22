import { Play, Trash2 } from 'lucide-react'
import { useId } from 'react'
import type { MouseEvent } from 'react'

import { Button } from '@wilayah/ui/components'
import { cn } from '@wilayah/ui/lib/cn'

import { startBlockReasons } from '../services'
import type { PresenterQueueEntry, StartBlock } from '../services'

export interface QueuePanelProps {
  /** The row the arrows continue from, or -1. Only meaningful while `arrowsFollowQueue`. */
  activeIndex: number
  /** Next and Previous follow the Queue because the last pick was a Queue row. */
  arrowsFollowQueue: boolean
  blanked: boolean
  onAirEntryId: string | null
  onRemove: (entryId: string) => void
  onSelect: (index: number, event: MouseEvent<HTMLElement>) => void
  onStart: () => void
  queue: readonly PresenterQueueEntry[]
  /** Why Start would do nothing; null when it can run. */
  startBlock: StartBlock | null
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
  startBlock,
}: QueuePanelProps) {
  const reasonId = useId()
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
          aria-describedby={startBlock ? reasonId : undefined}
          data-queue-start="true"
          disabled={startBlock !== null}
          intent="success"
          onClick={onStart}
          size="md"
          title={
            startBlock
              ? startBlockReasons[startBlock]
              : 'Select the first row and put it on air'
          }
          type="button"
        >
          <Play aria-hidden="true" size={14} />
          Start
        </Button>
      </div>
      {startBlock && !empty ? (
        <p
          className={
            startBlock === 'failed'
              ? 'text-xs font-bold text-red'
              : 'text-xs font-semibold text-muted'
          }
          id={reasonId}
          role={startBlock === 'failed' ? 'alert' : undefined}
        >
          {startBlockReasons[startBlock]}
        </p>
      ) : null}
      {empty ? (
        <p
          className="rounded-panel border border-dashed border-line bg-surface p-4 text-sm font-semibold text-muted"
          id={reasonId}
        >
          {startBlockReasons.empty}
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
                  data-queue-row-select="true"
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
                  <span
                    className="block break-words text-sm font-bold"
                    data-queue-row-title="true"
                  >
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
