import { useEffect, useRef, useState, type DragEvent, type KeyboardEvent } from 'react'

import type { ModelD, QueueEntry } from './model'
import { entryIsLive, entryLabel } from './queue-label'
import { useTextPreview } from './text-preview-store'
import { useScrollCue } from './use-scroll-cue'
import { rowTone } from './row-tone'
import { Panel } from './ui'

interface Lifted {
  id: number
  from: number
  to: number
}

interface Removed {
  entry: QueueEntry
  index: number
  label: string
}

const finalPosition = (from: number, insertAt: number) =>
  insertAt > from ? insertAt - 1 : insertAt

export function QueuePanel({ model }: { model: ModelD }) {
  const bind = useTextPreview()
  const [dragFrom, setDragFrom] = useState<number | null>(null)
  const [insertAt, setInsertAt] = useState<number | null>(null)
  const [lifted, setLifted] = useState<Lifted | null>(null)
  const [removed, setRemoved] = useState<Removed | null>(null)
  const [announcement, setAnnouncement] = useState('')
  const refocus = useRef<number | null>(null)
  const count = model.queue.length
  const empty = count === 0
  const running = model.runningPos >= 0
  const { list, cue } = useScrollCue(model.queue)
  const paused = model.pausedPos >= 0

  useEffect(() => {
    if (refocus.current !== null) {
      document.querySelector<HTMLElement>(`[data-grip="${refocus.current}"]`)?.focus()
      refocus.current = null
    }
  }, [model.queue])

  useEffect(() => {
    if (!removed) {
      return
    }

    const timer = window.setTimeout(() => setRemoved(null), 5000)
    return () => window.clearTimeout(timer)
  }, [removed])

  function reorder(id: number, from: number, to: number) {
    refocus.current = id
    model.moveInQueue(from, to)
  }

  function remove(entry: QueueEntry, index: number) {
    setRemoved({ entry, index, label: entryLabel(model, entry.cursor, entry.end) })
    model.removeFromQueue(entry.id)
  }

  function onGripKey(event: KeyboardEvent, entry: QueueEntry, position: number) {
    const label = entryLabel(model, entry.cursor, entry.end)
    const say = (to: number, verb: string) =>
      setAnnouncement(`${verb} ${label}. Position ${to + 1} of ${count}.`)

    if (
      !lifted &&
      event.altKey &&
      (event.key === 'ArrowUp' || event.key === 'ArrowDown')
    ) {
      const to = position + (event.key === 'ArrowUp' ? -1 : 1)

      event.preventDefault()

      if (to >= 0 && to < count) {
        reorder(entry.id, position, to)
      }
    } else if (!lifted && (event.key === ' ' || event.key === 'Enter')) {
      event.preventDefault()
      setLifted({ id: entry.id, from: position, to: position })
      setAnnouncement(
        `Lifted ${label}. Position ${position + 1} of ${count}. Up and down move it, Space drops it, Escape cancels.`,
      )
    } else if (lifted && event.key === 'ArrowUp') {
      event.preventDefault()
      const to = Math.max(0, lifted.to - 1)
      setLifted({ ...lifted, to })
      say(to, 'Moved')
    } else if (lifted && event.key === 'ArrowDown') {
      event.preventDefault()
      const to = Math.min(count - 1, lifted.to + 1)
      setLifted({ ...lifted, to })
      say(to, 'Moved')
    } else if (lifted && (event.key === ' ' || event.key === 'Enter')) {
      event.preventDefault()
      setLifted(null)

      if (lifted.to !== lifted.from) reorder(entry.id, lifted.from, lifted.to)
      say(lifted.to, 'Dropped')
    } else if (lifted && event.key === 'Escape') {
      event.preventDefault()
      event.stopPropagation()
      setLifted(null)
      setAnnouncement(`Cancelled. ${label} stays at position ${position + 1}.`)
    } else if (event.key === 'Delete' || event.key === 'Backspace') {
      event.preventDefault()
      remove(entry, position)
    }
  }

  function onDragOver(event: DragEvent, position: number) {
    event.preventDefault()
    const box = event.currentTarget.getBoundingClientRect()
    setInsertAt(event.clientY < box.top + box.height / 2 ? position : position + 1)
  }

  function endDrag() {
    if (dragFrom !== null && insertAt !== null) {
      const to = finalPosition(dragFrom, insertAt)

      if (to !== dragFrom) model.moveInQueue(dragFrom, to)
    }

    setDragFrom(null)
    setInsertAt(null)
  }

  const indicatorAt = lifted
    ? lifted.to > lifted.from
      ? lifted.to + 1
      : lifted.to
    : dragFrom !== null &&
        insertAt !== null &&
        finalPosition(dragFrom, insertAt) !== dragFrom
      ? insertAt
      : null
  const showLine = lifted ? lifted.to !== lifted.from : indicatorAt !== null

  const line = (
    <li
      role="presentation"
      aria-hidden
      className="relative h-0 before:absolute before:inset-x-0 before:-top-[1px] before:h-0.5 before:rounded before:bg-slate"
    />
  )

  const undo = removed ? (
    <li
      role="status"
      className="my-0.5 flex h-9 items-center gap-2 rounded-compact border border-dashed border-muted/60 bg-soft px-2 text-xs"
    >
      <span className="min-w-0 flex-1 truncate">Removed {removed.label}</span>
      <button
        type="button"
        data-no-present
        className="h-7 shrink-0 rounded-compact border border-ink px-3 font-semibold hover:bg-surface"
        onClick={() => {
          model.insertInQueue(removed.entry, removed.index)
          setRemoved(null)
        }}
      >
        Undo
      </button>
    </li>
  ) : null
  const undoAt = removed ? Math.min(removed.index, count) : -1

  return (
    <Panel
      title={empty || paused ? 'Queue' : `Queue · ${count}`}
      className="min-h-0 flex-1"
      actions={
        running || paused ? (
          <span className="flex shrink-0 items-center gap-1.5 whitespace-nowrap">
            {paused ? (
              <button
                type="button"
                aria-label={`Resume run at ${model.pausedPos + 1} of ${count}`}
                title={`Resume run at ${model.pausedPos + 1}/${count}. Something else is on air; this carries on where the run was.`}
                className="h-8 rounded-compact bg-ink px-2.5 text-xs font-semibold tabular-nums text-paper"
                onClick={model.startQueue}
              >
                Resume {model.pausedPos + 1}/{count}
              </button>
            ) : null}
            <button
              type="button"
              title="End the run. Next and Previous follow the Library again."
              className="h-8 rounded-compact border border-line px-2.5 text-xs font-medium hover:bg-soft"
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
      {running || paused ? (
        <div className="mb-2 flex h-7 shrink-0 items-center gap-1 text-xs">
          <p
            aria-live="polite"
            className={`min-w-0 flex-1 truncate font-semibold tabular-nums ${running ? 'text-green' : 'text-muted'}`}
          >
            {running
              ? `Running ${model.runningPos + 1}/${count}${model.runPlace ? ` · ${model.runPlace.noun} ${model.runPlace.n} of ${model.runPlace.of}` : ''}`
              : `Paused at ${model.pausedPos + 1}/${count}`}
          </p>
          {(
            [
              [-1, '⏮', 'Back to the previous entry', 'Shift+Left'],
              [1, '⏭', 'Skip to the next entry', 'Shift+Right'],
            ] as const
          ).map(([delta, glyph, what, key]) => {
            const at = running ? model.runningPos : model.pausedPos

            return (
              <button
                key={delta}
                type="button"
                data-no-present
                aria-label={what}
                title={`${what} (${key})`}
                disabled={at + delta < 0 || at + delta >= count}
                className="grid size-7 shrink-0 place-items-center rounded-compact border border-line text-sm leading-none hover:bg-soft disabled:opacity-40"
                onClick={() => model.skipEntry(delta)}
              >
                {glyph}
              </button>
            )
          })}
        </div>
      ) : null}
      <p className="sr-only" aria-live="assertive">
        {announcement}
      </p>
      {empty ? (
        <>
          <p className="text-xs text-muted">Empty. Press + on any row, or Shift+Enter.</p>
          {undo ? <ol>{undo}</ol> : null}
        </>
      ) : (
        <div className="relative flex min-h-0 flex-1 flex-col">
          <ol
            ref={list}
            data-list
            className={`min-h-0 flex-1 overflow-y-auto text-sm ${lifted || dragFrom !== null ? 'pt-2' : ''}`}
            onDragOver={(event) => {
              if (event.target === event.currentTarget) {
                event.preventDefault()
                setInsertAt(count)
              }
            }}
            onDrop={(event) => {
              event.preventDefault()
              endDrag()
            }}
          >
            {model.queue.map((entry, position) => {
              const selected = model.selectedEntry === entry.id
              const onAir = entryIsLive(model, entry)
              const label = entryLabel(model, entry.cursor, entry.end)
              const isLifted = lifted?.id === entry.id
              const moving = isLifted || dragFrom === position
              const movingTo = isLifted
                ? lifted.to
                : finalPosition(position, insertAt ?? position)

              return (
                <li key={entry.id} className="contents">
                  {undoAt === position ? undo : null}
                  {showLine && indicatorAt === position ? line : null}
                  <div
                    data-list-row
                    draggable
                    className={`relative flex items-center gap-2 py-1 [@media(max-height:800px)]:py-0.5 ${moving ? 'z-10 rounded-compact bg-surface opacity-95 outline outline-2 -outline-offset-1 outline-slate shadow-lg' : ''}`}
                    onDragStart={(event) => {
                      event.dataTransfer.effectAllowed = 'move'
                      event.dataTransfer.setData('text/plain', String(entry.id))
                      setDragFrom(position)
                    }}
                    onDragOver={(event) => onDragOver(event, position)}
                    onDrop={(event) => {
                      event.preventDefault()
                      event.stopPropagation()
                      endDrag()
                    }}
                    onDragEnd={() => {
                      setDragFrom(null)
                      setInsertAt(null)
                    }}
                  >
                    {moving ? (
                      <span className="pointer-events-none absolute -top-2 right-9 z-20 rounded-compact bg-slate px-1.5 text-[10px] font-semibold leading-4 text-surface">
                        Lifted: position {movingTo + 1} of {count}
                      </span>
                    ) : null}
                    <button
                      type="button"
                      data-no-present
                      data-grip={entry.id}
                      aria-pressed={isLifted}
                      aria-label={`Reorder ${label}. Position ${position + 1} of ${count}. Press Space to lift it, then Up or Down, then Space to drop.`}
                      title="Drag to reorder, or press Space to lift it and use Up and Down"
                      className={`grid size-7 shrink-0 cursor-grab [@media(max-height:800px)]:size-6 place-items-center rounded-compact border text-base leading-none hover:bg-soft active:cursor-grabbing ${
                        isLifted
                          ? 'border-slate bg-slate/15 text-ink'
                          : 'border-line text-muted'
                      }`}
                      onKeyDown={(event) => onGripKey(event, entry, position)}
                      onBlur={() =>
                        setLifted((current) =>
                          current?.id === entry.id ? null : current,
                        )
                      }
                    >
                      ⠿
                    </button>
                    <div className="group/entry relative flex min-w-0 flex-1">
                      <button
                        type="button"
                        data-no-present
                        data-entry={entry.id}
                        aria-current={selected ? 'true' : undefined}
                        {...bind(`queue:${entry.id}`, {
                          cursor: entry.cursor,
                          end: entry.end,
                          name: label,
                        })}
                        className={`flex min-h-8 min-w-0 flex-1 [@media(max-height:800px)]:min-h-7 items-center gap-2 rounded-compact py-0.5 pl-2 pr-8 text-left leading-tight ${rowTone(selected, onAir, 'bg-soft')}`}
                        onClick={() => model.selectEntry(entry)}
                        onKeyDown={(event) => {
                          if (event.altKey && event.key === 'ArrowUp' && position > 0) {
                            event.preventDefault()
                            reorder(entry.id, position, position - 1)
                          } else if (
                            event.altKey &&
                            event.key === 'ArrowDown' &&
                            position < count - 1
                          ) {
                            event.preventDefault()
                            reorder(entry.id, position, position + 1)
                          } else if (event.key === 'Enter' && selected) {
                            event.preventDefault()
                            event.stopPropagation()
                            model.presentEntry(entry)
                          } else if (
                            event.key === 'Delete' ||
                            event.key === 'Backspace'
                          ) {
                            event.preventDefault()
                            remove(entry, position)
                          }
                        }}
                      >
                        {onAir ? (
                          <span
                            title="On air"
                            className="size-2 shrink-0 rounded-full bg-green"
                          />
                        ) : null}
                        <span className="line-clamp-2 min-w-0 flex-1 break-words text-[13px] [@media(max-height:800px)]:line-clamp-1">
                          {label}
                        </span>
                      </button>
                      <button
                        type="button"
                        data-no-present
                        aria-label={`Go here: put ${label} on air and move the run to it`}
                        title="Go here: put this entry on air and move the run to it (Enter on a selected entry does the same)"
                        className={`absolute right-1 top-1/2 size-6 -translate-y-1/2 place-items-center rounded-compact border border-ink bg-surface text-[11px] leading-none group-focus-within/entry:grid group-hover/entry:grid ${selected ? 'grid' : 'hidden'}`}
                        onClick={() => model.presentEntry(entry)}
                      >
                        ▶
                      </button>
                    </div>
                    <button
                      type="button"
                      data-no-present
                      title="Remove from queue"
                      aria-label={`Remove ${label}`}
                      className="grid size-7 shrink-0 place-items-center rounded-compact border border-line text-base leading-none hover:bg-soft [@media(max-height:800px)]:size-6"
                      onClick={() => remove(entry, position)}
                    >
                      ×
                    </button>
                  </div>
                </li>
              )
            })}
            {undoAt === count ? undo : null}
            {showLine && indicatorAt === count ? line : null}
          </ol>
          <div
            ref={cue}
            hidden
            aria-hidden
            className="pointer-events-none absolute inset-x-0 bottom-0 flex h-9 items-end justify-center bg-gradient-to-t from-surface via-surface/80 to-transparent pb-0.5"
          >
            <span
              data-cue-text
              className="rounded-full border border-line bg-surface px-2 py-0.5 text-[11px] font-semibold text-muted shadow-sm"
            />
          </div>
        </div>
      )}
    </Panel>
  )
}
