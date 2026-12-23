import { useState } from 'react'

import type { ModelD } from './model'
import { entryLabel } from './queue-label'
import { Panel } from './ui'

export function QueuePanel({ model }: { model: ModelD }) {
  const [dragFrom, setDragFrom] = useState<number | null>(null)
  const empty = model.queue.length === 0

  return (
    <Panel
      title={empty ? 'Queue' : `Queue · ${model.queue.length}`}
      className="min-h-0 flex-1"
      actions={
        <button
          type="button"
          disabled={empty}
          className="rounded-compact bg-ink px-3 py-0.5 text-xs font-semibold text-paper disabled:opacity-40"
          onClick={model.startQueue}
        >
          Start
        </button>
      }
    >
      {empty ? (
        <p className="text-xs text-muted">Empty. Use + Add on any row, or Shift+Enter.</p>
      ) : (
        <ol data-list className="min-h-0 flex-1 overflow-y-auto text-sm">
          {model.queue.map((entry, position) => {
            const active = model.activeEntry === entry.id
            const onAir =
              !model.blank &&
              model.live?.sequenceId === entry.cursor.sequenceId &&
              (entry.whole || model.live.index === entry.cursor.index)

            return (
              <li
                key={entry.id}
                data-list-row
                draggable
                className="group relative flex items-center gap-1 py-0.5"
                onDragStart={() => setDragFrom(position)}
                onDragOver={(event) => event.preventDefault()}
                onDrop={() => {
                  if (dragFrom !== null) model.moveInQueue(dragFrom, position)
                  setDragFrom(null)
                }}
              >
                <span className="w-4 shrink-0 text-xs text-muted">{position + 1}</span>
                <button
                  type="button"
                  data-no-present
                  className={`flex h-7 min-w-0 flex-1 items-center gap-2 rounded-compact px-2 text-left ${
                    active ? 'bg-ink text-paper' : 'bg-soft'
                  }`}
                  onClick={() => model.goQueue(entry)}
                >
                  <span className="min-w-0 flex-1 truncate">
                    {entryLabel(model, entry.cursor, entry.whole)}
                  </span>
                  {onAir ? (
                    <span
                      title="On air"
                      className="size-2 shrink-0 rounded-full bg-green"
                    />
                  ) : null}
                </button>
                <span
                  className={`absolute right-0 flex shrink-0 gap-0.5 rounded-compact bg-surface text-muted shadow-sm group-focus-within:visible group-hover:visible [@media(hover:none)]:visible ${active ? 'visible' : 'invisible'}`}
                >
                  <button
                    type="button"
                    data-no-present
                    aria-label={`Move ${entryLabel(model, entry.cursor, entry.whole)} earlier`}
                    disabled={position === 0}
                    className="size-6 rounded-compact hover:bg-soft disabled:opacity-30"
                    onClick={() => model.moveInQueue(position, position - 1)}
                  >
                    ↑
                  </button>
                  <button
                    type="button"
                    data-no-present
                    aria-label={`Move ${entryLabel(model, entry.cursor, entry.whole)} later`}
                    disabled={position === model.queue.length - 1}
                    className="size-6 rounded-compact hover:bg-soft disabled:opacity-30"
                    onClick={() => model.moveInQueue(position, position + 1)}
                  >
                    ↓
                  </button>
                  <button
                    type="button"
                    data-no-present
                    aria-label={`Remove ${entryLabel(model, entry.cursor, entry.whole)}`}
                    className="size-6 rounded-compact hover:bg-soft"
                    onClick={() => model.removeFromQueue(entry.id)}
                  >
                    ×
                  </button>
                </span>
              </li>
            )
          })}
        </ol>
      )}
    </Panel>
  )
}
