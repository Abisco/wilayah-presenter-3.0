import { Play } from 'lucide-react'

import { Button } from '@wilayah/ui/components'

import { startBlockReasons, startBlockShortReasons } from '../services'
import type { StartBlock } from '../services'

// Below the width where the Queue sits beside the stage, Start would be a long scroll away
// from the hall. This bar keeps it, the row count and why it is off under the stage.
export function QueueStartBar({
  onStart,
  queueCount,
  startBlock,
}: {
  onStart: () => void
  queueCount: number
  startBlock: StartBlock | null
}) {
  return (
    <div
      className="flex h-10 shrink-0 items-center justify-between gap-2 rounded-compact border border-line bg-soft px-2 xl:hidden"
      data-queue-start-bar="true"
    >
      <p
        className="min-w-0 truncate text-xs font-semibold text-muted"
        title={startBlock ? startBlockReasons[startBlock] : undefined}
      >
        <strong className="text-ink">Queue {queueCount}</strong>
        {startBlock ? ` · ${startBlockShortReasons[startBlock]}` : ''}
      </p>
      <Button
        aria-label={
          startBlock
            ? `Start the Queue: ${startBlockReasons[startBlock]}`
            : 'Start the Queue'
        }
        className="shrink-0"
        data-queue-start-compact="true"
        disabled={startBlock !== null}
        intent="success"
        onClick={onStart}
        size="sm"
        type="button"
      >
        <Play aria-hidden="true" size={14} />
        Start
      </Button>
    </div>
  )
}
