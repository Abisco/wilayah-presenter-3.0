import { useEffect, useRef, useState, type KeyboardEvent } from 'react'

import type { ModelD } from './model'
import { entryIsLive, entryLabel } from './queue-label'
import { Panel } from './ui'

const iconButton =
  'grid size-7 shrink-0 place-items-center rounded-compact border border-line bg-surface text-sm leading-none hover:bg-soft disabled:opacity-30'

export function QueuePanel({ model }: { model: ModelD }) {
  const [dragFrom, setDragFrom] = useState<number | null>(null)
  const refocus = useRef<number | null>(null)
  const empty = model.queue.length === 0
  const running = model.runningPos >= 0

  useEffect(() => {
    if (refocus.current !== null) {
      document.querySelector<HTMLElement>(`[data-entry="${refocus.current}"]`)?.focus()
      refocus.current = null
    }
  }, [model.queue])

  function move(id: number, from: number, to: number) {
    refocus.current = id
    model.moveInQueue(from, to)
  }

  function onKeyDown(event: KeyboardEvent, id: number, position: number) {
    if (event.altKey && event.key === 'ArrowUp') {
      event.preventDefault()
      move(id, position, position - 1)
    } else if (event.altKey && event.key === 'ArrowDown') {
      event.preventDefault()
      move(id, position, position + 1)
    } else if (event.key === 'Delete' || event.key === 'Backspace') {
      event.preventDefault()
      model.removeFromQueue(id)
    }
  }

  return (
    <Panel
      title={empty ? 'Queue' : `Queue · ${model.queue.length}`}
      className="min-h-0 flex-1"
      actions={
        running ? (
          <span className="flex items-center gap-2">
            <span
              aria-live="polite"
              className="rounded-compact border border-green px-2 py-1 text-xs font-semibold text-green"
            >
              Running {model.runningPos + 1} of {model.queue.length}
            </span>
            <button
              type="button"
              title="Stop following the Queue. The arrows follow the Library again."
              className="h-7 rounded-compact border border-line px-2.5 text-xs font-medium hover:bg-soft"
              onClick={model.stopQueue}
            >
              Stop
            </button>
          </span>
        ) : (
          <button
            type="button"
            disabled={empty}
            className="h-8 rounded-compact bg-ink px-4 text-sm font-semibold text-paper disabled:opacity-40"
            onClick={model.startQueue}
          >
            Start
          </button>
        )
      }
    >
      {empty ? (
        <p className="text-xs text-muted">Empty. Press + on any row, or Shift+Enter.</p>
      ) : (
        <ol data-list className="min-h-0 flex-1 overflow-y-auto text-sm">
          {model.queue.map((entry, position) => {
            const active = model.activeEntry === entry.id
            const label = entryLabel(model, entry.cursor, entry.end)

            return (
              <li
                key={entry.id}
                data-list-row
                draggable
                className="flex items-center gap-1.5 py-0.5"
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
                  data-entry={entry.id}
                  title={`${label}. Alt+Up or Alt+Down moves it, Delete removes it.`}
                  className={`flex min-h-8 min-w-0 flex-1 items-center gap-2 rounded-compact px-2 py-0.5 text-left leading-tight ${
                    active ? 'bg-ink text-paper' : 'bg-soft'
                  }`}
                  onClick={() => model.goQueue(entry)}
                  onKeyDown={(event) => onKeyDown(event, entry.id, position)}
                >
                  <span className="line-clamp-2 min-w-0 flex-1 break-words text-[13px]">
                    {label}
                  </span>
                  {entryIsLive(model, entry) ? (
                    <span
                      title="On air"
                      className="size-2 shrink-0 rounded-full bg-green"
                    />
                  ) : null}
                </button>
                <button
                  type="button"
                  data-no-present
                  title="Move up"
                  aria-label={`Move ${label} up`}
                  disabled={position === 0}
                  className={iconButton}
                  onClick={() => move(entry.id, position, position - 1)}
                >
                  ↑
                </button>
                <button
                  type="button"
                  data-no-present
                  title="Move down"
                  aria-label={`Move ${label} down`}
                  disabled={position === model.queue.length - 1}
                  className={iconButton}
                  onClick={() => move(entry.id, position, position + 1)}
                >
                  ↓
                </button>
                <button
                  type="button"
                  data-no-present
                  title="Remove from queue"
                  aria-label={`Remove ${label}`}
                  className={iconButton}
                  onClick={() => model.removeFromQueue(entry.id)}
                >
                  ×
                </button>
              </li>
            )
          })}
        </ol>
      )}
    </Panel>
  )
}
