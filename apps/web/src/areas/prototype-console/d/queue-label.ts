import type { Cursor } from './corpus'
import type { ModelD } from './model'

export function entryLabel(model: ModelD, cursor: Cursor, whole?: boolean): string {
  const sequence = model.lookup(cursor.sequenceId)
  const slide = sequence.slides[cursor.index]
  const name = sequence.title.replace(/^\d+\. /, '')

  if (whole)
    return `${sequence.group === 'hadith' ? 'Al-Kafi chapter' : name} · all ${sequence.slides.length}`

  if (sequence.group === 'surah') return `${slide?.label} · ${name}`
  if (sequence.group === 'hadith') return `${slide?.label} · Al-Kafi`
  if (sequence.group === 'notice') return `Notice · ${slide?.gist ?? ''}`

  return `${name} · ${slide?.label}`
}
