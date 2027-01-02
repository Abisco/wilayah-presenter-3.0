import type { Cursor } from './corpus'
import type { ModelD, QueueEntry } from './model'

const snippet = (text = '') =>
  text.length > 24 ? `${text.slice(0, 24).trimEnd()}…` : text

// Names what an entry holds, so a whole surah or a range reads as one entry, not as a single verse.
// The short form keeps a queue row on one line; the full form goes in the hover card and aria labels.
export function entryLabel(
  model: ModelD,
  cursor: Cursor,
  end?: number,
  full = false,
): string {
  const sequence = model.lookup(cursor.sequenceId)
  const slide = sequence.slides[cursor.index]
  const name = sequence.title.replace(/^\d+\. /, '')

  if (end !== undefined) {
    const count = end - cursor.index + 1
    const whole = cursor.index === 0 && end === sequence.slides.length - 1

    const range = `${slide?.label}–${sequence.slides[end]?.label}`

    if (!whole)
      return full ? `${name} · ${range} (${count} slides)` : `${name} · ${range}`

    if (sequence.group === 'surah')
      return full ? `${name} (whole surah, ${count} verses)` : `${name} · all ${count}`
    if (sequence.group === 'hadith')
      return full ? `Al-Kafi chapter (${count} hadith)` : `Al-Kafi chapter · ${count}`

    const kind = sequence.group === 'set' ? 'set' : 'dua'

    return full ? `${name} (whole ${kind}, ${count} slides)` : `${name} · all ${count}`
  }

  if (sequence.group === 'surah') return `${slide?.label} · ${name}`
  if (sequence.group === 'hadith')
    return full
      ? `Al-Kafi Ch 1 · ${slide?.label} · ${slide?.gist ?? ''}`
      : `${slide?.label} · ${snippet(slide?.gist)}`
  if (sequence.group === 'notice') return `Notice · ${slide?.gist ?? ''}`

  return `${name} · ${slide?.label}`
}

export function entryIsLive(model: ModelD, entry: QueueEntry): boolean {
  const live = model.live

  return (
    !model.blank &&
    live !== null &&
    live.sequenceId === entry.cursor.sequenceId &&
    live.index >= entry.cursor.index &&
    live.index <= (entry.end ?? entry.cursor.index)
  )
}
