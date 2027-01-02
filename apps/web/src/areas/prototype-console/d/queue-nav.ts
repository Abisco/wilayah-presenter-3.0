import type { Cursor, DSequence } from './corpus'
import type { QueueEntry } from './model'

export function stepWithin(
  at: Cursor,
  delta: number,
  lookup: (id: string) => DSequence,
): Cursor | null {
  const index = at.index + delta

  return index >= 0 && index < lookup(at.sequenceId).slides.length
    ? { sequenceId: at.sequenceId, index }
    : null
}

// True when a slide belongs to a Queue entry (one slide, a range, or a whole item).
export function inEntry(at: Cursor | null, entry: QueueEntry | undefined): boolean {
  return (
    at !== null &&
    entry !== undefined &&
    at.sequenceId === entry.cursor.sequenceId &&
    at.index >= entry.cursor.index &&
    at.index <= (entry.end ?? entry.cursor.index)
  )
}

// What Previous or Next goes to, always measured from `base` (the slide on air). With a run in progress it follows the
// Queue: inside a range it steps the range, at the edge it crosses to the neighbouring entry. Without one it steps the
// library item.
export function stepTarget(
  base: Cursor,
  delta: number,
  run: { queue: readonly QueueEntry[]; pos: number } | null,
  lookup: (id: string) => DSequence,
): Cursor | null {
  const entry = run ? run.queue[run.pos] : undefined

  if (!run || !entry) {
    return stepWithin(base, delta, lookup)
  }

  const index = base.index + delta

  if (
    entry.end !== undefined &&
    base.sequenceId === entry.cursor.sequenceId &&
    index >= entry.cursor.index &&
    index <= entry.end
  ) {
    return { sequenceId: base.sequenceId, index }
  }

  const adjacent = run.queue[run.pos + delta]

  if (!adjacent) {
    return null
  }

  return delta < 0 && adjacent.end !== undefined
    ? { sequenceId: adjacent.cursor.sequenceId, index: adjacent.end }
    : adjacent.cursor
}

// Where the hall is inside a multi-slide entry ("verse 3 of 7"). Null for an entry of one slide.
export function placeIn(
  at: Cursor | null,
  entry: QueueEntry,
  lookup: (id: string) => DSequence,
): { n: number; of: number; noun: string } | null {
  if (!at || entry.end === undefined || !inEntry(at, entry)) {
    return null
  }

  const group = lookup(entry.cursor.sequenceId).group

  return {
    n: at.index - entry.cursor.index + 1,
    of: entry.end - entry.cursor.index + 1,
    noun: group === 'surah' ? 'verse' : group === 'hadith' ? 'hadith' : 'slide',
  }
}
