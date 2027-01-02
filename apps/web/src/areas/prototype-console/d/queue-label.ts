import type { Cursor } from './corpus'
import type { ModelD, QueueEntry } from './model'

const snippet = (text = '') =>
  text.length > 24 ? `${text.slice(0, 24).trimEnd()}…` : text

// Names what an entry holds, so a whole surah or a range reads as one entry, not as a single verse.
export function entryLabel(model: ModelD, cursor: Cursor, end?: number): string {
  const sequence = model.lookup(cursor.sequenceId)
  const slide = sequence.slides[cursor.index]
  const name = sequence.title.replace(/^\d+\. /, '')

  if (end !== undefined) {
    const count = end - cursor.index + 1
    const whole = cursor.index === 0 && end === sequence.slides.length - 1

    if (!whole) {
      return `${name} · ${slide?.label}–${sequence.slides[end]?.label} (${count} slides)`
    }

    if (sequence.group === 'surah') return `${name} (whole surah, ${count} verses)`
    if (sequence.group === 'hadith') return `Al-Kafi chapter (${count} hadith)`

    return `${name} (whole ${sequence.group === 'set' ? 'set' : 'dua'}, ${count} slides)`
  }

  if (sequence.group === 'surah') return `${slide?.label} · ${name}`
  if (sequence.group === 'hadith')
    return `Al-Kafi Ch 1 · ${slide?.label} · ${snippet(slide?.gist)}`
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
